import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = path.join(root, 'src')
let src = fs.readFileSync(tmp + '/client.v0.2.0.backup.js', 'utf8').replace(/\r\n/g, '\n')
const css = fs.readFileSync(tmp + '/pw.css', 'utf8') + '\n' + fs.readFileSync(tmp + '/pw_motion.css', 'utf8')
const comp = fs.readFileSync(tmp + '/pw_component.js', 'utf8')
function once(a, b) { if (!src.includes(a)) throw new Error('missing anchor: ' + a.slice(0, 80)); src = src.replace(a, b) }
once("    const React = require('react')\n    const h = React.createElement", "    const React = require('react')\n    const ReactDOM = require('react-dom')\n    const h = React.createElement")
once('    const ALL_CSS = CSS + CSS_EXTRA\n', '    const POWER_CSS = ' + JSON.stringify(css) + '\n    const ALL_CSS = CSS + CSS_EXTRA + POWER_CSS\n')
once('    function noop() {}\n', comp + '\n    function noop() {}\n')
const start = src.indexOf("        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({")
// The retired dock registration was removed from the canonical source. The
// replacement now spans directly to the next slot registration (settings).
const end = src.indexOf("        ctx.slots.inject('settings.section', () => ctx.slots.register({", start)
if (start < 0 || end < 0) throw new Error('slot anchors missing')
const slot = [
  "        ctx.slots.inject('conversation.input.model', () => ctx.slots.register({",
  "          name: 'conversation.input.model',",
  "          id: 'codex-power-model',",
  "          priority: -1,",
  "          inject: (sessionId) => ({",
  "            pwSessionId: sessionId,",
  "            pwTranslate: t,",
  "            pwLocale: ctx.locale,",
  "            pwDirectoryFor: (id) => {",
  "              try { return ctx.modelDirectories.directoryFor(id) } catch (error) { return null }",
  "            },",
  "            pwTeamSetEnabled: (sessionId, enabled) => typeof teamSetEnabled === 'function' ? teamSetEnabled(sessionId, enabled) : undefined,",
  "          }),",
  "        }, PowerModelCard))",
  "",
  ""
].join('\n')
src = src.slice(0, start) + slot + src.slice(end)

// v0.3: remove controls that only affected the retired Faster-Smarter menu panel.
let toggleStart = src.indexOf("            h('div', { className: 'dsh-cm-row' },\n              h('div', { className: 'dsh-cm-row-copy' },\n                h('span', { className: 'dsh-cm-row-title' }, t('settings.appearance.toggle'))")
let motionStart = src.indexOf("            h('div', { className: 'dsh-cm-row' },\n              h('div', { className: 'dsh-cm-row-copy' },\n                h('span', { className: 'dsh-cm-row-title' }, t('settings.motion.label'))", toggleStart)
if (toggleStart < 0 || motionStart < 0) throw new Error('settings stale toggle anchors missing')
src = src.slice(0, toggleStart) + src.slice(motionStart)
let soundStart = src.indexOf("            h('div', { className: 'dsh-cm-row' },\n              h('div', { className: 'dsh-cm-row-copy' },\n                h('span', { className: 'dsh-cm-row-title' }, t('settings.sound.label'), h('span', { className: 'dsh-cm-experimental' }, t('settings.sound.experimental')))")
let soundEnd = src.indexOf("\n          ),", soundStart)
if (soundStart < 0 || soundEnd < 0) throw new Error('settings stale sound anchors missing')
src = src.slice(0, soundStart) + src.slice(soundEnd + 1)
function setDictionaryValue(key, zhValue, enValue) {
  const token = '"' + key + '":"'
  let at = src.indexOf(token)
  if (at < 0) throw new Error('dictionary anchor missing: ' + key)
  let valueStart = at + token.length
  let valueEnd = src.indexOf('"', valueStart)
  let zh = JSON.stringify(zhValue).slice(1, -1)
  src = src.slice(0, valueStart) + zh + src.slice(valueEnd)
  let next = src.indexOf(token, valueStart + zh.length)
  if (next < 0) throw new Error('second dictionary anchor missing: ' + key)
  let nextStart = next + token.length
  let nextEnd = src.indexOf('"', nextStart)
  let en = JSON.stringify(enValue).slice(1, -1)
  src = src.slice(0, nextStart) + en + src.slice(nextEnd)
}
setDictionaryValue('settings.subtitle',
  '官方 Persistent 选择器样式，配合原生 Goal 让长期任务持续向前。',
  'The official Persistent picker, fused with long-running Goal rounds that keep going.')
setDictionaryValue('settings.appearance.title', '推理与持续', 'Reasoning & Persistent')
setDictionaryValue('settings.appearance.desc',
  '选择器从当前会话的模型目录读取真实推理档位。开启 Persistent 后点亮星流并保持当前档位；再次调档会退出 Persistent。模型、路由与计费方式不变。',
  "The picker reads live reasoning efforts from this session's model directory. Persistent lights the track and streams the stars; choosing another effort turns Persistent off. Model, routing and billing do not change.")
setDictionaryValue('settings.appearance.badge', '官方示例样式', 'Official demo styling')
setDictionaryValue('settings.motion.label', '卡片动效', 'Card motion')
setDictionaryValue('settings.motion.auto', '自动', 'Auto')
setDictionaryValue('settings.motion.full', '完整', 'Full')
setDictionaryValue('settings.motion.reduced', '精简', 'Reduced')
setDictionaryValue('settings.motion.hint',
  '星流与转场；自动时始终播放，选「精简」可停止动效。',
  'Star stream and transitions; Auto always animates, while Reduced turns them off.')

fs.writeFileSync(root + '/client.js', src)
console.log('built', src.length, 'chars')
