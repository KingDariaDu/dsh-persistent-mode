/** Offline host smoke test for dsh-persistent-mode (fake DSH services, real service). */
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const temp = mkdtempSync(join(tmpdir(), 'dsh-pm-smoke-'))
const workdir = join(temp, 'work')
mkdirSync(workdir, { recursive: true })
process.env.DSH_HOME = join(temp, 'home')

const { PersistentModeService, isClarifiedGoalObjective, renderClarifiedGoal } = await import('./index.js')
const DEFAULT_ANALYSIS = { ready: true, target: '按用户要求完成明确任务', constraints: [], acceptance: [], pending: [] }
const DEFAULT_GOAL = renderClarifiedGoal(DEFAULT_ANALYSIS)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function until(check, label, timeout = 1500) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (check()) return
    await sleep(15)
  }
  throw new Error('timeout waiting for ' + label)
}

class FakeGoals {
  constructor(events) {
    this.events = events; this.state = new Map(); this.seq = 0
    this.createAttempts = []; this.createdGoals = []; this.failNextCreate = null; this.throwAfterNextCreate = null
  }
  get(agent) { return this.view(agent.id) }
  view(sessionId) {
    const state = this.state.get(sessionId)
    if (!state) return undefined
    return { ...state, blockedReason: state.blockedReason ? { ...state.blockedReason } : undefined }
  }
  notify(agent, operation) {
    const goal = this.view(agent.id)
    this.events.emit('goal/changed', {
      agent,
      change: { operation, ref: { id: goal.id, revision: goal.revision }, goal },
    })
  }
  need(agent, ref) {
    const state = this.state.get(agent.id)
    assert.ok(state, 'goal exists')
    assert.equal(state.id, ref.id)
    assert.equal(state.revision, ref.revision)
    return state
  }
  create(agent, request) {
    this.createAttempts.push({ sessionId: agent.id, objective: request.objective })
    if (this.failNextCreate && this.failNextCreate.sessionId === agent.id) {
      const failure = this.failNextCreate
      this.failNextCreate = null
      throw new Error(failure.message)
    }
    const old = this.state.get(agent.id)
    if (old && old.phase !== 'complete') throw new Error('GOAL_ALREADY_EXISTS')
    const now = Date.now()
    const goal = {
      id: 'goal-' + (++this.seq), revision: 1, objective: request.objective.trim(), phase: 'active',
      maxGoalRounds: request.maxGoalRounds, roundsStarted: 0, createdAt: now, updatedAt: now, activation: 'armed',
    }
    this.state.set(agent.id, goal)
    this.createdGoals.push({ sessionId: agent.id, id: goal.id })
    this.notify(agent, 'create')
    if (this.throwAfterNextCreate && this.throwAfterNextCreate.sessionId === agent.id) {
      this.throwAfterNextCreate = null
      throw new Error('simulated failure after goal creation')
    }
    return this.get(agent)
  }
  edit(agent, ref, request) {
    const state = this.need(agent, ref)
    assert.ok(request.objective !== undefined || request.maxGoalRounds !== undefined)
    if (request.objective !== undefined) state.objective = request.objective.trim()
    if (request.maxGoalRounds !== undefined) state.maxGoalRounds = request.maxGoalRounds
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'edit')
    return this.get(agent)
  }
  resume(agent, ref) {
    const state = this.need(agent, ref)
    assert.ok(['active', 'paused', 'blocked'].includes(state.phase), 'resumable phase')
    assert.ok(!(state.phase === 'active' && state.activation === 'armed'), 'not already armed')
    assert.ok(state.roundsStarted < state.maxGoalRounds, 'round budget remains')
    state.phase = 'active'; state.activation = 'armed'; state.blockedReason = undefined
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'resume')
    return this.get(agent)
  }
  pause(agent, ref) {
    const state = this.need(agent, ref)
    assert.equal(state.phase, 'active')
    state.phase = 'paused'; state.activation = 'disarmed'
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'pause')
    return this.get(agent)
  }
  block(agent, ref, reason) {
    const state = this.need(agent, ref)
    assert.equal(state.phase, 'active')
    state.phase = 'blocked'; state.blockedReason = reason; state.activation = 'disarmed'
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'block')
    return this.get(agent)
  }
  disarm(agent) {
    const state = this.state.get(agent.id)
    if (state) state.activation = 'disarmed'
  }
  forceRoundLimit(agent) {
    const state = this.state.get(agent.id)
    state.roundsStarted = state.maxGoalRounds
    state.phase = 'blocked'
    state.blockedReason = { code: 'round-limit', message: 'Goal reached its configured limit.' }
    state.activation = 'disarmed'
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'block')
  }
  finish(agent) {
    const state = this.state.get(agent.id)
    state.phase = 'complete'; state.activation = 'disarmed'
    state.revision += 1; state.updatedAt = Date.now()
    this.notify(agent, 'complete')
  }
}

const events = new EventEmitter()
const agents = new Map()
const tools = new Map()
const commands = new Map()
let promptDef = null
const webRegistrations = []
const logs = []
const goals = new FakeGoals(events)
function addAgent(id) {
  const agent = { id, status: 'running', cancelCalls: [],
    model: { current: () => ({ provider: 'test-provider', model: 'test-model', reasoningEffort: 'high' }) },
    session: { header: { cwd: workdir }, deriveMessages: () => [] },
    cancel(cause, options) { this.cancelCalls.push({ cause, options }) } }
  agents.set(id, agent)
  return agent
}
// ---- semantic analysis through the current session route -------------------
// The fake LLM below records the exact route and request. It never touches the
// network. It mimics the prepared-call contract: options must spread config.
const llmCalls = []
const llmPlans = []
const fakeModelInfo = { reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }] } }
const fakeLlm = {
  async prepareCall(config, signal, configure) {
    const controls = configure ? configure({ maxTokens: config.maxTokens }, fakeModelInfo) : { maxTokens: config.maxTokens }
    const resolved = { ...config, ...controls, provider: config.provider, model: config.model }
    return {
      config: Object.freeze(resolved),
      stream(options) {
        for (const key of ['provider', 'model', 'maxTokens', 'reasoningEffort']) {
          if (options[key] !== resolved[key]) throw new Error('INVALID_PREPARED_CALL ' + key)
        }
        assert.equal(options.purpose, undefined, 'does not impersonate a session-title call')
        llmCalls.push({ config: resolved, options })
        const plan = llmPlans.shift()
        if (plan) return plan(options.signal)
        const fallback = DEFAULT_ANALYSIS
        return (async function* () {
          yield { type: 'text-delta', index: 0, text: JSON.stringify(fallback) }
          yield { type: 'finish', reason: { kind: 'stop' } }
        })()
      },
    }
  },
}
function queueText(text) {
  llmPlans.push(async function* () {
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })
}
function addRouteAgent(id) {
  const next = addAgent(id)
  next.model = { current: () => ({ provider: 'same-provider', model: 'same-model', reasoningEffort: 'high' }) }
  return next
}
const ctx = {
  llm: fakeLlm,
  logger: { warn: (...parts) => logs.push(parts.join(' ')) },
  on(name, fn) { events.on(name, fn); return () => events.off(name, fn) },
  effect(fn) { return fn() },
  agents: { get: (id) => agents.get(id), list: () => [...agents.values()] },
  goals,
  systemPrompt: {
    getSectionOrder: () => 100,
    section(def) { promptDef = def; return () => { if (promptDef === def) promptDef = null } },
  },
  tools: { register(def) { assert.ok(!tools.has(def.name), 'duplicate tool ' + def.name); tools.set(def.name, def); return () => tools.delete(def.name) } },
  commands: { register(def) { assert.ok(!commands.has(def.name), 'duplicate command ' + def.name); commands.set(def.name, def); return () => commands.delete(def.name) } },
  webServer: { register(def) { webRegistrations.push(def); return () => { const i = webRegistrations.indexOf(def); if (i >= 0) webRegistrations.splice(i, 1) } } },
}

const service = new PersistentModeService(ctx, { deadlineHours: 24, maxGoalRounds: 8, restPollSeconds: 0.05 })
await service.start()
assert.ok(commands.has('persistent'))
assert.ok(tools.has('persistent_rest') && tools.has('persistent_status'))
assert.equal(webRegistrations.length, 1)
assert.equal(typeof promptDef.text, 'function')
// The rebuilt prompt guides explicit native goal tools even when this session
// has no persistent record; a live persistent session also gets its policy.
assert.match(promptDef.text({ agent: { id: 'no-session' } }), /<goal_definition>/)
assert.match(promptDef.text({ agent: { id: 'no-session' } }), /create_goal/)
const guidance = promptDef.text({ agent: { id: 'no-session' } })
assert.equal(guidance, promptDef.text({ agent: { id: 'no-session' } }), 'guidance is deterministic')
assert.doesNotMatch(guidance, /<persistent_mode>/, 'inactive session gets guidance only')
for (const part of ['For create_goal or update_goal action=edit', "human's full request and relevant recent conversation", 'one concise, self-contained, verifiable objective', 'Keep real constraints', 'unresolved choices', 'omit chat filler and do not paste the message', 'Ask the user if missing context', 'reuse the plugin-created Goal']) {
  assert.ok(guidance.includes(part), 'guidance covers: ' + part)
}
assert.ok(guidance.length < 600, 'always-on native Goal guidance stays short: ' + guidance.length)
for (const filler of ['原始请求（范围与意图以此为准）', '明确约束：', '验收标准：', '待确认：', 'Never invent scope', 'get_goal is read-only']) assert.ok(!guidance.includes(filler), 'no old protocol/filler: ' + filler)

// Let the cold-start restore pass fire while there are no records yet.
await sleep(850)

let tests = 0
function ok(label) { tests += 1; console.log('  ok ' + label) }

// ---- awaiting -> first human message becomes the objective ----------------
const agent = addAgent('s1')
assert.equal(service.stateFor('s1').phase, 'off')
let state = await service.setEnabled('s1', true)
assert.equal(state.phase, 'awaiting'); assert.equal(state.deadlineAt, null)
assert.match(service.promptFor('s1'), /No Goal exists yet/)
assert.match(promptDef.text({ agent: { id: 's1' } }), /<goal_definition>[\s\S]*<persistent_mode>/)
assert.match(promptDef.text({ agent: { id: 's1' } }), /analyzed with relevant recent conversation into a concise native Goal before work begins/)
ok('enable with no goal -> awaiting')

events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Build the widget' }, { type: 'image', url: 'ignored' }, { type: 'text', text: 'and verify it' }],
  source: { kind: 'user' },
} })
// The handler must only capture + persist pending; goals.create appends to the
// session and would reenter the session store's active append publication.
assert.equal(goals.get(agent), undefined, 'goal creation must be deferred out of session/event')
state = service.stateFor('s1')
assert.equal(state.phase, 'awaiting'); assert.equal(state.goalId, null)
assert.equal(state.pending, 'Build the widget\nand verify it')
await until(() => goals.get(agent), 'deferred goal creation from the first human message')
let goal = goals.get(agent)
assert.ok(goal, 'goal created from the human message')
const widgetObjective = DEFAULT_GOAL
assert.equal(goal.objective, widgetObjective, 'the fake analyzer result, not the raw message, becomes the objective')
assert.ok(isClarifiedGoalObjective(goal.objective))
assert.equal(goal.objective, '目标：按用户要求完成明确任务')
assert.ok(!goal.objective.includes('Build the widget'), 'raw human prose is absent from the concise Goal')
assert.equal(goal.maxGoalRounds, 8)
assert.equal(goal.activation, 'armed')
state = service.stateFor('s1')
assert.equal(state.phase, 'active'); assert.equal(state.enabled, true)
assert.equal(state.goalId, goal.id); assert.equal(state.pending, null); assert.ok(state.deadlineAt > Date.now() + 23 * 3600 * 1000)
assert.match(service.promptFor('s1'), /按用户要求完成明确任务/)
assert.match(service.promptFor('s1'), /Persistent mode is ON/)
ok('first human message captures pending, then creates the armed goal outside session/event')

// A goal round message is not a human message and must not replace the goal.
const before = goal.id
events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '<goal_round>ignore me</goal_round>' }],
  source: { kind: 'goal', goalId: goal.id, revision: goal.revision, round: 1 },
} })
assert.equal(goals.get(agent).id, before)
assert.equal(goals.get(agent).objective, widgetObjective)
ok('goal round message is ignored as an objective')

// ---- regression: append-reentry failure keeps pending and retries once -----
const pendingAgent = addAgent('s2')
let pendingState = await service.setEnabled('s2', true)
assert.equal(pendingState.phase, 'awaiting')
// A goal-round message while awaiting must not become the pending objective.
events.emit('session/event', { id: 's2' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '<goal_round>do not capture</goal_round>' }],
  source: { kind: 'goal', goalId: 'goal-not-created', revision: 1, round: 1 },
} })
assert.equal(service.stateFor('s2').pending, null)
assert.equal(goals.get(pendingAgent), undefined)

goals.failNextCreate = { sessionId: 's2', message: 'session append cannot reenter while another append is being published' }
events.emit('session/event', { id: 's2' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Ship the pending objective' }], source: { kind: 'user' },
} })
// Nothing was called synchronously while session/event was being published.
assert.equal(goals.get(pendingAgent), undefined)
assert.equal(goals.createAttempts.filter((attempt) => attempt.sessionId === 's2').length, 0)
pendingState = service.stateFor('s2')
assert.equal(pendingState.phase, 'awaiting'); assert.equal(pendingState.goalId, null)
assert.equal(pendingState.pending, 'Ship the pending objective')
// The awaiting objective is consumed once: a later human message cannot replace it.
events.emit('session/event', { id: 's2' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'This must not replace the pending objective' }], source: { kind: 'user' },
} })
assert.equal(service.stateFor('s2').pending, 'Ship the pending objective')

const statePath = join(process.env.DSH_HOME, 'persistent-mode', 'state.json')
let persisted = null
await until(() => {
  try { persisted = JSON.parse(readFileSync(statePath, 'utf8')); return persisted.sessions?.s2?.pending === 'Ship the pending objective' }
  catch { return false }
}, 'pending objective written to state.json before goal creation')
assert.equal(persisted.sessions.s2.goalId, null)

// The first deferred attempt hits the injected append-reentry error, keeps
// pending and lastError, and schedules a retry rather than dropping the text.
await until(() => service.stateFor('s2').lastError === 'session append cannot reenter while another append is being published', 'append-reentry failure recorded while awaiting')
assert.equal(goals.get(pendingAgent), undefined)
pendingState = service.stateFor('s2')
assert.equal(pendingState.phase, 'awaiting'); assert.equal(pendingState.pending, 'Ship the pending objective')

await until(() => goals.get(pendingAgent) && service.stateFor('s2').phase === 'active', 'deferred goal creation retry succeeds')
const retryGoal = goals.get(pendingAgent)
assert.equal(retryGoal.objective, DEFAULT_GOAL)
assert.equal(retryGoal.activation, 'armed')
pendingState = service.stateFor('s2')
assert.equal(pendingState.goalId, retryGoal.id); assert.equal(pendingState.pending, null); assert.equal(pendingState.lastError, null)
assert.ok(pendingState.deadlineAt > Date.now() + 23 * 3600 * 1000)
assert.deepEqual(goals.createAttempts.filter((attempt) => attempt.sessionId === 's2').map((attempt) => attempt.objective), [DEFAULT_GOAL, DEFAULT_GOAL])
assert.equal(goals.createdGoals.filter((goal) => goal.sessionId === 's2').length, 1)
await service.writeChain
persisted = JSON.parse(readFileSync(statePath, 'utf8'))
assert.equal(persisted.sessions.s2.pending, null)
assert.equal(persisted.sessions.s2.goalId, retryGoal.id)
await sleep(120)
assert.equal(goals.createdGoals.filter((goal) => goal.sessionId === 's2').length, 1, 'no duplicate goal is created')
assert.equal(goals.createAttempts.filter((attempt) => attempt.sessionId === 's2').length, 2)

// If create committed but then threw, the next drain re-reads the existing Goal
// and adopts it instead of attempting a duplicate.
const healAgent = addAgent('s3')
await service.setEnabled('s3', true)
goals.throwAfterNextCreate = { sessionId: 's3' }
events.emit('session/event', { id: 's3' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Already committed objective' }], source: { kind: 'user' },
} })
await until(() => {
  const current = service.stateFor('s3')
  const created = goals.get(healAgent)
  return !!created && current.goalId === created.id && current.pending === null && current.lastError === null
}, 'self-heal after create committed then threw')
assert.equal(service.stateFor('s3').phase, 'active')
assert.equal(goals.createdGoals.filter((goal) => goal.sessionId === 's3').length, 1)
await sleep(80)
assert.equal(goals.createAttempts.filter((attempt) => attempt.sessionId === 's3').length, 1)
ok('append-reentry failure keeps pending, retries once, clears pending, and self-heals without duplicates')

// ---- max-tokens disarm -> auto-continue prompt re-arms the active Goal ------
const autoAgent = addAgent('sa')
let autoState = await service.setEnabled('sa', true)
assert.equal(autoState.phase, 'awaiting')
// A plugin-sourced "继续" before a goal exists is not a goal objective.
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '继续' }], source: { kind: 'plugin:dsh-client-auto-continue' },
} })
assert.equal(service.stateFor('sa').pending, null)
assert.equal(goals.get(autoAgent), undefined)
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Keep the persistent goal alive' }], source: { kind: 'user' },
} })
await until(() => goals.get(autoAgent) && service.stateFor('sa').phase === 'active', 'auto-continue test goal creation')
const autoGoal = goals.get(autoAgent)
// goal-round-driver disarms runtime activation on turn/end max-tokens; the
// durable Goal stays active while the plugin reports stalled ("needs resume").
goals.disarm(autoAgent)
assert.equal(service.stateFor('sa').phase, 'stalled')
assert.equal(goals.get(autoAgent).phase, 'active')
const autoRevision = goals.get(autoAgent).revision
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '继续' }], source: { kind: 'plugin:dsh-client-auto-continue' },
} })
// The session/event handler defers goals.resume; no append happens synchronously.
assert.equal(goals.get(autoAgent).activation, 'disarmed')
assert.equal(service.stateFor('sa').phase, 'stalled')
await until(() => service.stateFor('sa').phase === 'active' && goals.get(autoAgent).activation === 'armed', 'auto-continue prompt re-arms the stalled goal')
assert.equal(goals.get(autoAgent).id, autoGoal.id)
assert.ok(goals.get(autoAgent).revision > autoRevision)
autoState = service.stateFor('sa')
assert.equal(autoState.goalId, autoGoal.id); assert.equal(autoState.enabled, true); assert.equal(autoState.lastError, null)

// With usePluginSource off, auto-continue's continuation has source.kind 'user';
// a human message in stalled state also restores the persistent switch.
goals.disarm(autoAgent)
assert.equal(service.stateFor('sa').phase, 'stalled')
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '继续' }], source: { kind: 'user' },
} })
await until(() => service.stateFor('sa').phase === 'active' && goals.get(autoAgent).activation === 'armed', 'human-sourced continue re-arms the stalled goal')

// A plugin auto-continue prompt must not wake a deliberate Resting wait, but
// a real human message still does.
assert.match(service.beginRest(autoAgent, { reason: 'wait for the user', waitForUser: true }), /RESTING/)
const restingRevision = goals.get(autoAgent).revision
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '继续' }], source: { kind: 'plugin:dsh-client-auto-continue' },
} })
await sleep(40)
assert.equal(service.stateFor('sa').phase, 'resting')
assert.equal(service.stateFor('sa').rest.waitForUser, true)
assert.equal(goals.get(autoAgent).activation, 'disarmed')
assert.equal(goals.get(autoAgent).revision, restingRevision)
events.emit('session/event', { id: 'sa' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Proceed' }], source: { kind: 'user' },
} })
await until(() => service.stateFor('sa').phase === 'active', 'human message still wakes the resting goal')
ok('auto-continue source re-arms a max-tokens-disarmed active goal; plugin prompts never wake resting or become awaiting objectives')

// ---- pause / resume --------------------------------------------------------
await service.pauseSession('s1')
assert.equal(goals.get(agent).phase, 'paused')
assert.equal(service.stateFor('s1').phase, 'paused')
assert.equal(service.stateFor('s1').enabled, true)
await service.resumeSession('s1')
assert.equal(goals.get(agent).phase, 'active')
assert.equal(goals.get(agent).activation, 'armed')
assert.equal(service.stateFor('s1').phase, 'active')
ok('pause / resume keep the record and the deadline')

// ---- extend ---------------------------------------------------------------
const extended = service.extendSession('s1', 2)
assert.equal(extended.deadlineAt, state.deadlineAt + 2 * 3600 * 1000)
ok('extend adds hours to the deadline')

// ---- resting: wait for a human message -----------------------------------
const restMessage = service.beginRest(agent, { reason: 'need the user to pick an option', waitForUser: true })
assert.match(restMessage, /RESTING/)
state = service.stateFor('s1')
assert.equal(state.phase, 'resting'); assert.equal(state.rest.waitForUser, true)
assert.equal(state.activation, 'disarmed')
assert.match(service.promptFor('s1'), /State: RESTING/)
events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Use option B' }], source: { kind: 'user' },
} })
await until(() => service.stateFor('s1').phase === 'active', 'wake from human message')
state = service.stateFor('s1')
assert.equal(state.rest, null); assert.equal(state.wake.kind, 'user')
assert.match(state.wake.text, /Use option B/)
assert.match(service.promptFor('s1'), /Wake notice/)
assert.match(service.promptFor('s1'), /Use option B/)
events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '<goal_round>round 1</goal_round>' }],
  source: { kind: 'goal', goalId: goal.id, revision: goals.get(agent).revision, round: 1 },
} })
assert.equal(service.stateFor('s1').wake, null)
assert.doesNotMatch(service.promptFor('s1'), /Wake notice/)
ok('rest waitForUser -> human message wakes, goal resumes, wake notice is consumed once')

// ---- resting: timer wake ---------------------------------------------------
const timerMessage = service.beginRest(agent, { reason: 'wait for the timer', wakeAt: new Date(Date.now() + 50).toISOString() })
assert.match(timerMessage, /RESTING/)
assert.equal(service.stateFor('s1').phase, 'resting')
await until(() => service.stateFor('s1').phase === 'active', 'timer wake')
state = service.stateFor('s1')
assert.equal(state.wake.kind, 'timer')
events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '<goal_round>round 2</goal_round>' }],
  source: { kind: 'goal', goalId: goal.id, revision: goals.get(agent).revision, round: 2 },
} })
ok('timer wake resumes the goal')

// ---- resting: file exists --------------------------------------------------
const flag = join(workdir, 'flag.txt')
const fileMessage = service.beginRest(agent, { reason: 'wait for the flag file', watchFilePath: 'flag.txt', watchFileMode: 'exists' })
assert.match(fileMessage, /RESTING/)
state = service.stateFor('s1')
assert.equal(state.phase, 'resting'); assert.equal(state.rest.file.path, flag); assert.equal(state.rest.file.mode, 'exists')
writeFileSync(flag, 'ready')
await until(() => service.stateFor('s1').phase === 'active', 'file wake')
state = service.stateFor('s1')
assert.equal(state.wake.kind, 'file'); assert.match(state.wake.text, /File now exists/)
events.emit('session/event', { id: 's1' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: '<goal_round>round 3</goal_round>' }],
  source: { kind: 'goal', goalId: goal.id, revision: goals.get(agent).revision, round: 3 },
} })
ok('file-exists wake fires and resumes')

// ---- file contains / matches / changed evaluator --------------------------
assert.ok(service.evaluateFileCondition('s1', { file: { path: flag, mode: 'contains', text: 'read' } }))
assert.equal(service.evaluateFileCondition('s1', { file: { path: flag, mode: 'contains', text: 'missing' } }), null)
assert.ok(service.evaluateFileCondition('s1', { file: { path: flag, mode: 'matches', text: '^re.*y$' } }))
assert.equal(service.evaluateFileCondition('s1', { file: { path: join(workdir, 'nope'), mode: 'exists' } }), null)
assert.ok(service.evaluateFileCondition('s1', { file: { path: flag, mode: 'changed', baseline: { exists: false } } }))
ok('file evaluator supports exists/changed/contains/matches')

// ---- round-limit auto extension -------------------------------------------
const limitBefore = goals.get(agent).maxGoalRounds
goals.forceRoundLimit(agent)
await until(() => goals.get(agent).phase === 'active' && goals.get(agent).activation === 'armed', 'round-limit recovery')
assert.ok(goals.get(agent).maxGoalRounds > limitBefore)
assert.equal(service.stateFor('s1').enabled, true)
assert.equal(service.stateFor('s1').phase, 'active')
ok('round-limit block is extended and resumed without dropping the record')

// ---- HTTP API ---------------------------------------------------------------
function request(method, url, headers, body) {
  const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body))]
  return {
    method, url, headers: headers || {},
    async *[Symbol.asyncIterator]() { for (const chunk of chunks) yield chunk },
  }
}
async function http(method, path, headers, body) {
  let status = 0; let responseHeaders = {}; let text = ''
  const response = {
    setHeader(name, value) { responseHeaders[name.toLowerCase()] = value },
    writeHead(code, hdrs) { status = code; Object.assign(responseHeaders, hdrs || {}) },
    end(value) { text += value ?? '' },
  }
  await service.handleHttp(request(method, path, headers, body), response)
  return { status, headers: responseHeaders, json: text ? JSON.parse(text) : null }
}
let reply = await http('GET', '/persistent-mode/api/status?sessionId=s1')
assert.equal(reply.status, 200); assert.equal(reply.json.state.phase, 'active')
reply = await http('POST', '/persistent-mode/api/toggle', { 'content-type': 'application/json' }, { sessionId: 's1', enabled: false })
assert.equal(reply.status, 403)
reply = await http('POST', '/persistent-mode/api/toggle', { 'x-persistent-mode': 'toggle' }, { sessionId: 's1', enabled: false })
assert.equal(reply.status, 200); assert.equal(reply.json.state.enabled, false)
assert.equal(goals.get(agent).phase, 'paused')
reply = await http('POST', '/persistent-mode/api/toggle', { 'x-persistent-mode': 'toggle' }, { sessionId: 's1', enabled: true })
assert.equal(reply.status, 200); assert.equal(reply.json.state.phase, 'active')
reply = await http('POST', '/persistent-mode/api/action', { 'x-persistent-mode': 'action' }, { sessionId: 's1', action: 'pause' })
assert.equal(reply.status, 200); assert.equal(reply.json.state.phase, 'paused')
reply = await http('POST', '/persistent-mode/api/action', { 'x-persistent-mode': 'action' }, { sessionId: 's1', action: 'resume' })
assert.equal(reply.status, 200); assert.equal(reply.json.state.phase, 'active')
reply = await http('POST', '/persistent-mode/api/action', { 'x-persistent-mode': 'action' }, { sessionId: 's1', action: 'extend', hours: 1 })
assert.equal(reply.status, 200)
reply = await http('POST', '/persistent-mode/api/action', { 'x-persistent-mode': 'action' }, { sessionId: 's1', action: 'nonsense' })
assert.equal(reply.status, 400)
reply = await http('GET', '/persistent-mode/api/status?sessionId=s-missing')
assert.equal(reply.status, 200); assert.equal(reply.json.state.phase, 'off')
ok('HTTP status/toggle/action validation and transitions work')

// ---- deadline: block, cancel a running turn, drop the record -------------
agent.status = 'running'
const deadlineBefore = service.stateFor('s1').deadlineAt
await service.onDeadline('s1')
assert.equal(goals.get(agent).phase, 'blocked')
assert.equal(goals.get(agent).blockedReason.code, 'persistent-deadline')
assert.equal(agent.cancelCalls.length >= 1, true)
state = service.stateFor('s1')
assert.equal(state.enabled, false); assert.equal(state.phase, 'off')
assert.equal(state.lastStop.reason, 'deadline')
assert.equal(typeof deadlineBefore, 'number')
ok('deadline blocks the goal, cancels the active turn and drops the record')

// ---- re-enable after deadline re-adopts and resumes the blocked goal -----
state = await service.setEnabled('s1', true)
assert.equal(state.phase, 'active')
assert.equal(goals.get(agent).blockedReason, undefined)
await service.disableFor(agent)
assert.equal(service.stateFor('s1').enabled, false)
assert.equal(goals.get(agent).phase, 'paused')
ok('re-enable resumes a blocked goal; disable pauses it and drops the record')

// ---- completion ends the run, not the user's persistent switch -----------
state = await service.setEnabled('s1', true)
assert.equal(state.phase, 'active')
const beforeCompleteCreations = goals.createdGoals.filter(g => g.sessionId === 's1').length
const completedGoal = goals.get(agent)
goals.finish(agent)
state = service.stateFor('s1')
assert.equal(state.enabled, true); assert.equal(state.phase, 'awaiting')
assert.equal(state.goalId, null); assert.equal(state.objective, null)
assert.equal(state.lastStop.reason, 'complete')
assert.equal(goals.get(agent).id, completedGoal.id); assert.equal(goals.get(agent).phase, 'complete')
assert.match(service.promptFor('s1'), /No Goal exists yet/)
await service.writeChain
let completionSaved = JSON.parse(readFileSync(join(process.env.DSH_HOME, 'persistent-mode', 'state.json'), 'utf8'))
assert.ok(completionSaved.sessions.s1, 'completed run keeps its persistent record')
assert.equal(completionSaved.sessions.s1.goalId, null)
assert.equal(goals.createdGoals.filter(g => g.sessionId === 's1').length, beforeCompleteCreations, 'completion alone creates no replacement Goal')
ok('completed goal ends its run while persistent mode stays enabled awaiting the next request')

// ---- command handler ------------------------------------------------------
const cmd = commands.get('persistent')
let result = await cmd.handler({ agent, rawInput: ' status' })
assert.match(result.text, /持久模式/)
result = await cmd.handler({ agent, rawInput: ' 写一个演示' })
assert.equal(result.kind, 'success')
const demoObjective = DEFAULT_GOAL
assert.equal(goals.get(agent).objective, demoObjective)
assert.ok(isClarifiedGoalObjective(goals.get(agent).objective))
assert.equal(service.stateFor('s1').phase, 'active')
// An already structured objective is accepted unchanged (idempotent), e.g.
// when a model already followed <goal_definition>.
const structuredDemo = renderClarifiedGoal({ ready: true, target: '重构页面并添加自动化测试', constraints: [], acceptance: [], pending: [] })
assert.equal(isClarifiedGoalObjective(structuredDemo), true)
const structuredGoalId = goals.get(agent).id
const s1Creations = goals.createdGoals.filter((entry) => entry.sessionId === 's1').length
assert.equal((await cmd.handler({ agent, rawInput: ' ' + structuredDemo })).kind, 'success')
assert.equal(goals.get(agent).objective, structuredDemo)
assert.equal(goals.get(agent).id, structuredGoalId, 'already structured objective is not rewritten as raw text')
assert.equal(goals.createdGoals.filter((entry) => entry.sessionId === 's1').length, s1Creations, 'explicit objective edit reuses the Goal')
result = await cmd.handler({ agent, rawInput: ' pause' })
assert.equal(goals.get(agent).phase, 'paused')
result = await cmd.handler({ agent, rawInput: ' resume' })
assert.equal(goals.get(agent).phase, 'active')
result = await cmd.handler({ agent, rawInput: ' extend 1.5' })
assert.equal(result.kind, 'success')
result = await cmd.handler({ agent, rawInput: ' extend abc' })
assert.equal(result.kind, 'error')
ok('/persistent status/objective/pause/resume/extend')

// ---- tools -----------------------------------------------------------------
const restTool = tools.get('persistent_rest')
const statusTool = tools.get('persistent_status')
let toolResult = await statusTool.execute({}, { agent })
assert.match(toolResult.message, /持久模式：已开启/)
// Direct tool call with no wake condition must fail without disarming.
await assert.rejects(() => restTool.execute({ reason: 'nothing to wake on' }, { agent }), /At least one wake condition/)
assert.equal(goals.get(agent).activation, 'armed')
toolResult = await restTool.execute({ reason: 'wait for signal', watchFilePath: 'flag.txt', watchFileMode: 'exists' }, { agent })
assert.equal(toolResult.resting, true)
assert.match(toolResult.message, /RESTING/)
assert.equal(service.stateFor('s1').phase, 'resting')
// Wake now clears the rest and arms the goal again.
state = await service.wakeSession('s1')
assert.equal(state.phase, 'active')
assert.equal(state.wake.kind, 'manual')
ok('persistent_rest/persistent_status tools and manual wake')

// ---- native blocked Goal keeps the user's persistent switch ------------
const blockedAgent = addAgent('s-blocked')
assert.equal((await service.setEnabled('s-blocked', true)).phase, 'awaiting')
const blockedGoal = goals.create(blockedAgent, { objective: '等待用户提供必要凭据后继续', maxGoalRounds: 8 })
await until(() => service.stateFor('s-blocked').phase === 'active', 'blocked fixture active')
const blockReason = { code: 'needs-user', message: 'Need a credential only the user can provide.' }
goals.block(blockedAgent, { id: blockedGoal.id, revision: blockedGoal.revision }, blockReason)
state = service.stateFor('s-blocked')
assert.equal(state.enabled, true, 'blocked Goal must not silently turn persistent mode off')
assert.equal(state.phase, 'blocked')
assert.equal(state.goalId, blockedGoal.id)
assert.equal(state.blockedReason.code, 'needs-user')
assert.equal(state.deadlineAt > Date.now(), true, 'deadline continues to govern a blocked run')
ok('a blocked Goal stays visible and keeps the persistent switch on')

// A real human reply can resolve the blocker; it resumes the same Goal, while
// an auto-continue prompt must never be used to do so.
const blockedCreations = goals.createAttempts.filter(a => a.sessionId === 's-blocked').length
events.emit('session/event', { id: 's-blocked' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'Here is the credential context; continue the same task.' }],
  source: { kind: 'user' },
} })
await until(() => goals.get(blockedAgent).phase === 'active' && service.stateFor('s-blocked').phase === 'active', 'human reply resumes blocked Goal')
assert.equal(goals.get(blockedAgent).id, blockedGoal.id, 'resumes the same Goal')
assert.equal(goals.createAttempts.filter(a => a.sessionId === 's-blocked').length, blockedCreations, 'human reply does not create a replacement Goal')
ok('a direct human reply resumes the blocked Goal instead of abandoning it')

// Leave it blocked again so the restart test below checks startup restoration.
goals.block(blockedAgent, { id: blockedGoal.id, revision: goals.get(blockedAgent).revision }, blockReason)
assert.equal(service.stateFor('s-blocked').phase, 'blocked')

// ---- a transient missing Goal during restore must not disable persistent mode ----
const restoreAgent = addAgent('s-restore-proof')
const restoreGoal = goals.create(restoreAgent, { objective: '保持恢复韧性', maxGoalRounds: 8 })
await service.setEnabled('s-restore-proof', true)
await until(() => service.stateFor('s-restore-proof').phase === 'active', 'restore-proof Goal active')
const savedRestoreGoal = goals.state.get('s-restore-proof')
goals.state.delete('s-restore-proof') // For example, the Goal service is not ready during startup.
service.reconcileAgent(restoreAgent, 'restore')
state = service.stateFor('s-restore-proof')
assert.equal(state.enabled, true, 'one unsuccessful Goal read must not turn persistent mode off')
assert.equal(state.phase, 'stalled')
assert.equal(state.goalId, restoreGoal.id)
goals.state.set('s-restore-proof', savedRestoreGoal)
// No manual retry: once readable, the scheduled recheck reattaches by itself.
await until(() => service.stateFor('s-restore-proof').phase === 'active' && !service.goalRetryTimers.has('s-restore-proof'), 'automatic reattachment after Goal becomes readable', 2500)
// A different Goal now occupying the session's single slot is adopted, not ignored.
goals.state.delete('s-restore-proof')
const replacement = goals.create(restoreAgent, { objective: '恢复后的新目标', maxGoalRounds: 8 })
// create() emits goal/changed and is adopted already; rewind the binding to
// model a replacement observed only by a later startup/retry reconciliation.
service.records.get('s-restore-proof').goalId = restoreGoal.id
service.reconcileAgent(restoreAgent, 'restore')
state = service.stateFor('s-restore-proof')
assert.equal(state.enabled, true)
assert.equal(state.goalId, replacement.id)
assert.equal(state.phase, 'active')
ok('a missing Goal or external replacement stays enabled through restore and reattaches when available')

// ---- persistence -----------------------------------------------------------
await service.writeChain
const saved = JSON.parse(readFileSync(join(process.env.DSH_HOME, 'persistent-mode', 'state.json'), 'utf8'))
assert.equal(saved.version, 1); assert.ok(saved.sessions.s1, 's1 record saved')
ok('state file is atomically written to DSH_HOME/persistent-mode/state.json')

service.dispose()
assert.equal(commands.size, 0); assert.equal(tools.size, 0); assert.equal(webRegistrations.length, 0)
assert.equal(promptDef, null)
for (const value of agents.values()) {
  if (value.cancelCalls) continue
}
ok('dispose unregisters commands/tools/http/prompt')

// ---- restart: restored pending objective and pre-existing Goal self-heal -----
// Extra assertions (same 19th group): a pending objective survives a fresh
// service loading state.json, creates exactly one Goal, and an already-created
// Goal is adopted after restart instead of being created again.
await service.writeChain
const recoverAgent = addAgent('s4')
const existingAgent = addAgent('s5')
goals.create(existingAgent, { objective: 'Created before restart', maxGoalRounds: 8 })
const finishedBeforeRestart = addAgent('s-completed')
const finishedBeforeId = goals.create(finishedBeforeRestart, { objective: '已经在重启前完成的目标', maxGoalRounds: 8 }).id
goals.finish(finishedBeforeRestart)
const creationsBeforeRestart = goals.createAttempts.filter(a => a.sessionId === 's-completed').length
const stateFile = join(process.env.DSH_HOME, 'persistent-mode', 'state.json')
writeFileSync(stateFile, JSON.stringify({ version: 1, sessions: {
  s4: { goalId: null, pending: 'Restored pending objective', rest: null, wake: null },
  s5: { goalId: null, pending: 'Created before restart', rest: null, wake: null },
  's-awaiting': { goalId: null, pending: null, rest: null, wake: null },
  's-completed': { goalId: finishedBeforeId, pending: null, rest: null, wake: null, startedAt: Date.now() - 1000, deadlineAt: Date.now() + 3600000 },
  's-blocked': { goalId: blockedGoal.id, pending: null, rest: null, wake: null, startedAt: Date.now() - 1000, deadlineAt: Date.now() + 3600000 },
  's-stalled-boot': { goalId: 'goal-not-yet-readable', pending: null, rest: null, wake: null, startedAt: Date.now() - 1000, deadlineAt: Date.now() + 3600000 },
} }, null, 2))
addAgent('s-stalled-boot')
const service2 = new PersistentModeService(ctx, { deadlineHours: 24, maxGoalRounds: 8, restPollSeconds: 0.05 })
await service2.start()
assert.equal(service2.stateFor('s4').phase, 'awaiting')
assert.equal(service2.stateFor('s4').pending, 'Restored pending objective')
assert.equal(service2.stateFor('s-awaiting').enabled, true)
assert.equal(service2.stateFor('s-awaiting').phase, 'awaiting')
assert.equal(service2.stateFor('s-stalled-boot').enabled, true)
assert.equal(service2.stateFor('s-stalled-boot').phase, 'stalled')
await sleep(950) // Past the first startup reconciliation timer (800 ms).
assert.equal(service2.stateFor('s-stalled-boot').enabled, true, 'restore timer must not drop a record whose Goal is not readable yet')
assert.equal(service2.stateFor('s-stalled-boot').phase, 'stalled')
assert.equal(service2.goalRetryTimers.has('s-stalled-boot'), true, 'unreadable Goal retries without an extra event')
service2.records.get('s-stalled-boot').deadlineAt = Date.now() - 1
await service2.onDeadline('s-stalled-boot')
assert.equal(service2.stateFor('s-stalled-boot').enabled, false, 'deadline still ends a stalled run')
assert.equal(service2.stateFor('s-stalled-boot').lastStop.reason, 'deadline')
assert.equal(service2.goalRetryTimers.has('s-stalled-boot'), false, 'deadline clears pending Goal retry')
assert.equal(service2.stateFor('s-completed').enabled, true)
assert.equal(service2.stateFor('s-completed').phase, 'awaiting', 'a persisted completed Goal reads as awaiting, not off')
await until(() => service2.stateFor('s-completed').goalId === null, 'completed legacy record released after restart', 3000)
assert.equal(goals.get(finishedBeforeRestart).id, finishedBeforeId, 'released record leaves the completed native Goal intact')
assert.equal(goals.get(finishedBeforeRestart).phase, 'complete')
assert.equal(goals.createAttempts.filter(a => a.sessionId === 's-completed').length, creationsBeforeRestart, 'restart completion recovery creates no new Goal')
assert.equal(goals.createAttempts.filter(a => a.sessionId === 's-awaiting').length, 0, 'standby creates no new Goal')
assert.match(service2.promptFor('s-completed'), /Persistent mode is ON\. No Goal exists yet\./)
await until(() => goals.get(recoverAgent) && service2.stateFor('s4').phase === 'active'
  && service2.stateFor('s5').phase === 'active', 'restart pending/self-heal recovery', 3000)
assert.equal(goals.get(recoverAgent).objective, DEFAULT_GOAL)
assert.equal(service2.stateFor('s4').pending, null)
assert.equal(service2.stateFor('s5').pending, null)
assert.equal(service2.stateFor('s5').goalId, goals.get(existingAgent).id)
assert.equal(goals.createdGoals.filter((goal) => goal.sessionId === 's4').length, 1)
assert.equal(goals.createdGoals.filter((goal) => goal.sessionId === 's5').length, 1)
assert.equal(goals.createAttempts.filter((attempt) => attempt.sessionId === 's5').length, 1)
await service2.writeChain
const restored = JSON.parse(readFileSync(stateFile, 'utf8'))
assert.equal(restored.sessions.s4.pending, null)
assert.equal(restored.sessions.s4.goalId, goals.get(recoverAgent).id)
assert.equal(restored.sessions.s5.pending, null)
assert.equal(restored.sessions.s5.goalId, goals.get(existingAgent).id)
assert.ok(restored.sessions['s-completed'], 'standby record survives a second save')
assert.equal(restored.sessions['s-completed'].goalId, null)
assert.equal(restored.sessions['s-awaiting'].goalId, null)
assert.equal(service2.stateFor('s-blocked').enabled, true, 'blocked record survives host restart')
assert.equal(service2.stateFor('s-blocked').phase, 'blocked')
assert.equal(service2.stateFor('s-blocked').goalId, blockedGoal.id)
assert.equal(goals.get(blockedAgent).phase, 'blocked', 'restoring a blocked run does not auto-resume without fresh input')
events.emit('session/event', { id: 's-blocked' }, { type: 'user/message', data: {
  content: [{ type: 'text', text: 'The blocker is resolved now; please continue.' }], source: { kind: 'user' },
} })
await until(() => goals.get(blockedAgent).phase === 'active' && service2.stateFor('s-blocked').phase === 'active', 'restored blocked Goal resumes from human reply')
assert.equal(goals.get(blockedAgent).id, blockedGoal.id)
assert.equal(goals.createAttempts.filter(a => a.sessionId === 's-blocked').length, blockedCreations)
ok('completed Goal stays enabled awaiting across restart without a new Goal')
service2.dispose()
await service2.writeChain


// The semantic analysis cases continue below using the shared fake LLM.
const service3 = new PersistentModeService(ctx, { deadlineHours: 24, maxGoalRounds: 8, restPollSeconds: 0.05 })
await service3.start()
const cmd3 = commands.get('persistent')

const raw6 = '你好，我有个想法，你帮我改一下 persistent mode：现在别直接把我的整句话当 goal 了。先分析需求，把它梳理成更明确的目标，保留必须保留的约束。只允许当前会话的渠道，别换模型。谢谢！'
const parsed6 = {
  ready: true,
  target: '改造持久模式的目标创建：写入原生 Goal 前先分析需求，生成清晰、可验收的目标，而不是复制整段原文。',
  constraints: ['保留原始请求中的必须保留约束', '只使用当前会话渠道，不切换模型'],
  acceptance: [],
  pending: [],
}
queueText('分析如下：\n' + JSON.stringify(parsed6))
const agent6 = addRouteAgent('s6')
agent6.session.deriveMessages = () => [
  { role: 'user', source: { kind: 'runtime-context' }, content: [{ type: 'text', text: 'SECRET_RUNTIME_REMINDER' }] },
  { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '前情：刚才讨论的是导出功能，不是发布。' }] },
  { role: 'assistant', content: [{ type: 'reasoning', text: 'SECRET_REASONING' }, { type: 'tool-call', id: 't1', input: { text: 'SECRET_TOOL_PAYLOAD' } }, { type: 'text', text: '助手可见回复：用户只想改造目标分析。' }] },
  { role: 'user', source: { kind: 'goal' }, content: [{ type: 'text', text: 'SECRET_GOAL_PROMPT' }] },
  { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: raw6 }] },
]
await service3.setEnabled('s6', true)
const calls6 = llmCalls.length
events.emit('session/event', { id: 's6' }, { type: 'user/message', data: { content: [{ type: 'text', text: raw6 }], source: { kind: 'user' } } })
await until(() => goals.get(agent6) && service3.stateFor('s6').phase === 'active', 'semantic goal creation', 3000)
const goal6 = goals.get(agent6)
assert.equal(llmCalls.length - calls6, 1)
const call6 = llmCalls[calls6]
assert.equal(call6.config.provider, 'same-provider')
assert.equal(call6.config.model, 'same-model')
assert.equal(call6.config.maxTokens, 900)
assert.equal(call6.config.reasoningEffort, 'low', 'uses a supported lower effort on the same model')
assert.equal(call6.options.sessionId, 's6')
assert.equal(call6.options.signal instanceof AbortSignal, true)
assert.match(call6.options.system, /autonomous coding agent/)
const promptText6 = call6.options.messages[0].content[0].text
assert.match(promptText6, /别直接把我的整句话当 goal 了/)
const payload6 = JSON.parse(promptText6.slice(promptText6.indexOf('\n') + 1))
assert.equal(payload6.current_request, raw6, 'the entire current message is analyzed, not only its first sentence')
assert.deepEqual(payload6.recent_conversation, [
  { role: 'user', text: '前情：刚才讨论的是导出功能，不是发布。' },
  { role: 'assistant', text: '助手可见回复：用户只想改造目标分析。' },
], 'only recent human/visible assistant context is included; current request is not duplicated')
for (const excluded of ['SECRET_RUNTIME_REMINDER', 'SECRET_REASONING', 'SECRET_TOOL_PAYLOAD', 'SECRET_GOAL_PROMPT']) assert.ok(!promptText6.includes(excluded), 'non-conversation traffic excluded: ' + excluded)
assert.ok(payload6.recent_conversation.length <= 8 && payload6.recent_conversation.reduce((n, m) => n + m.text.length, 0) <= 6000)
assert.equal(goal6.objective, renderClarifiedGoal(parsed6))
assert.match(goal6.objective, /^目标：改造持久模式的目标创建/)
assert.ok(!goal6.objective.includes('你好'))
assert.ok(!goal6.objective.includes('谢谢'))
assert.ok(!goal6.objective.includes(raw6), 'raw chat message is not embedded in the native Objective')
assert.ok(isClarifiedGoalObjective(goal6.objective))
assert.equal(service3.stateFor('s6').pending, null)
ok('first human message is semantically analyzed on the same route; only the clear objective is stored')

// A transient Goal-store failure retries creation without paying for a second analysis.
const agent7 = addRouteAgent('s7')
await service3.setEnabled('s7', true)
const calls7 = llmCalls.length
goals.failNextCreate = { sessionId: 's7', message: 'transient goal store failure' }
events.emit('session/event', { id: 's7' }, { type: 'user/message', data: { content: [{ type: 'text', text: '请把临时失败的目标创建重试一次。' }], source: { kind: 'user' } } })
await until(() => goals.get(agent7) && service3.stateFor('s7').phase === 'active', 'cached analysis retry goal', 5000)
assert.equal(llmCalls.length - calls7, 1)
assert.equal(goals.createAttempts.filter((attempt) => attempt.sessionId === 's7').length, 2)
assert.equal(goals.get(agent7).objective, DEFAULT_GOAL)
ok('transient create failure retries with the cached semantic objective and only one model call')

// Explicit /persistent <request> uses the same analyzer; a second objective updates
// the same Goal, while a ready structured objective is accepted without a call.
const agent8 = addRouteAgent('s8')
const calls8 = llmCalls.length
let result8 = await cmd3.handler({ agent: agent8, rawInput: ' 请帮我重构目标创建，保留现有测试，只改 index.js。谢谢！' })
assert.equal(result8.kind, 'success')
const goal8 = goals.get(agent8)
assert.equal(llmCalls.length - calls8, 1)
assert.equal(goal8.objective, DEFAULT_GOAL)
const goal8Id = goal8.id
queueText(JSON.stringify({ ready: true, target: '把目标陈述改为明确的结果', constraints: ['只改 index.js'], acceptance: [], pending: [] }))
result8 = await cmd3.handler({ agent: agent8, rawInput: ' 再改一下：只改 index.js，把目标说得更明确。' })
assert.equal(result8.kind, 'success')
assert.equal(llmCalls.length - calls8, 2)
assert.equal(goals.get(agent8).id, goal8Id)
assert.match(goals.get(agent8).objective, /^目标：把目标陈述改为明确的结果\n/)
const structured8 = renderClarifiedGoal({ target: '直接提交的已有目标', constraints: ['保持现状'], acceptance: ['无需再次改写'], pending: [] })
result8 = await cmd3.handler({ agent: agent8, rawInput: ' ' + structured8 })
assert.equal(result8.kind, 'success')
assert.equal(llmCalls.length - calls8, 2, 'structured objective is idempotent and skips the model')
assert.equal(goals.get(agent8).objective, structured8)
ok('explicit objective create/edit uses the analyzer and skips already structured input')

// An explicit edit analysis failure must surface and leave the existing Goal intact.
const beforeFailedEdit8 = goals.get(agent8)
const editCalls8 = llmCalls.length
llmPlans.push(async function* () { throw new Error('explicit edit route offline') })
const failedResult8 = await cmd3.handler({ agent: agent8, rawInput: ' 只改 index.js，把目标说得更明确。' })
assert.equal(failedResult8.kind, 'error')
assert.match(failedResult8.text, /explicit edit route offline/)
assert.equal(llmCalls.length - editCalls8, 1)
assert.deepEqual(goals.get(agent8), beforeFailedEdit8, 'failed analysis does not edit objective, id, revision, or phase')
assert.equal(goals.get(agent8).objective, structured8)
assert.match(service3.stateFor('s8').lastError, /^目标分析失败：explicit edit route offline/)
assert.equal(service3.stateFor('s8').phase, 'active')
ok('explicit edit analysis failure throws and leaves the active native Goal unchanged')

// Malformed output is a visible analysis failure: never create from raw prose.
const agent9 = addRouteAgent('s9')
await service3.setEnabled('s9', true)
const logs9 = logs.length
const calls9 = llmCalls.length
const raw9 = '把导出按钮加到设置页，不要动导入功能。'
queueText('I cannot provide structured data for this message.')
events.emit('session/event', { id: 's9' }, { type: 'user/message', data: { content: [{ type: 'text', text: raw9 }], source: { kind: 'user' } } })
await until(() => service3.stateFor('s9').lastError?.includes('模型没有返回有效结果'), 'malformed analysis is recorded as failure', 3000)
assert.equal(goals.get(agent9), undefined, 'malformed analysis never falls back to the raw message')
assert.equal(llmCalls.length - calls9, 1)
assert.equal(service3.stateFor('s9').phase, 'awaiting')
assert.equal(service3.stateFor('s9').pending, raw9, 'raw request stays pending for clarification')
assert.match(service3.stateFor('s9').lastError, /目标分析失败：模型没有返回有效结果/)
assert.ok(logs.slice(logs9).some((line) => line.includes('模型没有返回有效结果')))
let failedPrompt9 = service3.promptFor('s9')
assert.match(failedPrompt9, /could not be analyzed into a clear objective/)
assert.match(failedPrompt9, /Do not treat the failed request as an approved objective/)
assert.match(failedPrompt9, /目标分析失败/)
assert.match(service3.statusHint(service3.stateFor('s9')), /补充具体信息后发送/)
await sleep(80)
assert.equal(goals.get(agent9), undefined, 'failure does not schedule an automatic model retry')
assert.equal(llmCalls.length - calls9, 1, 'failed analysis is attempted only once')
ok('malformed output creates no Goal, exposes the analysis failure and prompt, and does not retry automatically')

// A new human reply after failure is the next request; analyze it once with the
// old fragment retained in session history (provided by DSH, empty in this fake).
const clarified9 = { ready: true, target: '在设置页添加导出按钮，同时保留现有导入功能。', constraints: ['保留现有导入功能'], acceptance: [], pending: [] }
queueText(JSON.stringify(clarified9))
events.emit('session/event', { id: 's9' }, { type: 'user/message', data: { content: [{ type: 'text', text: '补充：要加的是设置页的导出按钮，现有导入功能不要动。' }], source: { kind: 'user' } } })
await until(() => goals.get(agent9) && service3.stateFor('s9').phase === 'active', 'clarification after failed analysis creates goal', 3000)
assert.equal(llmCalls.length - calls9, 2, 'only the new human reply triggers a second analysis')
assert.equal(goals.get(agent9).objective, renderClarifiedGoal(clarified9))
assert.equal(goals.get(agent9).objective, '目标：在设置页添加导出按钮，同时保留现有导入功能。\n明确约束：\n- 保留现有导入功能')
assert.equal(service3.stateFor('s9').pending, null)
assert.equal(service3.stateFor('s9').lastError, null)
ok('after failed analysis a human clarification is analyzed once and creates the clear Goal')

// A stream failure records an explicit error and leaves no Goal or retry loop.
const agent10 = addRouteAgent('s10')
await service3.setEnabled('s10', true)
const logs10 = logs.length
const calls10 = llmCalls.length
const raw10 = '写一份简短说明，并验证输出。'
llmPlans.push(async function* () { throw new Error('upstream unavailable') })
events.emit('session/event', { id: 's10' }, { type: 'user/message', data: { content: [{ type: 'text', text: raw10 }], source: { kind: 'user' } } })
await until(() => service3.stateFor('s10').lastError?.includes('upstream unavailable'), 'stream failure is recorded', 3000)
assert.equal(goals.get(agent10), undefined, 'stream failure never falls back to the raw message')
assert.equal(service3.stateFor('s10').phase, 'awaiting')
assert.equal(service3.stateFor('s10').pending, raw10)
assert.match(service3.stateFor('s10').lastError, /^目标分析失败：upstream unavailable$/)
assert.match(service3.promptFor('s10'), /upstream unavailable/)
assert.ok(logs.slice(logs10).some((line) => line.includes('尚未创建 Goal')))
await sleep(80)
assert.equal(llmCalls.length - calls10, 1)
assert.equal(goals.get(agent10), undefined)
await service3.setEnabled('s10', false)
ok('model stream failure is exposed, retains the pending request, and creates no Goal')

// Abort the bounded auxiliary call on timeout; failure is explicit, not fallback.
const agent11 = addRouteAgent('s11')
await service3.setEnabled('s11', true)
const priorTimeout = service3.goalClarifyTimeoutMs
const calls11 = llmCalls.length
let sawAbort = false
service3.goalClarifyTimeoutMs = 30
llmPlans.push(async function* (signal) {
  await new Promise((resolve) => {
    if (signal.aborted) { sawAbort = true; resolve(); return }
    signal.addEventListener('abort', () => { sawAbort = true; resolve() }, { once: true })
  })
  yield { type: 'finish', reason: { kind: 'aborted' } }
})
try {
  events.emit('session/event', { id: 's11' }, { type: 'user/message', data: { content: [{ type: 'text', text: '超时后不应把原文当目标。' }], source: { kind: 'user' } } })
  await until(() => service3.stateFor('s11').lastError?.includes('timed out'), 'timeout is recorded', 3000)
  assert.equal(sawAbort, true, 'the timeout aborts its own auxiliary call')
  assert.equal(goals.get(agent11), undefined, 'timeout never falls back to the raw message')
  assert.equal(service3.stateFor('s11').phase, 'awaiting')
  assert.equal(service3.stateFor('s11').pending, '超时后不应把原文当目标。')
  assert.match(service3.promptFor('s11'), /timed out/)
  assert.equal(llmCalls.length - calls11, 1)
} finally {
  service3.goalClarifyTimeoutMs = priorTimeout
}
await service3.setEnabled('s11', false)
ok('clarifier timeout aborts its own auxiliary call, reports the failure, and creates no Goal')

// A Goal reset/disable while analysis is in flight must not create a late ghost Goal.
const agent12 = addRouteAgent('s12')
await service3.setEnabled('s12', true)
let release12
const gate12 = new Promise((resolve) => { release12 = resolve })
const calls12 = llmCalls.length
llmPlans.push(async function* () {
  await gate12
  yield { type: 'text-delta', index: 0, text: JSON.stringify({ ready: true, target: '不应创建的迟到目标', constraints: [], acceptance: ['没有 Goal 被创建'], pending: [] }) }
  yield { type: 'finish', reason: { kind: 'stop' } }
})
events.emit('session/event', { id: 's12' }, { type: 'user/message', data: { content: [{ type: 'text', text: '这条请求在分析中被取消。' }], source: { kind: 'user' } } })
await until(() => llmCalls.length > calls12, 'analysis entered before disable', 3000)
await service3.setEnabled('s12', false)
release12()
await sleep(60)
assert.equal(goals.get(agent12), undefined, 'stale analysis result cannot create a Goal after disable')
assert.equal(service3.stateFor('s12').enabled, false)
ok('async analysis revalidates after await and cannot create a stale Goal')


// A context-dependent fragment is analyzed from the full recent conversation;
// the model result (not the fragment or its first sentence) becomes the Goal.
const agent13 = addRouteAgent('s13')
agent13.session.deriveMessages = () => [
  { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '请给设置页加一个导出按钮，保留导入功能，暂时不要发布。' }] },
  { role: 'assistant', content: [{ type: 'text', text: '已加好设置页导出按钮，并通过了导出测试。' }] },
]
await service3.setEnabled('s13', true)
const calls13 = llmCalls.length
const fragment13 = '这个功能怎么样？可以发布吗？'
const resolved13 = { ready: true, target: '评估已实现的设置页导出按钮与导入兼容性，并判断能否发布。', constraints: ['保留现有导入功能'], acceptance: [], pending: [] }
queueText(JSON.stringify(resolved13))
events.emit('session/event', { id: 's13' }, { type: 'user/message', data: { content: [{ type: 'text', text: fragment13 }], source: { kind: 'user' } } })
await until(() => goals.get(agent13) && service3.stateFor('s13').phase === 'active', 'contextual fragment analyzed', 3000)
assert.equal(llmCalls.length - calls13, 1)
const call13 = llmCalls[calls13]
const prompt13 = call13.options.messages[0].content[0].text
const payload13 = JSON.parse(prompt13.slice(prompt13.indexOf('\n') + 1))
assert.equal(payload13.current_request, fragment13)
assert.deepEqual(payload13.recent_conversation, [
  { role: 'user', text: '请给设置页加一个导出按钮，保留导入功能，暂时不要发布。' },
  { role: 'assistant', text: '已加好设置页导出按钮，并通过了导出测试。' },
])
assert.equal(goals.get(agent13).objective, renderClarifiedGoal(resolved13))
assert.ok(!goals.get(agent13).objective.includes(fragment13), 'the fragment is resolved, not copied as the Goal')
ok('a context-dependent fragment is analyzed with real recent conversation; its resolved result becomes the Goal')

// Genuinely missing context must return one question, not a guessed Goal.
const agent14 = addRouteAgent('s14')
await service3.setEnabled('s14', true)
const calls14 = llmCalls.length
const fragment14 = '这个功能怎么样？发布一下。'
const question14 = '你指的是哪一个功能？希望发布到哪个渠道？'
queueText(JSON.stringify({ ready: false, question: question14 }))
events.emit('session/event', { id: 's14' }, { type: 'user/message', data: { content: [{ type: 'text', text: fragment14 }], source: { kind: 'user' } } })
await until(() => service3.stateFor('s14').lastError?.includes('需要补充信息'), 'clarification question recorded', 3000)
assert.equal(goals.get(agent14), undefined, 'genuine ambiguity never becomes a guessed Goal')
assert.equal(llmCalls.length - calls14, 1)
assert.equal(service3.stateFor('s14').phase, 'awaiting')
assert.equal(service3.stateFor('s14').pending, fragment14, 'the original ambiguous request remains pending')
assert.equal(service3.stateFor('s14').lastError, '需要补充信息：' + question14)
assert.match(service3.promptFor('s14'), new RegExp(question14))
assert.match(service3.promptFor('s14'), /Do not treat the failed request as an approved objective/)
assert.match(promptDef.text({ agent: { id: 's14' } }), new RegExp(question14))
assert.match(service3.statusHint(service3.stateFor('s14')), /补充具体信息后发送/)
await sleep(80)
assert.equal(llmCalls.length - calls14, 1, 'asking for clarification does not auto-loop the model')
assert.equal(goals.get(agent14), undefined)
await service3.setEnabled('s14', false)
ok('unclear fragment returns ready:false: no Goal, explicit question in status and prompt, one model call')

// A periodic restore racing an in-flight analysis must never start a second paid call.
const agent15 = addRouteAgent('s15')
await service3.setEnabled('s15', true)
let release15
const gate15 = new Promise((resolve) => { release15 = resolve })
const calls15 = llmCalls.length
llmPlans.push(async function* () {
  await gate15
  yield { type: 'text-delta', index: 0, text: JSON.stringify({ ready: true, target: '只分析一次并创建明确目标', constraints: [], acceptance: [], pending: [] }) }
  yield { type: 'finish', reason: { kind: 'stop' } }
})
events.emit('session/event', { id: 's15' }, { type: 'user/message', data: { content: [{ type: 'text', text: '分析完成前还原任务可能再次触发。' }], source: { kind: 'user' } } })
await until(() => llmCalls.length > calls15, 'overlap test analysis in flight', 3000)
service3.reconcileAgent(agent15, 'analysis-in-flight')
service3.reconcileAgent(agent15, 'analysis-in-flight-again')
await sleep(40)
assert.equal(llmCalls.length - calls15, 1, 'restore sees an already-running analysis and does not start another')
release15()
await until(() => goals.get(agent15) && service3.stateFor('s15').phase === 'active', 'overlap test goal created', 3000)
await sleep(80)
assert.equal(llmCalls.length - calls15, 1, 'overlapping restore also does not rerun after success')
assert.equal(goals.get(agent15).objective, '目标：只分析一次并创建明确目标')
ok('restore reconciliation racing in-flight analysis never starts a duplicate model call')

// First explicit request failure: no Goal exists, error is visible, one call only.
const agent16 = addRouteAgent('s16')
const calls16 = llmCalls.length
queueText('not a valid analysis')
const failedResult16 = await cmd3.handler({ agent: agent16, rawInput: ' 请整理需求并落地目标。' })
assert.equal(failedResult16.kind, 'error')
assert.match(failedResult16.text, /模型没有返回有效结果/)
assert.equal(goals.get(agent16), undefined, 'failed first explicit analysis creates no Goal')
assert.equal(llmCalls.length - calls16, 1)
assert.equal(service3.stateFor('s16').phase, 'awaiting')
assert.match(service3.stateFor('s16').lastError, /目标分析失败：模型没有返回有效结果/)
assert.match(service3.promptFor('s16'), /could not be analyzed into a clear objective/)
await service3.setEnabled('s16', false)
ok('first explicit analysis failure throws, creates no Goal, and reports the error')

// Transcript context is recent and bounded: no old messages, no giant prompt.
const agent17 = addRouteAgent('s17')
const history17 = []
for (let i = 0; i < 12; i += 1) {
  history17.push({ role: i % 2 ? 'assistant' : 'user', source: { kind: i % 2 ? 'assistant' : 'user' }, content: [{ type: 'text', text: (i === 11 ? '最新历史消息 ' : i === 0 ? '最早历史消息 ' : '历史消息' + i + ' ') + String(i).repeat(2500) }] })
}
agent17.session.deriveMessages = () => history17
await service3.setEnabled('s17', true)
const calls17 = llmCalls.length
queueText(JSON.stringify({ ready: true, target: '综合近期讨论给出下一步', constraints: [], acceptance: [], pending: [] }))
events.emit('session/event', { id: 's17' }, { type: 'user/message', data: { content: [{ type: 'text', text: '整理以上讨论，给出下一步。' }], source: { kind: 'user' } } })
await until(() => goals.get(agent17) && service3.stateFor('s17').phase === 'active', 'bounded context analyzed', 3000)
assert.equal(llmCalls.length - calls17, 1)
const prompt17 = llmCalls[calls17].options.messages[0].content[0].text
const payload17 = JSON.parse(prompt17.slice(prompt17.indexOf('\n') + 1))
const context17 = payload17.recent_conversation
assert.ok(context17.length > 0 && context17.length <= 8, 'at most eight recent context entries')
assert.ok(context17.reduce((sum, m) => sum + m.text.length, 0) <= 6000, 'context text bounded to 6000 chars')
assert.ok(context17.every((m) => m.text.length <= 1800), 'each historical message keeps head and tail within 1800 chars')
assert.ok(context17.some((m) => m.text.startsWith('最新历史消息')), 'latest history is included')
assert.ok(!context17.some((m) => m.text.includes('最早历史消息')), 'oldest history is excluded by the budget')
assert.ok(prompt17.length < 7500, 'auxiliary payload (request + bounded history + contract wrapper) stays small')
ok('recent conversation sampling keeps the latest history within 8 messages, 1800 per message, 6000 total')

// Regression: the assistant's own checks after an earlier request must not // leak into the next Goal's acceptance.
const agent18 = addRouteAgent('s18')
const request18 = '请让工程流程更轻量，改动必须可离线验证，同时兼容后续升级。'
agent18.session.deriveMessages = () => [
  { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: request18 }] },
  { role: 'assistant', content: [{ type: 'text', text: '下一步先核对系统本次生成的 Goal；额度恢复后重新分析，确认后再开始。' }] },
  { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '继续刚才的新目标' }] },
]
const analysis18 = {
  ready: true,
  target: '让 DSH 工程流程更轻量并兼容后续升级。',
  constraints: ['兼容后续升级'],
  acceptance: [
    { criterion: '改动可离线验证', quote: '改动必须可离线验证' },
    { criterion: '先核对系统本次生成的 Goal', quote: '先核对系统本次生成的 Goal' },
    { criterion: '额度恢复后重新分析', quote: '额度恢复后重新分析' },
  ],
  pending: [],
}
queueText(JSON.stringify(analysis18))
await service3.setEnabled('s18', true)
const calls18 = llmCalls.length
events.emit('session/event', { id: 's18' }, { type: 'user/message', data: { content: [{ type: 'text', text: '继续刚才的新目标' }], source: { kind: 'user' } } })
await until(() => goals.get(agent18) && service3.stateFor('s18').phase === 'active', 'grounded acceptance Goal', 3000)
assert.equal(llmCalls.length - calls18, 1)
const objective18 = goals.get(agent18).objective
assert.equal(objective18, renderClarifiedGoal({ ...analysis18, acceptance: ['改动可离线验证'] }))
assert.ok(objective18.includes('验收标准：\n- 改动可离线验证'))
for (const leaked of ['先核对系统本次生成的 Goal', '额度恢复后重新分析', '确认后再开始']) assert.ok(!objective18.includes(leaked), 'assistant process narration must not become acceptance: ' + leaked)
ok('end to end: only a criterion quoted verbatim by the human survives analysis; assistant checks are excluded')

service3.dispose()
await service3.writeChain

if (logs.length) console.log('logged warnings:', logs.slice(0, 10).join(' | '))
console.log('HOST SMOKE OK (' + tests + ' groups)')
