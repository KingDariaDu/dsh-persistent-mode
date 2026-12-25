import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const source = readFileSync(new URL('./client.js', import.meta.url), 'utf8')
let loadedModule = null
let styleNode = null
const documentStub = {
  getElementById(id) { return styleNode && styleNode.id === id ? styleNode : null },
  createElement(tag) { return { tag, id: '', textContent: '', parentNode: null } },
  addEventListener() {}, removeEventListener() {},
  body: {},
  head: {
    appendChild(node) { styleNode = node; node.parentNode = this },
    removeChild(node) { if (styleNode === node) styleNode = null },
  },
}
const windowStub = {
  __ModuleLoader__: { load(value) { loadedModule = value } },
  addEventListener() {}, removeEventListener() {},
  innerWidth: 1440, innerHeight: 900,
}
globalThis.requestAnimationFrame = (fn) => setTimeout(() => fn(0), 0)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)

let nextInterval = 1
const intervals = new Map()
function setIntervalStub(fn, ms) { const id = nextInterval++; intervals.set(id, { fn, ms }); return id }
function clearIntervalStub(id) { intervals.delete(id) }

let states = new Map()
let fetchCalls = []
function makeState(phase) {
  const enabled = phase !== 'off'
  const result = {
    sessionId: '', enabled, phase,
    goalId: enabled ? 'goal-' + phase : null,
    goalPhase: enabled ? phase : 'off',
    activation: enabled ? 'armed' : 'disarmed',
    objective: 'Ship the persistent feature',
    roundsStarted: 4, maxGoalRounds: 512,
    startedAt: Date.now() - 60000, deadlineAt: Date.now() + 3600000, remainingMs: 3600000,
    rest: null, wake: null, lastError: null, lastStop: null,
    config: { deadlineHours: 24, maxGoalRounds: 512, restPollSeconds: 30 },
  }
  return result
}
states.set('s-off', makeState('off'))
states.set('s-models', makeState('off'))
let serverSettings = { deadlineHours: 24, maxGoalRounds: 512, restPollSeconds: 30, effortSlider: true, motion: 'auto', sound: false }
function reply(payload, ok = true) { return { ok, status: ok ? 200 : 500, async json() { return payload } } }
async function fetchStub(url, init = {}) {
  const parsed = new URL(url, 'http://dsh.test')
  const method = (init.method || 'GET').toUpperCase()
  const body = init.body ? JSON.parse(init.body) : null
  fetchCalls.push({ url, method, path: parsed.pathname, body, headers: init.headers || {} })
  if (parsed.pathname === '/persistent-mode/api/settings') {
    if (method === 'GET') return reply({ ok: true, settings: structuredClone(serverSettings) })
    return reply({ ok: true, settings: structuredClone(serverSettings) })
  }
  if (method === 'GET' && parsed.pathname === '/persistent-mode/api/status') {
    const id = parsed.searchParams.get('sessionId')
    return reply({ ok: true, state: structuredClone(states.get(id)) })
  }
  if (method === 'POST' && parsed.pathname === '/persistent-mode/api/toggle') {
    assert.equal(init.headers['x-persistent-mode'], 'toggle')
    const state = states.get(body.sessionId)
    state.enabled = body.enabled === true
    state.phase = state.enabled ? 'active' : 'off'
    return reply({ ok: true, state: structuredClone(state) })
  }
  if (method === 'POST' && parsed.pathname === '/persistent-mode/api/action') {
    assert.equal(init.headers['x-persistent-mode'], 'action')
    assert.ok(body && typeof body.sessionId === 'string' && typeof body.action === 'string')
    const state = states.get(body.sessionId)
    assert.ok(state, 'the action targets a status fixture')
    if (body.sessionId === 's-mode-error') throw new Error('Action rejected')
    if (body.action === 'pause') state.phase = 'paused'
    else if (body.action === 'wake' || body.action === 'resume') state.phase = 'active'
    else if (body.action === 'stop') { state.enabled = false; state.phase = 'off' }
    else assert.fail('unexpected persistent mode action ' + body.action)
    return reply({ ok: true, state: structuredClone(state) })
  }
  throw new Error('Unexpected fetch: ' + method + ' ' + url)
}
const flush = (ms = 25) => new Promise((resolve) => setTimeout(resolve, ms))

function substitute(template, params) {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, key) => params[key] === undefined ? match : String(params[key]))
}
let dictionaries = null
const cleanups = []
const registrations = []
const ctx = {
  effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup) },
  locale: {
    register(namespace, dict) { dictionaries = dict; return () => {} },
    bind() { return (key, params) => substitute((dictionaries && dictionaries.zh && dictionaries.zh[key]) || key, params) },
    getSnapshot() { return { revision: 1 } }, subscribe() { return () => {} },
  },
  slots: {
    inject(name, fn) { const result = fn(); assert.ok(result); return () => {} },
    register(definition, component) { registrations.push({ definition, component }); return () => {} },
  },
}
let directoryState = {
  current: { provider: 'openai', model: 'astra', reasoningEffort: 'xhigh' },
  groups: [{ id: 'openai', name: 'OpenAI', models: [
    { id: 'astra', name: 'GPT-6.3 Astra', reasoning: {
      efforts: [{ id: 'low', name: 'Low' }, { id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }, { id: 'xhigh', name: 'Extra High' }, { id: 'max', name: 'Max' }],
      defaultEffort: 'xhigh',
    } },
    { id: 'twin', name: 'GPT-6.3 Twin', reasoning: {
      efforts: [{ id: 'low', name: 'Low' }, { id: 'medium', name: 'Medium' }, { id: 'high', name: 'High' }, { id: 'xhigh', name: 'Extra High' }, { id: 'max', name: 'Max' }],
      defaultEffort: 'high',
    } },
    { id: 'plain', name: 'GPT-6.3 Plain', reasoning: {
      efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }],
      defaultEffort: 'low',
    } },
  ] }],
  failures: [], routable: null, status: 'ready', pending: null, error: null,
}
const directorySelectCalls = []
let directoryLoads = 0
const directoryHandle = {
  store: { subscribe() { return () => {} }, getSnapshot() { return directoryState } },
  load() { directoryLoads += 1; return Promise.resolve({ ok: true }) },
  select(payload) {
    directorySelectCalls.push(payload)
    directoryState = { ...directoryState, current: { ...directoryState.current, ...payload } }
    return Promise.resolve({ ok: true })
  },
}
ctx.modelDirectories = { directoryFor() { return directoryHandle } }

let activeHook = null
const ReactStub = {
  createElement(type, props, ...children) {
    return { type, props: { ...(props || {}), children: children.length === 0 ? undefined : children.length === 1 ? children[0] : children } }
  },
  useCallback(fn) { return fn },
  useMemo(fn) { return fn() },
  useState(initial) {
    const i = hookSlot()
    const inst = activeHook
    if (!(i in inst.states)) inst.states[i] = typeof initial === 'function' ? initial() : initial
    return [inst.states[i], (value) => { inst.states[i] = typeof value === 'function' ? value(inst.states[i]) : value }]
  },
  useRef(initial) {
    const i = hookSlot()
    if (!(i in activeHook.states)) activeHook.states[i] = { current: initial }
    return activeHook.states[i]
  },
  useEffect(fn, deps) { registerEffect(fn, deps) },
  useLayoutEffect(fn, deps) { registerEffect(fn, deps) },
  useSyncExternalStore(subscribe, getSnapshot) {
    const i = hookSlot()
    if (!(i in activeHook.states)) activeHook.states[i] = { unsub: subscribe(() => {}) }
    return getSnapshot()
  },
}
function hookSlot() {
  if (!activeHook) throw new Error('hook used outside a component render')
  return activeHook.cursor++
}
function registerEffect(fn, deps) {
  const i = hookSlot()
  const prev = activeHook.effects.get(i)
  const changed = !prev || deps === undefined || prev.deps === undefined || deps.length !== prev.deps.length || deps.some((v, k) => !Object.is(v, prev.deps[k]))
  if (changed) activeHook.pending.push({ i, fn, deps })
}
function createHarness(component, props) {
  const inst = { states: [], effects: new Map(), cursor: 0, pending: [] }
  inst.render = function () {
    activeHook = inst
    inst.cursor = 0
    inst.pending = []
    let tree
    try { tree = component(props) } finally { activeHook = null }
    for (const pending of inst.pending) {
      const prev = inst.effects.get(pending.i)
      if (prev && typeof prev.cleanup === 'function') prev.cleanup()
      const cleanup = pending.fn()
      inst.effects.set(pending.i, { deps: pending.deps, cleanup })
    }
    return tree
  }
  inst.dispose = function () {
    for (const effect of inst.effects.values()) if (typeof effect.cleanup === 'function') effect.cleanup()
    inst.effects.clear()
    for (const state of inst.states) if (state && typeof state.unsub === 'function') state.unsub()
  }
  return inst
}
async function settle(inst, rounds = 4) {
  let tree
  for (let i = 0; i < rounds; i += 1) { tree = inst.render(); await flush() }
  return inst.render()
}
function flatten(node, out = []) {
  if (node === null || node === undefined || typeof node === 'boolean') return out
  if (Array.isArray(node)) { for (const child of node) flatten(child, out); return out }
  if (typeof node === 'string' || typeof node === 'number') return out
  if (typeof node.type === 'function') { flatten(node.type(node.props), out); return out }
  out.push(node)
  if (node.props && node.props.children !== undefined) flatten(node.props.children, out)
  return out
}
function byClass(tree, cls) { return flatten(tree).filter((n) => typeof n.props.className === 'string' && n.props.className.split(/\s+/).includes(cls)) }
function text(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(text).join('')
  if (typeof node.type === 'function') return text(node.type(node.props))
  return text(node.props && node.props.children)
}
function activeTitle(harnessTree) {
  const heading = byClass(harnessTree, 'dsh-pw-title')[0]
  assert.ok(heading, 'the strength heading is rendered')
  const label = heading.props['aria-label']
  assert.ok(typeof label === 'string' && label.length > 0, 'the heading exposes exactly the current visual label')
  const options = byClass(harnessTree, 'dsh-pw-title-option')
  if (options.length > 0) {
    const active = options.filter((node) => String(node.props.className).split(/\s+/).includes('is-active'))
    assert.equal(active.length, 1, 'exactly one strength label is visually active')
    const idle = byClass(harnessTree, 'dsh-pw-title-idle')[0]
    if (idle.props['aria-hidden'] !== 'true') assert.equal(text(active[0]), label, 'the visible active label matches the heading label')
  }
  return label
}
function fakeKey(key) { return { key, preventDefault() {}, stopPropagation() {}, nativeEvent: {} } }

function cssStyle(style) {
  return Object.entries(style).filter(([, value]) => value !== null && value !== undefined && value !== false).map(([key, value]) => {
    const name = key.startsWith('--') ? key : key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    return name + ':' + String(value)
  }).join(';')
}
function serialize(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (Array.isArray(node)) return node.map(serialize).join('')
  if (typeof node === 'string' || typeof node === 'number') return String(node).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  if (typeof node.type === 'function') return serialize(node.type(node.props))
  let attrs = ''
  for (const [key, value] of Object.entries(node.props)) {
    if (key === 'children' || key === 'ref' || key === 'key' || key === 'dangerouslySetInnerHTML' || typeof value === 'function' || value === null || value === undefined || value === false) continue
    const attrKey = /^(stroke[A-Z]|fillRule$|clipRule$)/.test(key) ? key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase()) : key
    if (key === 'className') attrs += ' class="' + String(value).replace(/"/g, '&quot;') + '"'
    else if (key === 'style') attrs += ' style="' + cssStyle(typeof value === 'string' ? { cssText: value } : value).replace(/"/g, '&quot;') + '"'
    else if (value === true) attrs += ' ' + attrKey
    else attrs += ' ' + attrKey + '="' + String(value).replace(/"/g, '&quot;') + '"'
  }
  return '<' + node.type + attrs + '>' + serialize(node.props.children) + '</' + node.type + '>'
}
function maybePreview(label, tree) {
  const dir = process.env.POWER_PREVIEW_DIR
  if (!dir) return
  mkdirSync(dir, { recursive: true })
  for (const theme of ['light', 'dark']) {
    const card = byClass(tree, 'dsh-pw-card')[0]
    assert.ok(card, 'preview requires an open card')
    const positioned = { ...card, props: { ...card.props, style: { left: '402px', top: '97px', width: '512px' } } }
    const html = '<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' + styleNode.textContent + ' html,body{margin:0;width:100%;height:100%;overflow:hidden} body{' + (theme === 'dark' ? ' background:#1b1b1f' : ' background:#ffffff') + '} .dsh-pw-card{font-synthesis:none}</style></head><body' + (theme === 'dark' ? ' data-ds-dark-theme' : '') + '>' + serialize(positioned) + '</body></html>'
    writeFileSync(dir + '/' + label + '-' + theme + '.html', html)
  }
}

const factory = new Function('window', 'document', 'navigator', 'fetch', 'setInterval', 'clearInterval', source)
factory(windowStub, documentStub, { language: 'zh-CN' }, fetchStub, setIntervalStub, clearIntervalStub)
assert.equal(loadedModule.id, 'dsh-persistent-mode')
let portalCalls = 0
const ReactDOMStub = { createPortal(node) { portalCalls += 1; return node } }
const plugin = loadedModule.factory((name) => { if (name === 'react') return ReactStub; if (name === 'react-dom') return ReactDOMStub; throw new Error('unexpected require ' + name) })
assert.equal(plugin.name, 'dsh-persistent-mode')
assert.ok(Array.isArray(plugin.inject))
plugin.apply(ctx)

assert.ok(styleNode && styleNode.textContent.includes('.dsh-pw-card'), 'style is installed')
for (const marker of ['--pw-title:#0069cc', '--pw-inf-bg:#e8e8e8', '--pw-inf-hover:#d9d9d9', '.dsh-pw-inf:hover', 'content:attr(data-tip)', '@keyframes dsh-pw-drift', 'data-ds-dark-theme', '@media (prefers-reduced-motion:reduce)']) assert.ok(styleNode.textContent.includes(marker), 'CSS marker: ' + marker)
for (const marker of [
  '@property --pw-fill-a{syntax:"<color>";inherits:true;initial-value:#0069cc}',
  'transform-origin:var(--pw-origin-x,50%) var(--pw-origin-y,100%);animation:dsh-pw-rise-in .56s cubic-bezier(.2,.82,.25,1) both',
  '@keyframes dsh-pw-rise-in{from{opacity:0;transform:translate3d(0,13px,0) scale(.93)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}',
  '@keyframes dsh-pw-recede-out{from{opacity:1;transform:translate3d(0,0,0) scale(1)}to{opacity:0;transform:translate3d(0,5px,0) scale(.965)}}',
  '.dsh-pw-title-option{position:absolute;left:50%;top:0;display:block;',
  'transition:transform .48s var(--pw-out),opacity .13s cubic-bezier(.4,0,1,1);will-change:transform,opacity}',
  '.dsh-pw-title-option.is-before{--pw-option-offset:-1}',
  '.dsh-pw-title-option.is-active{z-index:2;opacity:1;transform:translate3d(-50%,0,0) scale(1);transition:transform .48s var(--pw-out),opacity .24s ease .045s}',
  '@keyframes dsh-pw-title-swap{from{opacity:0;transform:translate3d(-50%,7px,0) scale(.985)}',
  '.dsh-pw-title-option[data-tier="ultra"]{color:#704bd7}',
  '.dsh-pw-sub-warning{transform:translate3d(-50%,7px,0) scale(.985);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .48s var(--pw-out)}',
  '.dsh-pw-sub.is-warning .dsh-pw-sub-warning{transform:translate3d(-50%,0,0) scale(1);transition:opacity .24s ease .035s,transform .48s var(--pw-out)}',
  '.dsh-pw-sub.is-warning .dsh-pw-modelbtn{opacity:0;transform:translate3d(0,-7px,0);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .48s var(--pw-out),color .22s ease}',
  '.dsh-pw-card[data-persistent="true"] .dsh-pw-title-idle{opacity:0;transform:translate3d(0,-8px,0) scale(.985);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .46s var(--pw-out)}',
  '@property --pw-progress{syntax:"<number>";inherits:true;initial-value:0}',
  '.dsh-pw-track{transition:--pw-progress .46s var(--pw-out),width .46s var(--pw-out),background-color .36s ease,box-shadow .42s ease}',
  '.dsh-pw-fill{width:100%;background:linear-gradient(90deg,var(--pw-fill-a) 0%,var(--pw-fill-b) var(--pw-fill-mid),var(--pw-fill-c) 100%);clip-path:inset(0 calc((1 - var(--pw-progress,0)) * (100% - 52px) + 26px) 0 0);transition:opacity .16s ease,--pw-fill-a .42s ease,--pw-fill-b .42s ease,--pw-fill-c .42s ease}',
  '.dsh-pw-knob{left:calc(26px + (100% - 52px) * var(--pw-progress,0));transition:opacity .24s ease,transform .38s var(--pw-out),box-shadow .32s ease}',
  '.dsh-pw-track[data-dragging="true"]{transition:--pw-progress .25s cubic-bezier(.22,.8,.28,1),width .46s var(--pw-out),background-color .36s ease,box-shadow .42s ease}',
  '.dsh-pw-dragtip{left:calc(26px + (100% - 52px) * var(--pw-progress,0));animation:dsh-pw-dragtip-in .24s var(--pw-out) both}',
  '.dsh-pw-track[data-dragging="true"] .dsh-pw-fill{transition:opacity .16s ease,--pw-fill-a .32s ease,--pw-fill-b .32s ease,--pw-fill-c .32s ease}',
  '.dsh-pw-track[data-dragging="true"] .dsh-pw-knob{transition:opacity .16s ease,transform .2s ease,box-shadow .2s ease}',
  '.dsh-pw-track:active:not([aria-disabled="true"]) .dsh-pw-knob{transform:scale(1.045);',
  '.dsh-pw-inf[data-active="true"] svg{transform:rotate(180deg)}',
  '.dsh-pw-reset:hover:not(:disabled) svg{transform:rotate(-24deg)}',
  '@keyframes dsh-pw-view-forward{from{opacity:0;transform:translate3d(14px,0,0)}',
  '@keyframes dsh-pw-view-back{from{opacity:0;transform:translate3d(-10px,0,0)}',
  '@keyframes dsh-pw-field-in{from{opacity:0}to{opacity:1}}',
  '@keyframes dsh-pw-dot-on{from{transform:scale(.7);opacity:.6}to{transform:scale(1);opacity:1}}',
  'animation:dsh-pw-drift var(--pw-dur) linear var(--pw-delay) infinite;will-change:transform}',
]) assert.ok(styleNode.textContent.includes(marker), 'motion CSS marker: ' + marker)
assert.ok(!styleNode.textContent.includes('.dsh-pw-track[data-dragging="true"] .dsh-pw-fill{transition:background .2s ease}'), 'dragging must no longer disable fill movement')
assert.ok(!styleNode.textContent.includes('.dsh-pw-track[data-dragging="true"] .dsh-pw-knob{transition:opacity .12s ease,transform .12s ease}'), 'dragging must no longer disable knob movement')
assert.ok(!styleNode.textContent.includes('animation-play-state'), 'no paused star animations are retained for hidden fields')
assert.ok(!styleNode.textContent.includes('.dsh-pw-card[data-field="true"] .dsh-pw-field{'), 'the star layer is mounted on demand instead of hidden by CSS')
assert.ok(styleNode.textContent.includes('.dsh-pw-card *::after{corner-shape:round}'), 'plugin surfaces opt out of the DSH global superellipse shape')
assert.ok(!/@media\s*\(prefers-reduced-motion:reduce\)\{\.dsh-pw-card\[data-motion="auto"\]/.test(styleNode.textContent), 'Auto star motion must not be disabled by the host OS reduced-motion preference')
assert.ok(styleNode.textContent.includes('.dsh-pw-card[data-motion="reduced"] *{animation:none!important;transition:none!important}'), 'explicit Reduced setting still disables card animation')
assert.ok(!styleNode.textContent.includes('transition:clip-path'), 'the fill does not independently tween its clip edge')
assert.ok(!styleNode.textContent.includes('transition:left .46s') && !styleNode.textContent.includes('transition:left .25s'), 'the knob does not independently tween its left offset')
assert.ok(!/transition:[^;}]*left \.46s[^;}]*var\(--pw-out\)/.test(styleNode.textContent.replace(/transition:left \.46s var\(--pw-out\),opacity/g, '')), 'no normal geometry transition remains outside the shared progress variable')
assert.ok(dictionaries && dictionaries.zh && dictionaries.en, 'dictionaries are registered')

const rowReg = registrations.find((item) => item.definition.name === 'conversation.input.model')
const oldOptionsReg = registrations.find((item) => item.definition.name === 'conversation.input.model.options')
const settingsReg = registrations.find((item) => item.definition.name === 'settings.section')
assert.ok(rowReg && settingsReg, 'power model seat and settings are registered')
assert.equal(registrations.filter((item) => item.definition.name === 'conversation.input.dock').length, 0, 'the separate persistent dock is no longer registered')
assert.equal(oldOptionsReg, undefined, 'the old in-menu slider registration is removed')
assert.equal(rowReg.definition.id, 'codex-power-model')
assert.equal(rowReg.definition.priority, -1)
assert.equal(settingsReg.definition.id, 'codex-mode')

const input = rowReg.definition.inject('s-off')
assert.equal(input.pwSessionId, 's-off')
assert.equal(typeof input.pwDirectoryFor, 'function')
const off = createHarness(rowReg.component, input)
let tree = await settle(off)
let chip = byClass(tree, 'dsh-pw-chip')[0]
assert.ok(chip, 'collapsed composer chip is rendered without the native model seat')
assert.ok(text(chip).includes('GPT-6.3 Astra'))
assert.ok(text(chip).includes('Extra High'))
assert.equal(byClass(tree, 'dsh-pw-card').length, 0, 'card is closed initially')
assert.ok(directoryLoads >= 1, 'directory.load was called')
assert.ok(intervals.size > 0, 'session store subscribed and polling')

// Give the trigger a deterministic rect so the opening origin is checked against real geometry.
chip.props.ref.current = { getBoundingClientRect() { return { left: 530, top: 720, width: 240, height: 30, right: 770, bottom: 750 } } }
chip.props.onClick()
tree = await settle(off)
assert.equal(portalCalls > 0, true, 'the card renders through ReactDOM.createPortal')
let card = byClass(tree, 'dsh-pw-card')[0]
assert.equal(card.props.style['--pw-origin-x'], '256px', 'opening origin is measured from the trigger centre, not a fixed card corner')
assert.equal(card.props.style['--pw-origin-y'], '230px', 'vertical transform origin follows the trigger above the card')
assert.equal(byClass(tree, 'dsh-pw-view--power')[0].props['data-nav'], undefined, 'first open relies on the contextual card spring instead of a navigation animation')
assert.equal(byClass(tree, 'dsh-pw-mode').length, 0, 'a non-persistent picker has no persistent status footer')
assert.ok(card, 'clicking the chip opens the power card')
assert.equal(card.props['data-dsh-power-picker'], 'power')
assert.equal(card.props['data-persistent'], 'false')
assert.equal(card.props['data-tier'], 'standard')
assert.equal(card.props['data-idle-tier'], 'standard')
assert.equal(card.props['data-field'], 'false', 'Extra High has no animated star field')
assert.equal(activeTitle(tree), 'Extra High')
let modelBtn = byClass(tree, 'dsh-pw-modelbtn')[0]
assert.ok(modelBtn && text(modelBtn).includes('GPT-6.3 Astra'), 'model name is the subtitle button')
assert.equal(modelBtn.props['aria-hidden'], undefined)
assert.equal(modelBtn.props.tabIndex, undefined)
const treeTitleOptions = byClass(tree, 'dsh-pw-title-option')
assert.deepEqual(treeTitleOptions.map((node) => text(node)), ['Low', 'Medium', 'High', 'Extra High', 'Max'], 'all strength labels remain mounted as a directional title dial')
assert.equal(treeTitleOptions.filter((node) => node.props.className.includes('is-active')).length, 1)
assert.equal(text(treeTitleOptions.find((node) => node.props.className.includes('is-active'))), 'Extra High')
assert.equal(byClass(tree, 'dsh-pw-title-idle')[0].props['aria-hidden'], undefined)
assert.equal(byClass(tree, 'dsh-pw-title')[0].props['aria-label'], 'Extra High', 'assistive technology sees only the active title')
assert.equal(byClass(tree, 'dsh-pw-title-persistent')[0].props['aria-hidden'], 'true')
assert.equal(text(byClass(tree, 'dsh-pw-title-persistent')[0]), 'Persistent')
assert.equal(byClass(tree, 'dsh-pw-sub-warning')[0].props['aria-hidden'], 'true', 'the warning is present for its crossfade but hidden from assistive technology')
let row = byClass(tree, 'dsh-pw-row')[0]
let rowChildren = row.props.children
assert.ok(Array.isArray(rowChildren) && rowChildren.length === 2)
assert.ok(rowChildren[0].props.className.includes('dsh-pw-track'), 'track is first')
let inf = rowChildren[1]
assert.ok(inf.props.className.includes('dsh-pw-inf'), 'infinity button sits to the right of the track')
assert.equal(inf.props['data-tip'], 'Persistent')
assert.equal(inf.props['aria-pressed'], 'false')
assert.equal(inf.props['data-active'], 'false')
assert.equal(byClass(tree, 'dsh-pw-dot').length, 5, 'five effort dots in the reference layout')
assert.equal(byClass(tree, 'dsh-pw-star').length, 0, 'Extra High must not allocate sixty paused/blurred star animations')
assert.equal(byClass(tree, 'dsh-pw-field').length, 1, 'the empty positioned field is harmless until stars turn on')
let track = byClass(tree, 'dsh-pw-track')[0]
assert.equal(track.props.role, 'slider')
assert.equal(track.props['aria-valuenow'], 3)
assert.equal(track.props['aria-valuetext'], 'Extra High')
assert.equal(track.props['aria-disabled'], 'false')
assert.equal(byClass(tree, 'dsh-pw-fill')[0].props.style.width, '100%', 'fill always keeps the complete rounded pill geometry')
assert.equal(byClass(tree, 'dsh-pw-fill')[0].props.style.opacity, 1, 'ordinary positions keep the filled track opaque')
assert.equal(track.props.style['--pw-progress'], '0.75', 'the track owns the one normalized position target')
assert.equal(byClass(tree, 'dsh-pw-fill')[0].props.style.clipPath, undefined, 'the fill has no independent animated clip target')
assert.equal(byClass(tree, 'dsh-pw-knob')[0].props.style, undefined, 'the knob has no independent animated left target; CSS derives both edges from progress')
assert.deepEqual(byClass(tree, 'dsh-pw-dot').map(d => d.props.style.left), ['calc(0% + 26px)', 'calc(25% + 13px)', 'calc(50% + 0px)', 'calc(75% - 13px)', 'calc(100% - 26px)'])
maybePreview('extra-high', tree)

const prevented = { count: 0 }
track.props.onKeyDown({ key: 'ArrowLeft', preventDefault() { prevented.count += 1 }, stopPropagation() {}, nativeEvent: {} })
await flush(35)
tree = await settle(off)
assert.equal(prevented.count, 1)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'astra', reasoningEffort: 'high' })
assert.equal(activeTitle(tree), 'High')

track = byClass(tree, 'dsh-pw-track')[0]
track.props.onKeyDown(fakeKey('End'))
await flush(35)
tree = await settle(off)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'astra', reasoningEffort: 'max' })
assert.equal(activeTitle(tree), 'Max')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-tier'], 'max')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-field'], 'true')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-idle-tier'], 'max')
assert.equal(byClass(tree, 'dsh-pw-star').length, 60, 'Max shows the star field')
assert.equal(byClass(tree, 'dsh-pw-dot').length, 0)
let reset = byClass(tree, 'dsh-pw-reset')[0]
assert.equal(reset.props.disabled, false)
reset.props.onClick()
await flush(35)
tree = await settle(off)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'astra', reasoningEffort: 'xhigh' })
assert.equal(activeTitle(tree), 'Extra High')
assert.equal(byClass(tree, 'dsh-pw-reset')[0].props.disabled, false, 'reset stays an actionable button at the default')
const selectCountAtDefault = directorySelectCalls.length
byClass(tree, 'dsh-pw-reset')[0].props.onClick()
await flush()
tree = await settle(off)
assert.equal(directorySelectCalls.length, selectCountAtDefault, 'clicking reset at the default is a clean no-op, not a dead disabled control')

inf = byClass(tree, 'dsh-pw-inf')[0]
assert.equal(inf.props.disabled, false)
inf.props.onClick()
await flush(50)
tree = await settle(off)
const toggles = fetchCalls.filter((call) => call.method === 'POST' && call.path === '/persistent-mode/api/toggle')
assert.deepEqual(toggles.at(-1).body, { sessionId: 's-off', enabled: true })
assert.equal(toggles.at(-1).headers['x-persistent-mode'], 'toggle')
card = byClass(tree, 'dsh-pw-card')[0]
assert.equal(card.props['data-persistent'], 'true')
assert.equal(card.props['data-tier'], 'persistent')
assert.equal(card.props['data-idle-tier'], 'standard', 'the outgoing title keeps its original effort tier while active')
assert.equal(card.props['data-field'], 'true')
assert.equal(activeTitle(tree), 'Persistent')
assert.ok(text(card).includes('Consumes usage limits faster'))
assert.ok(byClass(tree, 'dsh-pw-sub')[0].props.className.split(/\s+/).includes('is-warning'), 'opening Persistent activates the warning layer')
assert.equal(byClass(tree, 'dsh-pw-sub-warning')[0].props['data-persistent-notice'], 'true', 'opening Persistent shows the temporary notice')
assert.equal(byClass(tree, 'dsh-pw-sub-warning')[0].props['aria-hidden'], undefined)
assert.equal(byClass(tree, 'dsh-pw-title-idle')[0].props['aria-hidden'], 'true')
assert.equal(byClass(tree, 'dsh-pw-title-persistent')[0].props['aria-hidden'], undefined)
assert.equal(text(byClass(tree, 'dsh-pw-title-option').find((node) => node.props.className.includes('is-active'))), 'Extra High', 'the outgoing title stays rendered to crossfade')
assert.equal(byClass(tree, 'dsh-pw-modelbtn').length, 1, 'the model layer remains mounted for its crossfade')
assert.equal(byClass(tree, 'dsh-pw-modelbtn')[0].props['aria-hidden'], 'true', 'model switching is unavailable while the notice is shown')
assert.equal(byClass(tree, 'dsh-pw-modelbtn')[0].props.tabIndex, -1)
assert.equal(byClass(tree, 'dsh-pw-star').length, 60, 'Persistent shows the moving star field')
assert.equal(byClass(tree, 'dsh-pw-dot').length, 0)
inf = byClass(tree, 'dsh-pw-inf')[0]
assert.equal(inf.props['aria-pressed'], 'true')
assert.equal(inf.props['data-active'], 'true')
assert.equal(inf.props['data-tip'], 'Persistent')
track = byClass(tree, 'dsh-pw-track')[0]
assert.equal(track.props['aria-disabled'], 'false', 'the effort track remains available in Persistent mode')
assert.equal(track.props.tabIndex, 0, 'Persistent mode keeps the track in keyboard focus order')
assert.equal(byClass(tree, 'dsh-pw-row')[0].props['data-persistent'], 'true')
let chipOpen = byClass(tree, 'dsh-pw-chip')[0]
assert.equal(chipOpen.props['aria-expanded'], 'true')
assert.ok(text(chipOpen).includes('Persistent'))
assert.ok(byClass(tree, 'dsh-pw-chip-effort')[0].props.className.includes('is-persistent'))
maybePreview('persistent', tree)
await flush(2170)
tree = await settle(off)
assert.equal(byClass(tree, 'dsh-pw-sub-warning')[0].props['data-persistent-notice'], undefined, 'the notice ends after about two seconds')
assert.equal(byClass(tree, 'dsh-pw-sub-warning')[0].props['aria-hidden'], 'true', 'the faded warning is hidden from assistive technology')
assert.equal(byClass(tree, 'dsh-pw-sub')[0].props.className.split(/\s+/).includes('is-warning'), false)
assert.equal(activeTitle(tree), 'Persistent', 'the card is still Persistent after the notice ends')
assert.equal(byClass(tree, 'dsh-pw-star').length, 60)
assert.equal(byClass(tree, 'dsh-pw-track')[0].props['aria-disabled'], 'false', 'the effort slider stays usable after the notice ends')
assert.equal(byClass(tree, 'dsh-pw-reset')[0].props.disabled, false, 'reset is actionable in Persistent mode')
let persistentModelBtn = byClass(tree, 'dsh-pw-modelbtn')[0]
assert.ok(persistentModelBtn, 'the model chevron becomes available after the temporary notice')
assert.equal(persistentModelBtn.props['aria-hidden'], undefined)
assert.equal(persistentModelBtn.props.tabIndex, undefined)
assert.equal(persistentModelBtn.props.disabled, false)
assert.ok(text(persistentModelBtn).includes('GPT-6.3 Astra'))
maybePreview('persistent-settled', tree)
persistentModelBtn.props.onClick()
tree = await settle(off)
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-dsh-power-picker'], 'models', 'a Persistent card can open the model list')
assert.equal(byClass(tree, 'dsh-pw-view--models')[0].props['data-nav'], 'true', 'opening the model list runs only its forward content transition')
let persistentRows = byClass(tree, 'dsh-pw-mrow')
assert.equal(persistentRows.length, 3, 'the list exposes all models and marks compatibility in Persistent mode')
let persistentTwin = persistentRows.find((item) => text(item).includes('Twin'))
let persistentPlain = persistentRows.find((item) => text(item).includes('Plain'))
assert.ok(persistentTwin && persistentPlain)
assert.equal(persistentTwin.props.disabled, false, 'a model supporting the fixed effort is selectable')
assert.equal(persistentPlain.props.disabled, true, 'a model without the fixed effort is not selectable')
assert.ok(String(persistentPlain.props.title || '').length > 0, 'the incompatible model explains why it is disabled')
maybePreview('persistent-models', tree)
persistentTwin.props.onClick()
await flush(40)
tree = await settle(off)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'twin', reasoningEffort: 'xhigh' }, 'switching in Persistent mode preserves the fixed effort instead of using the model default')
assert.equal(directoryState.current.model, 'twin')
assert.equal(directoryState.current.reasoningEffort, 'xhigh')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-dsh-power-picker'], 'power')
assert.equal(byClass(tree, 'dsh-pw-view--power')[0].props['data-nav'], 'true', 'returning from the model list plays the reverse content transition')
assert.equal(activeTitle(tree), 'Persistent')
assert.equal(byClass(tree, 'dsh-pw-track')[0].props['aria-disabled'], 'false')
assert.equal(byClass(tree, 'dsh-pw-star').length, 60)
assert.ok(text(byClass(tree, 'dsh-pw-modelbtn')[0]).includes('Twin'))
assert.ok(text(byClass(tree, 'dsh-pw-chip')[0]).includes('Twin'))
assert.ok(text(byClass(tree, 'dsh-pw-chip')[0]).includes('Persistent'))

// The previously decorative controls are real actions. First prove a pointer drag in Persistent mode exits the lock and selects a lower effort on the current model.
let actionTrack = byClass(tree, 'dsh-pw-track')[0]
const trackDom = { getBoundingClientRect() { return { left: 0, width: 430 } }, focus() {}, setPointerCapture() {}, releasePointerCapture() {} }
actionTrack.props.ref.current = trackDom
const togglesBeforeDrag = fetchCalls.filter((call) => call.method === 'POST' && call.path === '/persistent-mode/api/toggle').length
actionTrack.props.onPointerDown({ button: 0, pointerId: 7, clientX: 132.5, currentTarget: trackDom, preventDefault() {} })
tree = off.render()
actionTrack = byClass(tree, 'dsh-pw-track')[0]
assert.ok(actionTrack.props.onPointerMove, 'track exposes pointer move for dragging')
actionTrack.props.onPointerMove({ pointerId: 7, clientX: 120, currentTarget: trackDom })
tree = await settle(off)
assert.equal(text(byClass(tree, 'dsh-pw-dragtip')[0]), 'Medium', 'dragging previews the lower effort title')
actionTrack = byClass(tree, 'dsh-pw-track')[0]
actionTrack.props.onPointerUp({ pointerId: 7, currentTarget: trackDom })
await flush(90)
tree = await settle(off)
assert.equal(fetchCalls.filter((call) => call.method === 'POST' && call.path === '/persistent-mode/api/toggle').length, togglesBeforeDrag + 1, 'changing effort in Persistent mode turns Persistent off first')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-persistent'], 'false')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-field'], 'false', 'leaving Persistent removes the star field at lower efforts')
assert.equal(byClass(tree, 'dsh-pw-star').length, 0, 'no dormant star animations remain after leaving Persistent')
assert.equal(activeTitle(tree), 'Medium')
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'twin', reasoningEffort: 'medium' }, 'pointer drag commits the lower reasoning effort instead of being ignored')
assert.ok(text(byClass(tree, 'dsh-pw-chip')[0]).includes('Medium'))

// Reset now works at default too, and returns from a non-default effort to this model's default.
let resetAfterDrag = byClass(tree, 'dsh-pw-reset')[0]
assert.equal(resetAfterDrag.props.disabled, false)
resetAfterDrag.props.onClick()
await flush(45)
tree = await settle(off)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'twin', reasoningEffort: 'high' }, 'reset selects the model default after a drag')
assert.equal(activeTitle(tree), 'High')
assert.equal(byClass(tree, 'dsh-pw-reset')[0].props.disabled, false, 'reset stays enabled at the default so it is never a dead control')

// Lightning is a real button: it jumps to the highest offered effort on the current model.
let boltButton = byClass(tree, 'dsh-pw-bolt')[0]
assert.equal(boltButton.type, 'button', 'lightning is a semantic button, not a decorative span')
assert.equal(boltButton.props.disabled, false)
assert.ok(String(boltButton.props['aria-label'] || '').length > 0, 'lightning has an accessible action label')
boltButton.props.onClick()
await flush(45)
tree = await settle(off)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'twin', reasoningEffort: 'max' }, 'lightning switches to the highest reasoning effort')
assert.equal(activeTitle(tree), 'Max')
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-tier'], 'max')

byClass(tree, 'dsh-pw-chip')[0].props.onClick()
tree = off.render()
assert.equal(byClass(tree, 'dsh-pw-card')[0].props['data-exit'], 'true', 'close plays the pop-out state')
await flush(240)
tree = await settle(off)
assert.equal(byClass(tree, 'dsh-pw-card').length, 0, 'card unmounts after the close animation')
chip = byClass(tree, 'dsh-pw-chip')[0]
assert.ok(text(chip).includes('Max'), 'collapsed chip reflects the real effort chosen through the working controls')
assert.equal(chip.props['aria-expanded'], 'false')
off.dispose()

directoryState = { ...directoryState, current: { provider: 'openai', model: 'astra', reasoningEffort: 'xhigh' } }
const modelsInput = rowReg.definition.inject('s-models')
const models = createHarness(rowReg.component, modelsInput)
let mt = await settle(models)
byClass(mt, 'dsh-pw-chip')[0].props.onClick()
mt = await settle(models)
byClass(mt, 'dsh-pw-modelbtn')[0].props.onClick()
mt = await settle(models)
assert.equal(byClass(mt, 'dsh-pw-card')[0].props['data-dsh-power-picker'], 'models')
assert.equal(byClass(mt, 'dsh-pw-view--models')[0].props['data-nav'], 'true')
let rows = byClass(mt, 'dsh-pw-mrow')
assert.equal(rows.length, 3, 'model list renders every available model')
assert.equal(rows.filter((item) => item.props['data-selected'] === 'true').length, 1)
assert.ok(text(rows.find((item) => item.props['data-selected'] === 'true')).includes('Astra'))
assert.ok(text(byClass(mt, 'dsh-pw-models-title')[0]).length > 0)
byClass(mt, 'dsh-pw-micon')[0].props.onClick()
mt = await settle(models)
assert.equal(byClass(mt, 'dsh-pw-card')[0].props['data-dsh-power-picker'], 'power', 'back button returns to power card')
assert.equal(byClass(mt, 'dsh-pw-view--power')[0].props['data-nav'], 'true', 'back navigation animates the restored power view')
byClass(mt, 'dsh-pw-modelbtn')[0].props.onClick()
mt = await settle(models)
let plainRow = byClass(mt, 'dsh-pw-mrow').find((item) => text(item).includes('Plain'))
assert.ok(plainRow)
assert.equal(plainRow.props.disabled, false, 'without Persistent mode the lower-effort model remains available')
plainRow.props.onClick()
await flush(40)
mt = await settle(models)
assert.deepEqual(directorySelectCalls.at(-1), { provider: 'openai', model: 'plain', reasoningEffort: 'low' }, "ordinary model switching still uses that model's default effort")
assert.equal(byClass(mt, 'dsh-pw-card')[0].props['data-dsh-power-picker'], 'power')
models.dispose()

// Endpoint regression: the 52px knob must fit inside the rounded 48px track, and the
// dots, fill tip and pointer-to-index mapping must agree with the same 26px inset.
const edge = createHarness(rowReg.component, input)
let et = await settle(edge)
let edgeChip = byClass(et, 'dsh-pw-chip')[0]
edgeChip.props.ref.current = { getBoundingClientRect() { return { left: 530, top: 720, width: 240, height: 30, right: 770, bottom: 750 } } }
edgeChip.props.onClick()
et = await settle(edge)
assert.equal(activeTitle(et), 'Low', 'the two-choice fixture starts at its leftmost effort')
assert.equal(byClass(et, 'dsh-pw-fill')[0].props.style.width, '100%', 'left endpoint also keeps the full rounded pill geometry')
assert.equal(byClass(et, 'dsh-pw-fill')[0].props.style.clipPath, undefined, 'left fill geometry also comes only from shared progress')
assert.equal(byClass(et, 'dsh-pw-fill')[0].props.style.opacity, 0, 'first stop hides the 26px left cap completely; no residual crescent or bar')
assert.equal(byClass(et, 'dsh-pw-knob')[0].props.style, undefined, 'leftmost knob position comes only from shared progress')
assert.equal(byClass(et, 'dsh-pw-track')[0].props.style['--pw-progress'], '0', 'left endpoint starts at normalized progress zero')
assert.deepEqual(byClass(et, 'dsh-pw-dot').map(d => d.props.style.left), ['calc(0% + 26px)', 'calc(100% - 26px)'], 'endpoint dots share the inset knob centres')
let etTrack = byClass(et, 'dsh-pw-track')[0]
etTrack.props.ref.current = { getBoundingClientRect() { return { left: 426, top: 217, width: 381, height: 48, right: 807, bottom: 265 } } }
etTrack.props.onPointerDown({ button: 0, pointerId: 71, clientX: 426, preventDefault() {}, currentTarget: { focus() {}, setPointerCapture() {} } })
await flush()
et = await settle(edge)
etTrack = byClass(et, 'dsh-pw-track')[0]
assert.equal(byClass(et, 'dsh-pw-track')[0].props.style['--pw-progress'], '0', 'pressing the extreme left track paints no out-of-range preview')
etTrack.props.onPointerMove({ pointerId: 71, clientX: 807, currentTarget: {} })
await flush()
et = await settle(edge)
assert.equal(activeTitle(et), 'High', 'dragging to the far right reaches the final option')
assert.equal(byClass(et, 'dsh-pw-track')[0].props.style['--pw-progress'], '1', 'dragging retargets the one progress value to its mirrored maximum')
assert.equal(byClass(et, 'dsh-pw-fill')[0].props.style.width, '100%', 'right endpoint also keeps the full rounded pill geometry')
assert.equal(byClass(et, 'dsh-pw-fill')[0].props.style.clipPath, undefined, 'the right reveal is likewise derived, not independently assigned')
assert.equal(byClass(et, 'dsh-pw-knob')[0].props.style, undefined, 'the right knob position is likewise derived from shared progress')
etTrack = byClass(et, 'dsh-pw-track')[0]
etTrack.props.onPointerCancel({ pointerId: 71, currentTarget: { releasePointerCapture() {} } })
await flush()
et = await settle(edge)
assert.equal(activeTitle(et), 'Low', 'cancelling the endpoint probe restores the original effort')
edge.dispose()

const settingsProps = settingsReg.definition.inject()
const settingsView = createHarness(settingsReg.component, settingsProps)
let stree = await settle(settingsView)
assert.ok(byClass(stree, 'dsh-cm-settings').length > 0, 'the settings section still renders')
assert.equal(byClass(stree, 'dsh-cm-row').length, 1, 'retired slider/sound controls are not shown for the official-style picker')
assert.ok(text(stree).includes('卡片动效'))
assert.equal(text(stree).includes('启用滑杆'), false)
assert.equal(text(stree).includes('滑杆音效'), false)
settingsView.dispose()

// The previous input-dock strip is gone: the trigger and its picker own all
// persistent UI. State, hints and controls live in one footer inside the picker.
assert.ok(!source.includes('PersistentDock') && !source.includes('data-persistent-mode-dock') && !source.includes('dsh-pm-dock'), 'generated client contains no legacy dock surface')
assert.ok(!styleNode.textContent.includes('.dsh-pm-dock{') && !styleNode.textContent.includes('.dsh-pm-actions{'), 'legacy dock styles are not shipped')
for (const marker of [
  '.dsh-pw-mode{--pw-mode-color:var(--pw-subtitle);--pw-mode-halo:transparent;display:flex;',
  '.dsh-pw-mode[data-phase="active"]{--pw-mode-color:#1b7b52;--pw-mode-halo:rgba(27,123,82,.13)}',
  'body[data-ds-dark-theme] .dsh-pw-mode[data-phase="active"]{--pw-mode-color:#72d6a3;',
  '.dsh-pw-mode-btn.is-primary{',
  '.dsh-pw-mode-btn:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}',
  '.dsh-pw-mode-btn:disabled{opacity:.45;cursor:default}',
  '.dsh-pw-mode-error{overflow-wrap:anywhere;padding-left:15px;font-size:12px;line-height:17px;color:#c43b4b}',
  '@media (max-width:416px){.dsh-pw-mode{flex-wrap:wrap;',
  '.dsh-pw-mode-copy{flex:1 1 100%}',
  '.dsh-pw-mode-btn{transition:background-color .18s ease,color .18s ease,border-color .18s ease,transform .2s var(--pw-out)}',
]) assert.ok(styleNode.textContent.includes(marker), 'integrated footer style: ' + marker)

const modeCases = [
  { phase: 'active', label: '进行中', actions: ['暂停', '退出'], primary: 'pause', hint: null },
  { phase: 'paused', label: '已暂停', actions: ['继续', '退出'], primary: 'resume', hint: null },
  { phase: 'awaiting', label: '等待目标', actions: ['退出'], primary: null, hint: '发送下一条消息，作为持续目标' },
  { phase: 'resting', label: '等待唤醒', actions: ['立即唤醒', '退出'], primary: 'wake', hint: '等待原因：waiting for a fresh task' },
  { phase: 'blocked', label: '已阻断', actions: ['继续', '退出'], primary: 'resume', hint: '目标已阻断' },
  { phase: 'stalled', label: '需要恢复', actions: ['继续', '退出'], primary: 'resume', hint: '自动续跑未就绪' },
]
for (const modeCase of modeCases) {
  const phase = modeCase.phase
  const sid = 's-mode-' + phase
  const fixture = makeState(phase)
  if (phase === 'awaiting') { fixture.deadlineAt = null; fixture.remainingMs = null }
  if (phase === 'resting') fixture.rest = { waitForUser: true, reason: 'waiting for a fresh task' }
  states.set(sid, fixture)
  const view = createHarness(rowReg.component, rowReg.definition.inject(sid))
  let mt = await settle(view)
  assert.equal(byClass(mt, 'dsh-pw-mode').length, 0, phase + ': picker is closed, so the footer is not mounted')
  assert.equal(byClass(mt, 'dsh-pm-dock').length, 0, phase + ': no standalone dock exists')
  byClass(mt, 'dsh-pw-chip')[0].props.onClick()
  mt = await settle(view)
  assert.equal(byClass(mt, 'dsh-pw-mode').length, 1, phase + ': opening the picker reveals exactly one status footer')
  assert.equal(byClass(mt, 'dsh-pw-card')[0].props['data-persistent'], 'true')
  const footer = byClass(mt, 'dsh-pw-mode')[0]
  assert.equal(footer.props['data-dsh-persistent-status'], 'true')
  assert.equal(footer.props['data-phase'], phase)
  assert.equal(footer.props.role, 'group')
  assert.ok(String(footer.props['aria-label']).includes('持续模式'), phase + ': footer is labelled for assistive tech')
  assert.equal(byClass(footer, 'dsh-pw-mode-phase').length, 1)
  assert.ok(text(byClass(footer, 'dsh-pw-mode-phase')[0]).includes(modeCase.label), phase + ': shows its phase label')
  assert.ok(!text(footer).includes(fixture.objective), phase + ': native Goal still owns the visible objective')
  assert.ok(!String(footer.props.title || '').includes(fixture.objective), phase + ': deliberate hover guidance never repeats the objective')
  if (phase === 'awaiting') assert.equal(footer.props.title, undefined, 'awaiting: no empty deadline tooltip is exposed')
  else assert.ok(String(footer.props.title || '').includes('截止：'), phase + ': the details tooltip retains the deadline')
  assert.equal(byClass(footer, 'dsh-pw-mode-dot').length, 1)
  assert.equal(byClass(footer, 'dsh-pw-mode-dot')[0].props['aria-hidden'], 'true', phase + ': status colour is decorative, text carries the meaning')
  assert.equal(byClass(footer, 'dsh-pw-mode-error').length, 0, phase + ': healthy state never renders an alert')
  const buttons = byClass(footer, 'dsh-pw-mode-btn')
  assert.deepEqual(buttons.map((node) => text(node)), modeCase.actions, phase + ': actions match the state')
  assert.ok(buttons.every((node) => node.type === 'button' && node.props.type === 'button'), phase + ': actions are native buttons')
  assert.ok(buttons.every((node) => String(node.props['aria-label'] || '').length > 0 && node.props['aria-label'] === node.props.title), phase + ': each short label has a descriptive accessible name and tooltip')
  assert.ok(buttons.every((node) => node.props.disabled === false && node.props['aria-busy'] === undefined), phase + ': ready footer actions are available')
  const primary = buttons.filter((node) => String(node.props.className).split(' ').includes('is-primary'))
  if (modeCase.primary) {
    assert.equal(primary.length, 1, phase + ': only the contextual continuation action is emphasised')
    assert.equal(primary[0], buttons[0])
    assert.equal(primary[0].props.key, 'primary', phase + ': the continuation control keeps one React identity across phase changes')
    assert.ok(primary[0].props.ref && typeof primary[0].props.ref === 'object', phase + ': its focusable DOM node is reachable after the request')
  } else assert.equal(primary.length, 0, phase + ': nothing is emphasised when only Exit is available')
  const hints = byClass(footer, 'dsh-pw-mode-hint')
  if (modeCase.hint) {
    assert.equal(hints.length, 1, phase + ': a single quiet actionable hint is present')
    assert.ok(text(hints[0]).includes(modeCase.hint), phase + ': hint explains what happens next')
    if (phase === 'resting') assert.equal(text(hints[0]), '等待原因：waiting for a fresh task', 'resting hint uses the compact reason label, not the deleted dock copy')
  } else assert.equal(hints.length, 0, phase + ': active and paused do not add another paragraph')
  const metas = byClass(footer, 'dsh-pw-mode-meta')
  if (phase === 'awaiting') assert.equal(metas.length, 0, 'awaiting has no meaningless countdown')
  else {
    assert.equal(metas.length, 1, phase + ': compact metadata sits beside the phase')
    assert.ok(text(metas[0]).includes('剩余'), phase + ': finite deadline stays visible without a separate dock')
    if (phase === 'active' || phase === 'paused') assert.ok(text(metas[0]).includes('第 4 轮'), phase + ': round count stays visible')
  }
  maybePreview('mode-' + phase, mt)
  if (modeCase.primary) {
    const actionCount = fetchCalls.filter((call) => call.method === 'POST' && call.path === '/persistent-mode/api/action').length
    let primaryDom = null
    let focusedDom = null
    if (phase === 'active') {
      // Model Chromium: Enter focuses the native button, disabling it during the
      // request drops focus to body, and the phase swaps Pause for Resume.
      primaryDom = { disabled: false, focus() { focusedDom = this; documentStub.activeElement = this } }
      primary[0].props.ref.current = primaryDom
      documentStub.activeElement = primaryDom
      primary[0].props.onClick({ currentTarget: primaryDom, detail: 0 })
    } else primary[0].props.onClick()
    const busyTree = view.render()
    const busyButtons = byClass(busyTree, 'dsh-pw-mode-btn')
    assert.equal(busyButtons.length, buttons.length, phase + ': footer stays visible while the action is in flight')
    assert.ok(busyButtons.every((node) => node.props.disabled === true), phase + ': the pending action locks all footer buttons')
    if (primaryDom) documentStub.activeElement = null
    await flush(40)
    mt = await settle(view)
    const actionCalls = fetchCalls.filter((call) => call.method === 'POST' && call.path === '/persistent-mode/api/action')
    assert.equal(actionCalls.length, actionCount + 1, phase + ': click sends exactly one action')
    assert.equal(actionCalls.at(-1).headers['x-persistent-mode'], 'action')
    assert.deepEqual(actionCalls.at(-1).body, { sessionId: sid, action: modeCase.primary }, phase + ': the primary action maps to its host operation')
    const after = byClass(mt, 'dsh-pw-mode')[0]
    assert.ok(after, phase + ': footer remains after the state transition')
    assert.ok(text(byClass(after, 'dsh-pw-mode-phase')[0]).includes(phase === 'active' ? '已暂停' : '进行中'), phase + ': footer reflects the new host state')
    assert.ok(byClass(after, 'dsh-pw-mode-btn').every((node) => node.props.disabled === false), phase + ': controls re-enable when the request settles')
    if (primaryDom) {
      const nextPrimary = byClass(after, 'dsh-pw-mode-btn').find((node) => String(node.props.className).split(' ').includes('is-primary'))
      assert.equal(nextPrimary.props.key, 'primary', 'the focused control is reconciled, not unmounted and remounted')
      assert.strictEqual(nextPrimary.props.ref, primary[0].props.ref, 'the new phase keeps the same focus handle')
      assert.equal(focusedDom, primaryDom, 'after Pause becomes Resume, focus returns to the live continuation button')
      assert.equal(documentStub.activeElement, primaryDom, 'focus is back inside the dialog, not on document.body')
    }
  }
  if (phase === 'active') documentStub.activeElement = null
  view.dispose()
}

states.set('s-mode-stop', makeState('active'))
const stopView = createHarness(rowReg.component, rowReg.definition.inject('s-mode-stop'))
let stopTree = await settle(stopView)
byClass(stopTree, 'dsh-pw-chip')[0].props.onClick()
stopTree = await settle(stopView)
const stopButton = byClass(stopTree, 'dsh-pw-mode-btn').find((node) => text(node) === '退出')
assert.ok(stopButton, 'Exit is available in the active footer')
const infButton = byClass(stopTree, 'dsh-pw-inf')[0]
assert.ok(infButton && infButton.props.ref, 'the Persistent switch is reachable as the keyboard fallback')
const stopDom = { disabled: false, focus() { stopFocused = this; documentStub.activeElement = this } }
const infDom = { disabled: false, focus() { stopFocused = this; documentStub.activeElement = this } }
let stopFocused = null
stopButton.props.ref.current = stopDom
infButton.props.ref.current = infDom
documentStub.activeElement = stopDom
stopButton.props.onClick({ currentTarget: stopDom, detail: 0 })
assert.ok(byClass(stopView.render(), 'dsh-pw-mode-btn').every((node) => node.props.disabled === true), 'Exit also locks during its request')
documentStub.activeElement = null
await flush(40)
stopTree = await settle(stopView)
assert.deepEqual(fetchCalls.filter((call) => call.path === '/persistent-mode/api/action').at(-1).body, { sessionId: 's-mode-stop', action: 'stop' }, 'Exit calls the stop action for this session')
assert.equal(byClass(stopTree, 'dsh-pw-mode').length, 0, 'leaving persistent mode removes the footer')
assert.equal(byClass(stopTree, 'dsh-pw-card').length, 1, 'the ordinary picker remains open after leaving persistent mode')
assert.equal(byClass(stopTree, 'dsh-pw-card')[0].props['data-persistent'], 'false')
assert.equal(byClass(stopTree, 'dsh-pm-dock').length, 0, 'Exit never resurrects the old dock')
assert.equal(stopFocused, infDom, 'Exit removes its own button, so keyboard focus moves to the Persistent switch')
assert.equal(documentStub.activeElement, infDom, 'focus stays inside the still-open picker after Exit')
documentStub.activeElement = null
stopView.dispose()

states.set('s-mode-error', makeState('active'))
const errorView = createHarness(rowReg.component, rowReg.definition.inject('s-mode-error'))
let errorTree = await settle(errorView)
byClass(errorTree, 'dsh-pw-chip')[0].props.onClick()
errorTree = await settle(errorView)
const failingPrimary = byClass(errorTree, 'dsh-pw-mode-btn')[0]
let failureFocus = null
const failingDom = { disabled: false, focus() { failureFocus = this; documentStub.activeElement = this } }
failingPrimary.props.ref.current = failingDom
documentStub.activeElement = failingDom
failingPrimary.props.onClick({ currentTarget: failingDom, detail: 0 })
assert.ok(byClass(errorView.render(), 'dsh-pw-mode-btn').every((node) => node.props.disabled === true), 'the failing request also locks during flight')
documentStub.activeElement = null
await flush(40)
errorTree = await settle(errorView)
const failedFooter = byClass(errorTree, 'dsh-pw-mode')[0]
assert.ok(failedFooter, 'an action failure leaves the state footer mounted')
const alerts = byClass(failedFooter, 'dsh-pw-mode-error')
assert.equal(alerts.length, 1, 'an action failure surfaces as an alert')
assert.equal(alerts[0].props.role, 'alert')
assert.ok(text(alerts[0]).includes('操作失败：Action rejected'), 'the host error is kept verbatim inside the localized prefix')
assert.ok(text(byClass(failedFooter, 'dsh-pw-mode-phase')[0]).includes('进行中'), 'failed pause does not pretend to pause the goal')
assert.equal(alerts[0].props.title, text(alerts[0]), 'the complete rejection is also exposed as the alert tooltip')
assert.equal(failureFocus, failingDom, 'a failed action returns focus to the retry control')
assert.equal(documentStub.activeElement, failingDom, 'a failed action does not strand keyboard focus on body')
assert.ok(byClass(failedFooter, 'dsh-pw-mode-btn').every((node) => node.props.disabled === false), 'a failed action restores its controls for retry')
maybePreview('mode-error', errorTree)
const pollsBeforeRecovery = intervals.size
const statusPoll = Array.from(intervals.values()).find((timer) => timer.ms === 2500)
assert.ok(statusPoll, 'the session status poll is active while the picker stays open')
const statusGetsBefore = fetchCalls.filter((call) => call.method === 'GET' && call.path === '/persistent-mode/api/status').length
statusPoll.fn()
await flush(60)
errorTree = await settle(errorView)
assert.equal(intervals.size, pollsBeforeRecovery, 'a recovered status poll does not replace the session timer')
assert.equal(fetchCalls.filter((call) => call.method === 'GET' && call.path === '/persistent-mode/api/status').length, statusGetsBefore + 1, 'the real poll callback fetched fresh status')
assert.equal(byClass(errorTree, 'dsh-pw-mode-error').length, 0, 'a successful status poll clears the stale action alert')
assert.ok(text(byClass(errorTree, 'dsh-pw-mode-phase')[0]).includes('进行中'), 'the healthy refreshed state remains visible after the alert clears')
documentStub.activeElement = null
errorView.dispose()

for (const cleanup of cleanups) cleanup()
assert.equal(intervals.size, 0, 'all store intervals were released')
console.log('CLIENT SMOKE OK: PowerModelCard states, notice, model switching, working reset/lightning/pointer-drag release from Persistent, stars, model list, portal, and cleanup')
