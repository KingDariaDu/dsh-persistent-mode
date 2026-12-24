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

const { PersistentModeService, clarifyGoalRequest, isClarifiedGoalObjective, renderClarifiedGoal } = await import('./index.js')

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
  const agent = { id, status: 'running', cancelCalls: [], session: { header: { cwd: workdir } },
    cancel(cause, options) { this.cancelCalls.push({ cause, options }) } }
  agents.set(id, agent)
  return agent
}
const ctx = {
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
for (const part of ['update_goal action=edit', 'get_goal is read-only', 'Do not paste or lightly reword', '目标', '明确约束', '验收标准', '待确认', 'Do not append or paste the raw request', 'through the session model', 'Never invent scope', 'Do not call create_goal then']) {
  assert.ok(guidance.includes(part), 'guidance covers: ' + part)
}

// Let the cold-start restore pass fire while there are no records yet.
await sleep(850)

let tests = 0
function ok(label) { tests += 1; console.log('  ok ' + label) }

// ---- awaiting -> first human message becomes the objective ----------------
const agent = addAgent('s1')
assert.equal(service.stateFor('s1').phase, 'off')
let state = await service.setEnabled('s1', true)
assert.equal(state.phase, 'awaiting'); assert.equal(state.deadlineAt, null)
assert.match(service.promptFor('s1'), /No goal exists yet/)
assert.match(promptDef.text({ agent: { id: 's1' } }), /<goal_definition>[\s\S]*<persistent_mode>/)
assert.match(promptDef.text({ agent: { id: 's1' } }), /analyzed into the structured native goal objective/)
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
const widgetObjective = clarifyGoalRequest('Build the widget\nand verify it')
assert.equal(goal.objective, widgetObjective)
assert.ok(isClarifiedGoalObjective(goal.objective))
assert.match(goal.objective, /^目标：Build the widget\nand verify it\n明确约束：/)
assert.match(goal.objective, /原始请求（范围与意图以此为准）：\nBuild the widget\nand verify it$/)
assert.equal(goal.maxGoalRounds, 8)
assert.equal(goal.activation, 'armed')
state = service.stateFor('s1')
assert.equal(state.phase, 'active'); assert.equal(state.enabled, true)
assert.equal(state.goalId, goal.id); assert.equal(state.pending, null); assert.ok(state.deadlineAt > Date.now() + 23 * 3600 * 1000)
assert.match(service.promptFor('s1'), /Build the widget/)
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
assert.equal(retryGoal.objective, clarifyGoalRequest('Ship the pending objective'))
assert.equal(retryGoal.activation, 'armed')
pendingState = service.stateFor('s2')
assert.equal(pendingState.goalId, retryGoal.id); assert.equal(pendingState.pending, null); assert.equal(pendingState.lastError, null)
assert.ok(pendingState.deadlineAt > Date.now() + 23 * 3600 * 1000)
assert.deepEqual(goals.createAttempts.filter((attempt) => attempt.sessionId === 's2').map((attempt) => attempt.objective), [clarifyGoalRequest('Ship the pending objective'), clarifyGoalRequest('Ship the pending objective')])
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

// ---- completion drops the record -----------------------------------------
state = await service.setEnabled('s1', true)
assert.equal(state.phase, 'active')
goals.finish(agent)
state = service.stateFor('s1')
assert.equal(state.enabled, false); assert.equal(state.phase, 'off')
assert.equal(state.lastStop.reason, 'complete')
assert.equal(service.promptFor('s1'), '')
ok('completed goal turns persistent mode off')

// ---- command handler ------------------------------------------------------
const cmd = commands.get('persistent')
let result = await cmd.handler({ agent, rawInput: ' status' })
assert.match(result.text, /持久模式/)
result = await cmd.handler({ agent, rawInput: ' 写一个演示' })
assert.equal(result.kind, 'success')
const demoObjective = clarifyGoalRequest('写一个演示')
assert.equal(goals.get(agent).objective, demoObjective)
assert.ok(isClarifiedGoalObjective(goals.get(agent).objective))
assert.equal(service.stateFor('s1').phase, 'active')
// An already structured objective is accepted unchanged (idempotent), e.g.
// when a model already followed <goal_definition>.
const structuredDemo = clarifyGoalRequest('请帮我重构页面并添加测试。谢谢！')
assert.equal(clarifyGoalRequest(structuredDemo), structuredDemo)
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
const stateFile = join(process.env.DSH_HOME, 'persistent-mode', 'state.json')
writeFileSync(stateFile, JSON.stringify({ version: 1, sessions: {
  s4: { goalId: null, pending: 'Restored pending objective', rest: null, wake: null },
  s5: { goalId: null, pending: 'Created before restart', rest: null, wake: null },
} }, null, 2))
const service2 = new PersistentModeService(ctx, { deadlineHours: 24, maxGoalRounds: 8, restPollSeconds: 0.05 })
await service2.start()
assert.equal(service2.stateFor('s4').phase, 'awaiting')
assert.equal(service2.stateFor('s4').pending, 'Restored pending objective')
await until(() => goals.get(recoverAgent) && service2.stateFor('s4').phase === 'active'
  && service2.stateFor('s5').phase === 'active', 'restart pending/self-heal recovery', 3000)
assert.equal(goals.get(recoverAgent).objective, clarifyGoalRequest('Restored pending objective'))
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
service2.dispose()
await service2.writeChain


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
        const fallback = { target: '验证同一会话渠道的目标分析', constraints: [], acceptance: ['目标由分析结果创建，且模型只调用一次'], pending: [] }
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
ctx.llm = fakeLlm
const service3 = new PersistentModeService(ctx, { deadlineHours: 24, maxGoalRounds: 8, restPollSeconds: 0.05 })
await service3.start()
const cmd3 = commands.get('persistent')

const raw6 = '你好，我有个想法，你帮我改一下 persistent mode：现在别直接把我的整句话当 goal 了。先分析需求，把它梳理成更明确的目标，保留必须保留的约束。只允许当前会话的渠道，别换模型。谢谢！'
const parsed6 = {
  target: '改造持久模式的目标创建：写入原生 Goal 前先分析需求，生成清晰、可验收的目标，而不是复制整段原文。',
  constraints: ['保留原始请求中的必须保留约束', '只使用当前会话渠道，不切换模型'],
  acceptance: ['显式与自动创建路径都只写入经过分析的目标陈述', '回归测试通过并记录实际证据'],
  pending: [],
}
queueText('分析如下：\n' + JSON.stringify(parsed6))
const agent6 = addRouteAgent('s6')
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
assert.match(call6.options.system, /goal analyst/)
assert.match(call6.options.messages[0].content[0].text, /别直接把我的整句话当 goal 了/)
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
assert.equal(goals.get(agent7).objective, renderClarifiedGoal({ target: '验证同一会话渠道的目标分析', constraints: [], acceptance: ['目标由分析结果创建，且模型只调用一次'], pending: [] }))
ok('transient create failure retries with the cached semantic objective and only one model call')

// Explicit /persistent <request> uses the same analyzer; a second objective updates
// the same Goal, while a ready structured objective is accepted without a call.
const agent8 = addRouteAgent('s8')
const calls8 = llmCalls.length
let result8 = await cmd3.handler({ agent: agent8, rawInput: ' 请帮我重构目标创建，保留现有测试，只改 index.js。谢谢！' })
assert.equal(result8.kind, 'success')
const goal8 = goals.get(agent8)
assert.equal(llmCalls.length - calls8, 1)
assert.equal(goal8.objective, renderClarifiedGoal({ target: '验证同一会话渠道的目标分析', constraints: [], acceptance: ['目标由分析结果创建，且模型只调用一次'], pending: [] }))
const goal8Id = goal8.id
queueText(JSON.stringify({ target: '把目标陈述改为明确的结果', constraints: ['只改 index.js'], acceptance: ['目标中不含对话性措辞'], pending: [] }))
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

// Malformed output falls back to deterministic structure rather than creating a vague or invented Goal.
const agent9 = addRouteAgent('s9')
await service3.setEnabled('s9', true)
const logs9 = logs.length
queueText('I cannot provide structured data for this message.')
events.emit('session/event', { id: 's9' }, { type: 'user/message', data: { content: [{ type: 'text', text: '把导出按钮加到设置页，不要动导入功能。' }], source: { kind: 'user' } } })
await until(() => goals.get(agent9) && service3.stateFor('s9').phase === 'active', 'malformed analysis fallback', 3000)
assert.equal(goals.get(agent9).objective, clarifyGoalRequest('把导出按钮加到设置页，不要动导入功能。'))
assert.ok(logs.slice(logs9).some((line) => line.includes('no valid structured objective')))
ok('malformed model output keeps the deterministic structured fallback and warns')

// A stream failure also keeps pending retryable and uses the analyzed fallback.
const agent10 = addRouteAgent('s10')
await service3.setEnabled('s10', true)
const logs10 = logs.length
llmPlans.push(async function* () { throw new Error('upstream unavailable') })
events.emit('session/event', { id: 's10' }, { type: 'user/message', data: { content: [{ type: 'text', text: '写一份简短说明，并验证输出。' }], source: { kind: 'user' } } })
await until(() => goals.get(agent10) && service3.stateFor('s10').phase === 'active', 'stream failure fallback', 3000)
assert.equal(goals.get(agent10).objective, clarifyGoalRequest('写一份简短说明，并验证输出。'))
assert.ok(logs.slice(logs10).some((line) => line.includes('goal clarification model failed')))
ok('model stream failure falls back without losing the request')

// Abort the bounded auxiliary call on timeout; the fallback still creates a Goal.
const agent11 = addRouteAgent('s11')
await service3.setEnabled('s11', true)
const priorTimeout = service3.goalClarifyTimeoutMs
let sawAbort = false
service3.goalClarifyTimeoutMs = 30
llmPlans.push(async function* (signal) {
  await new Promise((resolve, reject) => {
    if (signal.aborted) { sawAbort = true; resolve(); return }
    signal.addEventListener('abort', () => { sawAbort = true; resolve() }, { once: true })
  })
  yield { type: 'finish', reason: { kind: 'aborted' } }
})
try {
  events.emit('session/event', { id: 's11' }, { type: 'user/message', data: { content: [{ type: 'text', text: '超时也要保留请求并回退。' }], source: { kind: 'user' } } })
  await until(() => goals.get(agent11) && service3.stateFor('s11').phase === 'active', 'timeout fallback', 3000)
  assert.equal(sawAbort, true)
  assert.equal(goals.get(agent11).objective, clarifyGoalRequest('超时也要保留请求并回退。'))
} finally {
  service3.goalClarifyTimeoutMs = priorTimeout
}
ok('clarifier timeout aborts its own auxiliary call and still creates the Goal from fallback')

// A Goal reset/disable while analysis is in flight must not create a late ghost Goal.
const agent12 = addRouteAgent('s12')
await service3.setEnabled('s12', true)
let release12
const gate12 = new Promise((resolve) => { release12 = resolve })
const calls12 = llmCalls.length
llmPlans.push(async function* () {
  await gate12
  yield { type: 'text-delta', index: 0, text: JSON.stringify({ target: '不应创建的迟到目标', constraints: [], acceptance: ['没有 Goal 被创建'], pending: [] }) }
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

service3.dispose()
await service3.writeChain

if (logs.length) console.log('logged warnings:', logs.slice(0, 10).join(' | '))
console.log('HOST SMOKE OK (' + tests + ' groups)')
