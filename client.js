/**
 * dsh-persistent-mode - browser half.
 *
 * One model menu is the only persistent surface: its switch turns persistent
 * mode on or off, and its Power picker footer carries the phase, deadline,
 * resting condition and pause, resume, wake and exit actions. They talk to
 * the host's small same-origin API.
 */
window.__ModuleLoader__.load({
  id: 'dsh-persistent-mode',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const NS = 'persistent-mode'
    const STYLE_ID = 'dsh-persistent-mode-style'
    const API = '/persistent-mode/api'
    const POLL_MS = 2500

    const DICTS = {
      zh: {
        'menu.label': '持续模式',
        'menu.aria': '持续模式：{phase}',
        'menu.title': '点击切换持续模式（{phase}）',
        'phase.off': '未开启',
        'phase.awaiting': '等待目标',
        'phase.active': '进行中',
        'phase.resting': '等待唤醒',
        'phase.paused': '已暂停',
        'phase.stalled': '需要恢复',
        'phase.blocked': '已阻断',
        'status.unavailable': '状态服务不可用',
        'status.loading': '读取中…',
        'dock.title': '持续模式',
        'dock.awaiting': '发送下一条消息，作为持续目标',
        'dock.resting': '等待中：{reason}',
        'dock.noObjective': '（无目标）',
        'dock.rounds': '第 {rounds} 轮',
        'dock.remaining': '剩余 {time}',
        'dock.deadline': '截止：{time}',
        'dock.blocked': '目标已阻断，点击「继续」重新启动',
        'dock.stalled': '自动续跑未就绪，点击「继续」恢复',
        'dock.restCondition': '唤醒条件：{condition}',
        'action.pause': '暂停',
        'action.resume': '继续',
        'action.wake': '立即唤醒',
        'action.stop': '退出',
        'action.pauseTitle': '暂停自动续跑（目标保留）',
        'action.resumeTitle': '恢复自动续跑',
        'action.wakeTitle': '立即结束等待并继续目标',
        'action.stopTitle': '退出持续模式并暂停目标',
        'error.action': '操作失败：{message}',
        'rest.waitForUser': '收到你的消息',
        'rest.wakeAt': '{time} 后自动唤醒',
        'rest.file.exists': '{path} 出现',
        'rest.file.changed': '{path} 发生变化',
        'rest.file.contains': '{path} 包含指定文本',
        'rest.file.matches': '{path} 匹配指定模式',
        'condition.or': ' 或 ',
        'condition.unknown': '等待触发条件',
      },
      en: {
        'menu.label': 'Persistent mode',
        'menu.aria': 'Persistent mode: {phase}',
        'menu.title': 'Toggle persistent mode ({phase})',
        'phase.off': 'Off',
        'phase.awaiting': 'Awaiting goal',
        'phase.active': 'Running',
        'phase.resting': 'Resting',
        'phase.paused': 'Paused',
        'phase.stalled': 'Needs resume',
        'phase.blocked': 'Blocked',
        'status.unavailable': 'Status service unavailable',
        'status.loading': 'Loading…',
        'dock.title': 'Persistent mode',
        'dock.awaiting': 'Send the next message to set the persistent goal',
        'dock.resting': 'Resting: {reason}',
        'dock.noObjective': '(no objective)',
        'dock.rounds': 'Round {rounds}',
        'dock.remaining': '{time} left',
        'dock.deadline': 'Deadline: {time}',
        'dock.blocked': 'Goal is blocked. Choose Resume to restart it.',
        'dock.stalled': 'Automatic continuation is not armed. Choose Resume.',
        'dock.restCondition': 'Wake condition: {condition}',
        'action.pause': 'Pause',
        'action.resume': 'Resume',
        'action.wake': 'Wake now',
        'action.stop': 'Exit',
        'action.pauseTitle': 'Pause automatic continuation (goal kept)',
        'action.resumeTitle': 'Resume automatic continuation',
        'action.wakeTitle': 'Wake now and continue the goal',
        'action.stopTitle': 'Exit persistent mode and pause the goal',
        'error.action': 'Action failed: {message}',
        'rest.waitForUser': 'a message from you',
        'rest.wakeAt': 'wake automatically in {time}',
        'rest.file.exists': '{path} appears',
        'rest.file.changed': '{path} changes',
        'rest.file.contains': '{path} contains the expected text',
        'rest.file.matches': '{path} matches the pattern',
        'condition.or': ' or ',
        'condition.unknown': 'waiting for a wake condition',
      },
    }

    Object.assign(DICTS.zh, {"effort.faster":"更快","effort.smarter":"更聪明","effort.aria":"推理强度：{value}。左右方向键切换，按住拖动","effort.default":"默认","effort.value.none":"无","effort.value.minimal":"极低","effort.value.low":"低","effort.value.medium":"中","effort.value.high":"高","effort.value.xhigh":"超高","effort.value.max":"最高","effort.value.ultra":"Ultra","effort.error":"切换推理强度失败：{message}","settings.nav":"Codex 模式","settings.title":"Codex 模式","settings.subtitle":"官方 Persistent 选择器样式，配合原生 Goal 让长期任务持续向前。","settings.appearance.title":"推理与持续","settings.appearance.desc":"选择器从当前会话的模型目录读取真实推理档位。开启 Persistent 后点亮星流并保持当前档位；再次调档会退出 Persistent。模型、路由与计费方式不变。","settings.appearance.toggle":"启用滑杆","settings.appearance.toggleHint":"关闭后恢复 DSH 原生推理强度行。","settings.motion.label":"卡片动效","settings.motion.hint":"星流与转场；自动时始终播放，选「精简」可停止动效。","settings.motion.auto":"自动","settings.motion.full":"完整","settings.motion.reduced":"精简","settings.sound.label":"滑杆音效","settings.sound.hint":"官方 Codex 的推理强度控件本身没有音效。默认保持原版静音；可选轻提示音为实验开关。","settings.sound.experimental":"实验","settings.persistent.title":"持续模式","settings.persistent.desc":"这些默认值对下一次启动持续模式生效；已经在跑的会话保留它开始时的期限和轮次预算。","settings.deadline.label":"单次时限","settings.deadline.hint":"0.25–168 小时。到点会阻断目标并停止自动续轮。","settings.rounds.label":"轮次预算","settings.rounds.hint":"4–100000 轮。用尽时插件会自动追加预算，不会中断长任务。","settings.poll.label":"文件监听间隔","settings.poll.hint":"Resting 等待文件条件时，每轮检查的秒数。","settings.hoursUnit":"小时","settings.secondsUnit":"秒","settings.roundsUnit":"轮","settings.save":"保存更改","settings.saving":"正在保存…","settings.saved":"已保存","settings.reset":"恢复默认","settings.unsaved":"有未保存的更改","settings.loading":"正在读取设置…","settings.unavailable":"设置服务不可用","settings.retry":"重试","settings.invalidNumber":"三项持久模式参数都必须是范围内的数字。","settings.footnote":"设置保存在本机的 DSH 状态目录，不会上传。","settings.summary":"三个数字，刚好够用","settings.appearance.badge":"官方示例样式"})
    Object.assign(DICTS.en, {"effort.faster":"Faster","effort.smarter":"Smarter","effort.aria":"Reasoning effort: {value}. Use Left and Right arrows, or drag.","effort.default":"Default","effort.value.none":"None","effort.value.minimal":"Minimal","effort.value.low":"Light","effort.value.medium":"Medium","effort.value.high":"High","effort.value.xhigh":"Extra high","effort.value.max":"Max","effort.value.ultra":"Ultra","effort.error":"Could not change reasoning effort: {message}","settings.nav":"Codex mode","settings.title":"Codex mode","settings.subtitle":"The official Persistent picker, fused with long-running Goal rounds that keep going.","settings.appearance.title":"Reasoning & Persistent","settings.appearance.desc":"The picker reads live reasoning efforts from this session's model directory. Persistent lights the track and streams the stars; choosing another effort turns Persistent off. Model, routing and billing do not change.","settings.appearance.toggle":"Enable slider","settings.appearance.toggleHint":"Turn off to restore DSH native reasoning rows.","settings.motion.label":"Card motion","settings.motion.hint":"Star stream and transitions; Auto always animates, while Reduced turns them off.","settings.motion.auto":"Auto","settings.motion.full":"Full","settings.motion.reduced":"Reduced","settings.sound.label":"Slider sound","settings.sound.hint":"Codex native effort control has no sound. It stays silent by default; an optional soft tick is experimental.","settings.sound.experimental":"Experimental","settings.persistent.title":"Persistent mode","settings.persistent.desc":"These defaults apply the next time persistent mode starts; a running session keeps the deadline and budget it began with.","settings.deadline.label":"Session deadline","settings.deadline.hint":"0.25–168 hours. When it expires the goal is blocked and auto-continuation stops.","settings.rounds.label":"Round budget","settings.rounds.hint":"4–100000 rounds. The plugin automatically adds budget if it runs out; long tasks continue.","settings.poll.label":"File watch interval","settings.poll.hint":"Seconds between file-condition checks while Resting.","settings.hoursUnit":"hours","settings.secondsUnit":"seconds","settings.roundsUnit":"rounds","settings.save":"Save changes","settings.saving":"Saving…","settings.saved":"Saved","settings.reset":"Restore defaults","settings.unsaved":"Unsaved changes","settings.loading":"Loading settings…","settings.unavailable":"Settings service unavailable","settings.retry":"Retry","settings.invalidNumber":"The three persistent-mode values must be valid numbers in range.","settings.footnote":"Settings are stored locally in the DSH state directory and never uploaded.","settings.summary":"Three numbers, nothing more","settings.appearance.badge":"Official demo styling"})

    const CSS = [
      '.dsh-pm-row{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:auto;min-width:100%;height:38px;padding:0 8px;border:none;border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer;outline:none;user-select:none;-webkit-user-select:none}',
      '.dsh-pm-row:focus-visible{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2,rgba(0,0,0,.1))}',
      '@media (hover:hover){.dsh-pm-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}}',
      '.dsh-pm-row[aria-disabled=true]{cursor:default;opacity:.7}',
      '.dsh-pm-glyph{flex:0 0 auto;display:grid;place-items:center;width:22px;height:22px;border-radius:7px;color:#fff;background:linear-gradient(135deg,#7A5CFF 0%,#4B32B8 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 1px 3px rgba(43,27,115,.3)}',
      '.dsh-pm-row[data-phase=active] .dsh-pm-glyph{box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 0 0 3px rgba(122,92,255,.18)}',
      '.dsh-pm-row[data-phase=resting] .dsh-pm-glyph{background:linear-gradient(135deg,#3E86D8 0%,#28509F 100%)}',
      '.dsh-pm-row[data-phase=paused] .dsh-pm-glyph,.dsh-pm-row[data-phase=awaiting] .dsh-pm-glyph{background:linear-gradient(135deg,#B98A3D 0%,#7D5518 100%)}',
      '.dsh-pm-row[data-phase=blocked] .dsh-pm-glyph,.dsh-pm-row[data-phase=stalled] .dsh-pm-glyph{background:linear-gradient(135deg,#C85C68 0%,#8E2F42 100%)}',
      '.dsh-pm-row[data-enabled=false] .dsh-pm-glyph{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08));color:var(--dsw-alias-label-tertiary,#81858c);box-shadow:none}',
      '.dsh-pm-name{flex:1 1 auto;white-space:nowrap;text-align:left}',
      '.dsh-pm-pill{flex:0 0 auto;padding:1px 7px;border-radius:999px;font-size:11px;line-height:18px;white-space:nowrap;color:var(--dsw-alias-label-tertiary,#81858c);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}',
      '.dsh-pm-row[data-phase=active] .dsh-pm-pill{color:#1E6B3F;background:rgba(64,170,108,.16)}',
      '.dsh-pm-row[data-phase=resting] .dsh-pm-pill{color:#1D5799;background:rgba(85,145,220,.16)}',
      '.dsh-pm-row[data-phase=paused] .dsh-pm-pill,.dsh-pm-row[data-phase=awaiting] .dsh-pm-pill{color:#7A5514;background:rgba(214,158,58,.18)}',
      '.dsh-pm-row[data-phase=blocked] .dsh-pm-pill,.dsh-pm-row[data-phase=stalled] .dsh-pm-pill{color:#9B2C3D;background:rgba(211,75,96,.16)}',
      '.dsh-pm-switch{flex:none;box-sizing:border-box;position:relative;display:inline-block;width:30px;height:18px;border-radius:999px;background:var(--dsw-alias-border-l1,rgba(0,0,0,.16));transition:background 140ms ease}',
      '.dsh-pm-switch::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform 140ms ease}',
      '.dsh-pm-row[data-enabled=true] .dsh-pm-switch{background:#6C51E8}',
      '.dsh-pm-row[data-enabled=true] .dsh-pm-switch::after{transform:translateX(12px)}',

    ].join('')

    function substitute(template, params) {
      if (!params) return template
      const parts = template.split('{')
      let result = parts[0]
      for (let index = 1; index < parts.length; index += 1) {
        const chunk = parts[index]
        const close = chunk.indexOf('}')
        if (close < 0) { result += '{' + chunk; continue }
        const name = chunk.slice(0, close)
        if (params[name] === undefined) { result += '{' + chunk; continue }
        result += String(params[name]) + chunk.slice(close + 1)
      }
      return result
    }

    function fallbackTranslator() {
      const tag = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language : 'en'
      const dict = tag.indexOf('zh') === 0 ? DICTS.zh : DICTS.en
      return (key, params) => {
        const template = dict[key] === undefined ? key : dict[key]
        return substitute(template, params)
      }
    }

    function messageOf(value) {
      if (value === null || value === undefined) return 'unknown error'
      if (typeof value === 'string') return value
      if (typeof value.message === 'string') return value.message
      return String(value)
    }

    const CSS_EXTRA = "\n.dsh-cm-panel{display:flex;flex-direction:column;width:100%;min-width:0;box-sizing:border-box}\n.dsh-cm-panel>.dsh-cm-slider+.dsh-pm-row{box-shadow:inset 0 .5px 0 var(--dsw-alias-border-l1,rgba(128,128,128,.19))}\n.dsh-cm-slider{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:4px;width:100%;padding:6px 8px 5px;border:0;border-radius:12px;background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font:inherit;text-align:left;cursor:pointer;outline:none;touch-action:none;-webkit-user-select:none;user-select:none}\n.dsh-cm-slider:hover,.dsh-cm-slider:focus-visible{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.10))}\n.dsh-cm-slider:focus-visible{box-shadow:inset 0 0 0 1.5px var(--dsw-alias-border-focus,#6d5ce7)}\n.dsh-cm-slider[aria-disabled=\"true\"]{cursor:default;opacity:.62}\n.dsh-cm-ends{display:flex;width:100%;justify-content:space-between;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#7a808b);transition:opacity .16s cubic-bezier(.23,1,.32,1);pointer-events:none}\n.dsh-cm-slider[data-dragging=\"true\"] .dsh-cm-ends{opacity:0}\n.dsh-cm-track{position:relative;display:flex;align-items:center;width:100%;height:20px;pointer-events:none}\n.dsh-cm-track-bg{position:absolute;left:0;right:0;height:16px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-label-primary,#1f2329) 5%,transparent);box-shadow:inset 0 0 2px rgba(0,0,0,.18)}\n.dsh-cm-fill{position:absolute;left:0;height:16px;border-radius:6px;background:var(--dsw-alias-label-link-foreground,#3b82f6);overflow:hidden;transition:width .3s cubic-bezier(.23,1,.32,1)}\n.dsh-cm-fill-purple{position:absolute;inset:0;border-radius:6px;background:#8b5cf6;transition:opacity .3s cubic-bezier(.23,1,.32,1)}\n.dsh-cm-rungs{position:absolute;left:6px;right:6px;top:50%;display:flex;align-items:center;justify-content:space-between;transform:translateY(-50%)}\n.dsh-cm-rung{flex:none;width:4px;height:4px;border-radius:1.5px;background:var(--dsw-alias-label-tertiary,#7a808b);opacity:.5}\n.dsh-cm-rung.is-on{background:rgba(255,255,255,.3);opacity:1}\n.dsh-cm-thumb-layer{position:absolute;left:8px;right:8px;top:50%;height:14px;transform:translateY(-50%)}\n.dsh-cm-thumb-anchor{position:absolute;top:0;width:14px;height:14px;transition:left .3s cubic-bezier(.23,1,.32,1)}\n.dsh-cm-thumb-squeeze{position:absolute;inset:0;transition:transform .14s cubic-bezier(.23,1,.32,1)}\n.dsh-cm-thumb-squeeze[data-hovered=\"true\"]{transform:scale(.94)}\n.dsh-cm-thumb-glow{position:absolute;inset:0;border-radius:4px;transition:opacity .3s cubic-bezier(.23,1,.32,1);box-shadow:0 0 6px 1px color-mix(in srgb,var(--dsw-cm-glow,#3b82f6) 55%,transparent),0 0 16px color-mix(in srgb,var(--dsw-cm-glow,#3b82f6) 32%,transparent)}\n.dsh-cm-thumb{position:absolute;inset:0;border-radius:4px;border:.5px solid var(--dsw-alias-border-l3,rgba(0,0,0,.22));background:var(--dsw-alias-bg-input,#fff);box-shadow:0 0 2px 0 rgba(0,0,0,.10);box-sizing:border-box;animation:dsh-cm-pop .3s linear both}\n.dsh-cm-tooltip{position:absolute;z-index:5;bottom:calc(100% + 6px);transform:translateX(-50%);padding:2px 7px;border-radius:6px;background:#2d2f36;color:#fff;font-size:12px;line-height:17px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none}\n@keyframes dsh-cm-pop{0%{transform:scale(1)}13.09%{transform:scale(.93)}63.54%{transform:scale(1)}100%{transform:scale(1)}}\n.dsh-cm-slider[data-motion=\"reduced\"] *{transition:none!important;animation:none!important}\n@media (prefers-reduced-motion:reduce){.dsh-cm-slider[data-motion=\"auto\"] *{transition:none!important;animation:none!important}}\n.dsh-cm-settings{width:100%;box-sizing:border-box;color:var(--dsw-alias-label-primary,#1f2329);font-size:14px;line-height:1.5}\n.dsh-cm-settings *{box-sizing:border-box}\n.dsh-cm-settings-inner{display:flex;flex-direction:column;gap:16px;width:100%;max-width:760px;margin:0 auto;padding:4px 2px 40px}\n.dsh-cm-hero{position:relative;display:flex;align-items:flex-start;gap:14px;padding:18px 18px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,rgba(128,128,128,.28));border-radius:20px;background:linear-gradient(125deg,color-mix(in srgb,#5b7cff 17%,var(--dsw-alias-settings-card-fill,#fff)),var(--dsw-alias-settings-card-fill,#fff) 52%,color-mix(in srgb,#a855f7 15%,var(--dsw-alias-settings-card-fill,#fff)));overflow:hidden}\n.dsh-cm-hero:after{content:'';position:absolute;right:-40px;top:-80px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,#a855f7 20%,transparent),transparent 64%);pointer-events:none}\n.dsh-cm-hero-mark{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:13px;color:#fff;background:linear-gradient(135deg,#397cff,#8b5cf6);box-shadow:0 6px 18px rgba(101,83,255,.28)}\n.dsh-cm-hero-copy{position:relative;z-index:1;min-width:0}\n.dsh-cm-hero-eyebrow{font-size:10px;line-height:16px;font-weight:650;letter-spacing:.14em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary,#7a808b)}\n.dsh-cm-settings h1{font-size:22px;line-height:28px;font-weight:600;letter-spacing:-.01em;margin:1px 0 3px}\n.dsh-cm-hero p{margin:0;color:var(--dsw-alias-label-secondary,#5f6672);font-size:13px;line-height:20px;max-width:520px}\n.dsh-cm-card{display:flex;flex-direction:column;gap:4px;padding:16px 18px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,rgba(128,128,128,.28));border-radius:18px;background:var(--dsw-alias-settings-card-fill,#fff)}\n.dsh-cm-card-head{display:flex;align-items:flex-start;gap:10px;padding-bottom:8px}\n.dsh-cm-card-icon{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:9px;background:color-mix(in srgb,#7c5cff 12%,transparent);color:#7357e8}\n.dsh-cm-card-title{flex:1;min-width:0}\n.dsh-cm-settings h2{font-size:15px;line-height:22px;font-weight:600;margin:0}\n.dsh-cm-card-title p{margin:2px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#5f6672);max-width:580px}\n.dsh-cm-badge{flex:none;align-self:center;padding:1px 8px;border-radius:999px;border:.5px solid color-mix(in srgb,#7c5cff 25%,transparent);background:color-mix(in srgb,#7c5cff 7%,transparent);color:var(--dsw-alias-label-secondary,#5f6672);font-size:11px;line-height:18px}\n.dsh-cm-row{display:flex;align-items:center;gap:12px;min-height:54px;padding:10px 0;border-top:.5px solid var(--dsw-alias-border-l1,rgba(128,128,128,.16))}\n.dsh-cm-row-copy{flex:1;min-width:0}\n.dsh-cm-row-title{display:flex;align-items:center;gap:7px;font-size:13px;line-height:20px;font-weight:500}\n.dsh-cm-row-hint{display:block;margin-top:1px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#7a808b)}\n.dsh-cm-experimental{font-size:10px;line-height:15px;padding:0 6px;border-radius:5px;background:color-mix(in srgb,#f59e0b 14%,transparent);color:#a16207}\n.dsh-cm-switch{position:relative;flex:none;width:34px;height:20px;border:0;border-radius:10px;padding:0;background:var(--dsw-alias-border-l3,rgba(128,128,128,.35));cursor:pointer;transition:background .18s ease}\n.dsh-cm-switch[data-checked=\"true\"]{background:linear-gradient(135deg,#397cff,#8b5cf6)}\n.dsh-cm-switch:focus-visible{outline:2px solid var(--dsw-alias-border-focus,#6d5ce7);outline-offset:2px}\n.dsh-cm-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .18s cubic-bezier(.23,1,.32,1)}\n.dsh-cm-switch[data-checked=\"true\"] .dsh-cm-switch-knob{transform:translateX(14px)}\n.dsh-cm-select{flex:none;height:30px;min-width:118px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.30));border-radius:8px;background:var(--dsw-alias-bg-module-platform,var(--dsw-alias-settings-card-fill,#fff));color:var(--dsw-alias-label-primary,#1f2329);font:inherit;font-size:12px;padding:0 8px}\n.dsh-cm-fields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l1,rgba(128,128,128,.16))}\n.dsh-cm-field{display:flex;flex-direction:column;gap:5px;min-width:0}\n.dsh-cm-field-label{font-size:12px;line-height:17px;font-weight:500;color:var(--dsw-alias-label-primary,#1f2329)}\n.dsh-cm-inputwrap{position:relative;display:flex;align-items:center}\n.dsh-cm-inputwrap input{width:100%;height:36px;padding:0 42px 0 10px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.30));border-radius:9px;background:var(--dsw-alias-bg-module-platform,var(--dsw-alias-settings-card-fill,#fff));color:var(--dsw-alias-label-primary,#1f2329);font:inherit;font-variant-numeric:tabular-nums;font-size:14px;outline:none;transition:border-color .15s ease,box-shadow .15s ease}\n.dsh-cm-inputwrap input:focus{border-color:#7c5cff;box-shadow:0 0 0 3px color-mix(in srgb,#7c5cff 16%,transparent)}\n.dsh-cm-input-unit{position:absolute;right:10px;font-size:11px;color:var(--dsw-alias-label-tertiary,#7a808b);pointer-events:none}\n.dsh-cm-field-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#7a808b)}\n.dsh-cm-actions{display:flex;align-items:center;gap:8px;padding:2px 2px 0;min-height:36px}\n.dsh-cm-action-status{flex:1;min-width:0;font-size:12px;color:var(--dsw-alias-label-tertiary,#7a808b)}\n.dsh-cm-action-status.is-dirty{color:var(--dsw-alias-label-secondary,#5f6672)}\n.dsh-cm-btn{height:34px;padding:0 14px;border-radius:9px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.30));background:transparent;color:var(--dsw-alias-label-primary,#1f2329);font:inherit;font-size:12px;font-weight:500;cursor:pointer;transition:background .16s ease,opacity .16s ease}\n.dsh-cm-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.10))}\n.dsh-cm-btn:focus-visible{outline:2px solid var(--dsw-alias-border-focus,#6d5ce7);outline-offset:2px}\n.dsh-cm-btn-primary{border-color:transparent;color:#fff;background:linear-gradient(135deg,#397cff,#7c5cff);box-shadow:0 3px 10px rgba(91,92,255,.22)}\n.dsh-cm-btn-primary:hover{background:linear-gradient(135deg,#316feb,#7255ed)}\n.dsh-cm-btn:disabled{opacity:.42;cursor:default;box-shadow:none}\n.dsh-cm-settings .dsh-cm-btn-primary:disabled:hover{background:linear-gradient(135deg,#397cff,#7c5cff)}\n.dsh-cm-settings-alert{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:.5px solid color-mix(in srgb,#ef4444 26%,transparent);background:color-mix(in srgb,#ef4444 7%,var(--dsw-alias-settings-card-fill,#fff));font-size:12px;line-height:18px}\n.dsh-cm-settings-alert span{flex:1;min-width:0}\n.dsh-cm-footnote{margin:0 2px;font-size:11px;line-height:17px;color:var(--dsw-alias-label-tertiary,#7a808b)}\n.dsh-cm-empty{display:flex;align-items:center;justify-content:center;min-height:200px;border:.5px dashed var(--dsw-alias-border-l3,rgba(128,128,128,.35));border-radius:18px;color:var(--dsw-alias-label-tertiary,#7a808b);font-size:13px}\n@container (max-width:560px){.dsh-cm-fields{grid-template-columns:1fr}.dsh-cm-hero{padding:14px}.dsh-cm-hero-mark{width:38px;height:38px;border-radius:11px}.dsh-cm-card{padding:14px}.dsh-cm-actions{flex-wrap:wrap}.dsh-cm-action-status{flex-basis:100%}}\n"
    const POWER_CSS = "@font-face{font-family:\"DSH Persistent Inter\";font-weight:400;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\")}\n@font-face{font-family:\"DSH Persistent Inter\";font-weight:500;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\")}\n@font-face{font-family:\"DSH Persistent Inter\";font-weight:600;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\")}\n.dsh-pw-root{display:inline-flex;align-items:center;min-width:0;max-width:100%}\n.dsh-pw-chip{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;height:30px;max-width:100%;padding:0 9px 0 7px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-primary,#171717);font:inherit;font-size:13px;line-height:20px;cursor:pointer;white-space:nowrap;outline:none;transition:background .14s ease}\n.dsh-pw-chip:hover,.dsh-pw-chip[aria-expanded=\"true\"]{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.07))}\n.dsh-pw-chip:focus-visible{box-shadow:0 0 0 1.5px #4389e8}\n.dsh-pw-chip:disabled{cursor:default;opacity:.55}\n.dsh-pw-chip-bolt{flex:none;width:15px;height:15px;display:block}\n.dsh-pw-chip-name{font-weight:500;overflow:hidden;text-overflow:ellipsis;max-width:320px}\n.dsh-pw-chip-effort{color:var(--dsw-alias-label-tertiary,#8b8b8b);font-weight:400}\n.dsh-pw-chip-effort.is-persistent{color:#713bb5;font-weight:500}\nbody[data-ds-dark-theme] .dsh-pw-chip-effort.is-persistent{color:#bfa6ff}\n.dsh-pw-chev{flex:none;width:12px;height:12px;display:block;color:var(--dsw-alias-label-tertiary,#888)}\n.dsh-pw-card{--pw-surface:#ffffff;--pw-stroke:#ececec;--pw-text:#171717;--pw-subtitle:#6b6b6b;--pw-title:#0069cc;--pw-track:#e5e5e5;--pw-dot-on:#4d96de;--pw-dot-off:#adadad;--pw-fill-image:linear-gradient(90deg,#0069cc,#0069cc);--pw-knob:#ffffff;--pw-knob-border:rgba(0,0,0,.10);--pw-reset:#8f8f8f;--pw-bolt:#060403;--pw-hover:rgba(0,0,0,.055);--pw-inf-bg:#e8e8e8;--pw-inf-color:#252525;--pw-inf-hover:#d9d9d9;--pw-inf-active-bg:#ffffff;--pw-inf-active-border:#e0e0e3;--pw-inf-active-color:#542e8d;--pw-tip:#242424;--pw-tip-text:#ffffff;--pw-focus:#0069cc;--pw-star:#ffffff;--pw-shadow:0 20px 40px rgba(0,0,0,.10),0 2px 8px rgba(0,0,0,.05);position:fixed;z-index:2147483000;box-sizing:border-box;width:512px;max-width:calc(100vw - 16px);padding:26px 22px 26px;border:2px solid var(--pw-stroke);border-radius:24px;background:var(--pw-surface);color:var(--pw-text);box-shadow:var(--pw-shadow);font-family:\"DSH Persistent Inter\",\"Segoe UI Variable Display\",\"Segoe UI\",system-ui,-apple-system,\"Helvetica Neue\",Arial,sans-serif;font-synthesis:none;font-size:16px;line-height:24px;text-align:left;user-select:none;-webkit-user-select:none;outline:none;transform-origin:bottom right;animation:dsh-pw-pop-in .22s cubic-bezier(.2,.8,.2,1) both,dsh-pw-fade-in .16s cubic-bezier(.25,.9,.1,1) both}\n.dsh-pw-card[data-exit=\"true\"]{animation:dsh-pw-pop-out .16s cubic-bezier(.4,0,1,1) both;pointer-events:none}\n@keyframes dsh-pw-pop-in{from{transform:translateY(10px) scale(.955)}to{transform:translateY(0) scale(1)}}\n@keyframes dsh-pw-fade-in{from{opacity:0}to{opacity:1}}\n@keyframes dsh-pw-pop-out{from{opacity:1;transform:translateY(0) scale(1)}to{opacity:0;transform:translateY(10px) scale(.955)}}\n.dsh-pw-head{display:flex;flex-direction:column;align-items:center;text-align:center}\n.dsh-pw-title-row{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:30px}\n.dsh-pw-bolt{position:absolute;left:-2px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--pw-bolt);cursor:pointer;outline:none}\n.dsh-pw-bolt:hover:not(:disabled){background:var(--pw-hover)}\n.dsh-pw-bolt:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-bolt:disabled{cursor:default}\n.dsh-pw-bolt svg{pointer-events:none}\n.dsh-pw-bolt svg{display:block;width:32px;height:32px}\n.dsh-pw-title{margin:0;padding:0;font-family:inherit;font-size:27px;line-height:30px;font-weight:500;letter-spacing:0;color:var(--pw-title);position:relative;top:0;white-space:nowrap}\n.dsh-pw-title-idle{display:inline-block;color:var(--pw-idle-title,var(--pw-title));opacity:1;transition:opacity .18s ease}\n.dsh-pw-title-persistent{position:absolute;left:calc(50% - 1px);top:-1px;display:inline-block;transform:translateX(-50%);letter-spacing:-.4px;color:#542e8d;opacity:0;pointer-events:none;transition:opacity .18s ease}\nbody[data-ds-dark-theme] .dsh-pw-title-persistent{color:#cfb4ff}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-title-idle{opacity:0}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-title-persistent{opacity:1}\n.dsh-pw-reset{position:absolute;right:-3px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--pw-reset);cursor:pointer;outline:none}\n.dsh-pw-reset:hover:not(:disabled){background:var(--pw-hover);color:var(--pw-text)}\n.dsh-pw-reset:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-reset:disabled{cursor:default}\n.dsh-pw-reset svg{display:block;width:28px;height:28px}\n.dsh-pw-sub{position:relative;margin-top:12px;display:flex;align-items:center;justify-content:center;width:100%;min-height:24px;font-size:24px;line-height:24px;font-weight:400;letter-spacing:0;color:var(--pw-subtitle);white-space:nowrap;transform:translateX(1px)}\n.dsh-pw-sub .dsh-pw-modelbtn{left:9px}\n.dsh-pw-sub-warning{position:absolute;left:calc(50% - 1px);top:0;transform:translateX(-50%) translateY(6px);font-size:22.1px;line-height:24px;font-weight:400;letter-spacing:-.1px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .14s ease}\n.dsh-pw-sub.is-warning .dsh-pw-sub-warning{opacity:1}\n.dsh-pw-sub.is-warning .dsh-pw-modelbtn{opacity:0;pointer-events:none}\n.dsh-pw-modelbtn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:1px;max-width:100%;margin:0 -4px;padding:0 4px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer;outline:none;transition:opacity .14s ease}\n.dsh-pw-modelbtn:hover:not(:disabled){color:var(--pw-text)}\n.dsh-pw-modelbtn:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-modelbtn:disabled{cursor:default}\n.dsh-pw-subchev{flex:none;display:block;width:14px;height:22px;margin-left:4px}\n.dsh-pw-card[data-tier=\"max\"]:not([data-persistent=\"true\"]){--pw-title:#657de7;--pw-fill-image:linear-gradient(90deg,#0574e8 0%,#3379ed 48%,#7369ec 100%);--pw-dot-on:#b6d0ff}\n.dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]){--pw-title:#704bd7;--pw-fill-image:linear-gradient(90deg,#5c98ff 0%,#795ffa 50%,#8a5af3 100%);--pw-dot-on:#e7dcff}\nbody[data-ds-dark-theme] .dsh-pw-card{--pw-surface:#1f1f21;--pw-stroke:#39393d;--pw-text:#f2f2f4;--pw-subtitle:#b4b4bc;--pw-title:#8ea9ff;--pw-track:#3c3c40;--pw-dot-on:#c9daff;--pw-dot-off:#66666c;--pw-fill-image:linear-gradient(90deg,#2a7af5 0%,#3f7ff1 100%);--pw-knob:#ffffff;--pw-knob-border:rgba(0,0,0,.35);--pw-reset:#9c9ca2;--pw-bolt:#dcdce0;--pw-hover:rgba(255,255,255,.075);--pw-inf-bg:#35363a;--pw-inf-color:#e8e8ec;--pw-inf-hover:#4a4b51;--pw-inf-active-bg:#202023;--pw-inf-active-border:#8061b9;--pw-inf-active-color:#cfb0ff;--pw-tip:#111113;--pw-tip-text:#f5f5f5;--pw-focus:#92adff;--pw-shadow:0 20px 54px rgba(0,0,0,.52),0 2px 8px rgba(0,0,0,.38)}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"max\"]:not([data-persistent=\"true\"]){--pw-title:#98a9ff;--pw-fill-image:linear-gradient(90deg,#056bf5 0%,#456cf9 48%,#8964f3 100%)}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]){--pw-title:#a064ff;--pw-fill-image:linear-gradient(90deg,#5c8cff 0%,#7869ff 48%,#9356ff 100%)}\n.dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]) .dsh-pw-bolt{left:-7px;width:36px;height:36px;border-radius:10px;background:rgba(139,92,246,.16);color:#8f56f2;box-shadow:0 0 20px rgba(139,92,246,.30)}\n.dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]) .dsh-pw-bolt svg{width:20px;height:20px}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"max\"]:not([data-persistent=\"true\"]) .dsh-pw-bolt svg path{fill:none;stroke:currentColor;stroke-width:1.75;stroke-linejoin:round}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]) .dsh-pw-bolt{background:rgba(142,86,255,.18);color:#a55bff;box-shadow:0 0 24px rgba(153,89,255,.34)}\n.dsh-pw-card[data-persistent=\"true\"]{--pw-title:#542e8d;--pw-idle-title:#0069cc;--pw-subtitle:#69696b;--pw-active-fill:linear-gradient(90deg,#49346b 0%,#49346b 0.91%,#4b366d 3.18%,#4e3972 5.45%,#533b77 7.73%,#553d7c 10%,#584080 12.27%,#5d4386 14.55%,#5f4588 16.82%,#62478d 19.09%,#654a92 21.36%,#694c97 23.64%,#6c4e99 25.91%,#6e509d 28.18%,#7353a3 30.45%,#7756a9 32.73%,#7958ad 35%,#7b5baf 37.27%,#7f5cb4 39.55%,#835fba 41.82%,#8761be 44.09%,#8963c2 46.36%,#8963c4 48.64%,#8963c4 50.91%,#8b62c7 53.18%,#8b62c7 55.45%,#8a61c8 57.73%,#8a61ca 60%,#8a61ca 62.27%,#895fcb 64.55%,#8a5fcb 66.82%,#8a5dcc 69.09%,#8a5dce 71.36%,#885ccf 73.64%,#885ccf 75.91%,#885ccf 78.18%,#875acf 80.45%,#875acd 82.73%,#8558c9 85%,#8258c6 87.27%,#8157c2 89.55%,#8056bf 91.82%,#7d56bc 100%);--pw-dot-on:#d9caff;--pw-dot-off:#b19bcb}\n.dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"max\"]{--pw-idle-title:#657de7;--pw-fill-image:linear-gradient(90deg,#0574e8 0%,#3379ed 48%,#7369ec 100%);--pw-dot-on:#b6d0ff}\n.dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"ultra\"]{--pw-idle-title:#704bd7;--pw-fill-image:linear-gradient(90deg,#5c98ff 0%,#795ffa 50%,#8a5af3 100%);--pw-dot-on:#e7dcff}\nbody[data-ds-dark-theme] .dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"max\"]{--pw-idle-title:#98a9ff;--pw-fill-image:linear-gradient(90deg,#056bf5 0%,#456cf9 48%,#8964f3 100%)}\nbody[data-ds-dark-theme] .dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"ultra\"]{--pw-idle-title:#a064ff;--pw-fill-image:linear-gradient(90deg,#5c8cff 0%,#7869ff 48%,#9356ff 100%)}\nbody[data-ds-dark-theme] .dsh-pw-card[data-persistent=\"true\"]{--pw-title:#cfb4ff;--pw-idle-title:#8ea9ff;--pw-subtitle:#bcafd4;--pw-active-fill:linear-gradient(90deg,#433165 0%,#5c4384 20%,#75539e 40%,#8b5fc8 59%,#8a58d2 77%,#7450b0 100%);--pw-inf-active-border:#9171cb;--pw-inf-active-color:#cfb0ff}\n.dsh-pw-row{position:relative;display:flex;align-items:center;gap:25px;height:48px;margin-top:26px;transition:gap .22s cubic-bezier(.22,.8,.28,1)}\n.dsh-pw-row[data-persistent=\"true\"]{gap:0}\n.dsh-pw-track{position:relative;flex:none;width:calc(100% - 83px);min-width:0;height:48px;border-radius:24px;background:var(--pw-track);touch-action:none;cursor:pointer;outline:none;isolation:isolate;transition:width .22s cubic-bezier(.22,.8,.28,1),background .22s ease}\n.dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]) .dsh-pw-track{box-shadow:0 0 22px rgba(118,95,255,.25)}\n.dsh-pw-track[aria-disabled=\"true\"]{cursor:default}\n.dsh-pw-track[data-dragging=\"true\"]{cursor:grabbing}\n.dsh-pw-track:focus-visible{box-shadow:0 0 0 2px var(--pw-surface),0 0 0 4px var(--pw-focus)}\n.dsh-pw-fill{position:absolute;left:0;top:0;bottom:0;z-index:1;border-radius:24px;background:var(--pw-fill-image);pointer-events:none;transition:width .28s cubic-bezier(.23,1,.32,1),background .2s ease}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-fill{width:100%!important}\n.dsh-pw-fill::after{content:\"\";position:absolute;inset:0;border-radius:inherit;background:var(--pw-active-fill);opacity:0;pointer-events:none;transition:opacity .18s ease}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-fill::after{opacity:1}\n.dsh-pw-card{--pw-active-fill:linear-gradient(90deg,#49346b 0%,#49346b 0.91%,#4b366d 3.18%,#4e3972 5.45%,#533b77 7.73%,#553d7c 10%,#584080 12.27%,#5d4386 14.55%,#5f4588 16.82%,#62478d 19.09%,#654a92 21.36%,#694c97 23.64%,#6c4e99 25.91%,#6e509d 28.18%,#7353a3 30.45%,#7756a9 32.73%,#7958ad 35%,#7b5baf 37.27%,#7f5cb4 39.55%,#835fba 41.82%,#8761be 44.09%,#8963c2 46.36%,#8963c4 48.64%,#8963c4 50.91%,#8b62c7 53.18%,#8b62c7 55.45%,#8a61c8 57.73%,#8a61ca 60%,#8a61ca 62.27%,#895fcb 64.55%,#8a5fcb 66.82%,#8a5dcc 69.09%,#8a5dce 71.36%,#885ccf 73.64%,#885ccf 75.91%,#885ccf 78.18%,#875acf 80.45%,#875acd 82.73%,#8558c9 85%,#8258c6 87.27%,#8157c2 89.55%,#8056bf 91.82%,#7d56bc 100%)}\nbody[data-ds-dark-theme] .dsh-pw-card{--pw-active-fill:linear-gradient(90deg,#433165 0%,#5c4384 20%,#75539e 40%,#8b5fc8 59%,#8a58d2 77%,#7450b0 100%)}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-track{width:440px}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-inf{position:absolute;right:0;top:50%;transform:translateY(-50%)}\n.dsh-pw-dots{position:absolute;inset:0;z-index:2;pointer-events:none;transition:opacity .18s ease}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-dots{opacity:0}\n.dsh-pw-dot{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--pw-dot-off);transition:background .2s ease}\n.dsh-pw-dot.is-on{background:var(--pw-dot-on)}\n.dsh-pw-knob{position:absolute;top:24px;z-index:4;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:var(--pw-knob);box-shadow:0 0 0 1px var(--pw-knob-border),0 1px 3px rgba(0,0,0,.16);pointer-events:none;transition:left .28s cubic-bezier(.23,1,.32,1),opacity .16s ease,transform .16s ease}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-knob{opacity:0;transform:scale(.72)}\n.dsh-pw-field{position:absolute;inset:0;z-index:2;overflow:hidden;border-radius:24px;pointer-events:none}\n.dsh-pw-star{position:absolute;left:var(--pw-x);top:var(--pw-y);display:block;width:var(--pw-size);height:var(--pw-size);border-radius:50%;background:var(--pw-star);opacity:var(--pw-o);filter:blur(var(--pw-blur));animation:dsh-pw-drift var(--pw-dur) linear var(--pw-delay) infinite;will-change:transform}\n@keyframes dsh-pw-drift{from{transform:translateX(0)}to{transform:translateX(var(--pw-travel))}}\n.dsh-pw-inf{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:6;display:grid;place-items:center;width:58px;height:58px;padding:0;border:0;border-radius:50%;background:var(--pw-inf-bg);color:var(--pw-inf-color);cursor:pointer;outline:none;transition:background .16s ease,color .16s ease,box-shadow .16s ease}\n.dsh-pw-inf svg{display:block;width:34px;height:34px}\n.dsh-pw-inf:hover:not(:disabled),.dsh-pw-inf:focus-visible{background:var(--pw-inf-hover);color:var(--pw-text)}\n.dsh-pw-inf:focus-visible{box-shadow:0 0 0 2px var(--pw-surface),0 0 0 4px var(--pw-focus)}\n.dsh-pw-inf:disabled{cursor:default;opacity:.5}\n.dsh-pw-inf[data-active=\"true\"],.dsh-pw-inf[data-active=\"true\"]:hover:not(:disabled),.dsh-pw-inf[data-active=\"true\"]:focus-visible{background:var(--pw-inf-active-bg);color:var(--pw-inf-active-color);box-shadow:inset 0 0 0 1px var(--pw-inf-active-border)}\n.dsh-pw-inf[data-active=\"true\"]:focus-visible{box-shadow:inset 0 0 0 1px var(--pw-inf-active-border),0 0 0 2px var(--pw-surface),0 0 0 4px var(--pw-focus)}\n.dsh-pw-inf[data-tip]::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 12px);z-index:20;transform:translateX(-50%) translateY(3px);padding:10px 18px;border-radius:999px;background:var(--pw-tip);color:var(--pw-tip-text);font-family:inherit;font-size:18px;line-height:24px;font-weight:600;letter-spacing:0;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.16);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .12s ease,transform .12s ease,visibility .12s}\n.dsh-pw-inf[data-tip]:hover::after,.dsh-pw-inf[data-tip]:focus-visible::after{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0)}\n.dsh-pw-dragtip{position:absolute;z-index:10;bottom:calc(100% + 7px);transform:translateX(-50%);padding:3px 9px;border-radius:999px;background:var(--pw-tip);color:var(--pw-tip-text);font-size:12px;line-height:17px;font-weight:500;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.18)}\n.dsh-pw-error{margin-top:9px;font-size:12px;line-height:17px;color:#c43b4b;text-align:center;white-space:normal}\nbody[data-ds-dark-theme] .dsh-pw-error{color:#ff969e}\n.dsh-pw-card--models{padding:18px 16px 16px}\n.dsh-pw-models-head{display:flex;align-items:center;gap:6px;padding:0 2px 8px}\n.dsh-pw-models-title{flex:1;min-width:0;font-size:16px;line-height:24px;font-weight:600;color:var(--pw-text)}\n.dsh-pw-micon{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:10px;background:transparent;color:var(--pw-subtitle);cursor:pointer;outline:none;font:inherit;font-size:20px;line-height:1}\n.dsh-pw-micon:hover:not(:disabled){background:var(--pw-hover);color:var(--pw-text)}\n.dsh-pw-micon:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-micon:disabled{opacity:.4;cursor:default}\n.dsh-pw-models-scroll{max-height:320px;overflow-y:auto;padding:0 2px;margin:0 -2px;overscroll-behavior:contain;scrollbar-width:thin}\n.dsh-pw-mgroup{padding:10px 8px 4px;font-size:11px;line-height:18px;font-weight:600;letter-spacing:.045em;text-transform:uppercase;color:var(--pw-subtitle)}\n.dsh-pw-mrow{display:flex;align-items:center;gap:10px;width:100%;height:42px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--pw-text);font:inherit;font-size:14px;line-height:20px;text-align:left;cursor:pointer;outline:none}\n.dsh-pw-mrow:hover:not(:disabled){background:var(--pw-hover)}\n.dsh-pw-mrow:focus-visible{box-shadow:inset 0 0 0 1.5px var(--pw-focus)}\n.dsh-pw-mrow[data-selected=\"true\"]{font-weight:600}\n.dsh-pw-mrow:disabled{opacity:.48;cursor:default}\n.dsh-pw-mrow-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.dsh-pw-mrow-mark{flex:none;color:var(--pw-title);font-size:16px;line-height:20px}\n.dsh-pw-models-status{padding:14px 8px;color:var(--pw-subtitle);font-size:13px;line-height:20px}\n.dsh-pw-card[data-motion=\"reduced\"] .dsh-pw-card,.dsh-pw-card[data-motion=\"reduced\"]{animation:none!important}\n.dsh-pw-card[data-motion=\"reduced\"] *{animation:none!important;transition:none!important}\n\n\n/* DSH v0.3 themes apply a global superellipse(1.5) corner-shape to every element. The official picker geometry was measured with ordinary circular corners; opt every plugin element back to round so the infinity button, dots, knob and pill track are not squared off. */\n.dsh-pw-root,.dsh-pw-root *,.dsh-pw-root *::before,.dsh-pw-root *::after,.dsh-pw-card,.dsh-pw-card *,.dsh-pw-card *::before,.dsh-pw-card *::after{corner-shape:round}\n\n/* Persistent mode has one home: the model picker that already owns ∞. */\n.dsh-pw-mode{--pw-mode-color:var(--pw-subtitle);--pw-mode-halo:transparent;display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:20px;padding-top:13px;border-top:1px solid rgba(36,28,58,.11)}\nbody[data-ds-dark-theme] .dsh-pw-mode{border-top-color:rgba(255,255,255,.11)}\n.dsh-pw-mode[data-phase=\"active\"]{--pw-mode-color:#1b7b52;--pw-mode-halo:rgba(27,123,82,.13)}\n.dsh-pw-mode[data-phase=\"resting\"]{--pw-mode-color:#2765b5;--pw-mode-halo:rgba(39,101,181,.13)}\n.dsh-pw-mode[data-phase=\"paused\"],.dsh-pw-mode[data-phase=\"awaiting\"]{--pw-mode-color:#9a5a08;--pw-mode-halo:rgba(154,90,8,.13)}\n.dsh-pw-mode[data-phase=\"blocked\"],.dsh-pw-mode[data-phase=\"stalled\"]{--pw-mode-color:#b43748;--pw-mode-halo:rgba(180,55,72,.13)}\nbody[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"active\"]{--pw-mode-color:#72d6a3;--pw-mode-halo:rgba(114,214,163,.16)}\nbody[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"resting\"]{--pw-mode-color:#8dbcff;--pw-mode-halo:rgba(141,188,255,.16)}\nbody[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"paused\"],body[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"awaiting\"]{--pw-mode-color:#f0bd6d;--pw-mode-halo:rgba(240,189,109,.16)}\nbody[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"blocked\"],body[data-ds-dark-theme] .dsh-pw-mode[data-phase=\"stalled\"]{--pw-mode-color:#ff9099;--pw-mode-halo:rgba(255,144,153,.16)}\n.dsh-pw-mode-copy{display:flex;flex:1 1 auto;flex-direction:column;gap:3px;min-width:0}\n.dsh-pw-mode-line{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}\n.dsh-pw-mode-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--pw-mode-color);box-shadow:0 0 0 3px var(--pw-mode-halo)}\n.dsh-pw-mode-phase{flex:none;font-size:13px;line-height:20px;font-weight:600;letter-spacing:.01em;color:var(--pw-mode-color)}\n.dsh-pw-mode-meta{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:12px;line-height:20px;font-weight:400;color:var(--pw-subtitle);font-variant-numeric:tabular-nums}\n.dsh-pw-mode-hint{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-left:15px;font-size:12px;line-height:17px;color:var(--pw-subtitle)}\n.dsh-pw-mode-error{overflow-wrap:anywhere;padding-left:15px;font-size:12px;line-height:17px;color:#c43b4b}\nbody[data-ds-dark-theme] .dsh-pw-mode-error{color:#ff969e}\n.dsh-pw-mode-actions{display:flex;align-items:center;gap:6px;flex:none}\n.dsh-pw-mode-btn{display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 11px;border:1px solid transparent;border-radius:999px;background:transparent;color:var(--pw-subtitle);font:inherit;font-size:12px;line-height:18px;font-weight:500;white-space:nowrap;cursor:pointer;outline:none}\n.dsh-pw-mode-btn:hover:not(:disabled){background:var(--pw-hover);color:var(--pw-text)}\n.dsh-pw-mode-btn.is-primary{border-color:rgba(36,28,58,.14);background:rgba(36,28,58,.055);color:var(--pw-text)}\n.dsh-pw-mode-btn.is-primary:hover:not(:disabled){border-color:rgba(36,28,58,.19);background:rgba(36,28,58,.09)}\nbody[data-ds-dark-theme] .dsh-pw-mode-btn.is-primary{border-color:rgba(255,255,255,.15);background:rgba(255,255,255,.075)}\nbody[data-ds-dark-theme] .dsh-pw-mode-btn.is-primary:hover:not(:disabled){border-color:rgba(255,255,255,.22);background:rgba(255,255,255,.12)}\n.dsh-pw-mode-btn:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-mode-btn:disabled{opacity:.45;cursor:default}\n@media (max-width:416px){.dsh-pw-mode{flex-wrap:wrap;gap:10px 12px}.dsh-pw-mode-copy{flex:1 1 100%}.dsh-pw-mode-actions{margin-left:auto}}\n/* Agent Teams uses the same blue as the native trigger. The row is the hit target;\n   the right-hand native-proportion switch is its visible state, not a nested button. */\n.dsh-pw-chip-team,.dsh-pw-chip-team.dsh-pw-text-enter{display:inline-flex;align-items:center;gap:3px;flex:none;font-size:12px;line-height:20px;font-weight:500;letter-spacing:0;white-space:nowrap;color:var(--dsw-alias-button-info-fill,#4176e6)}\nbody[data-ds-dark-theme] .dsh-pw-chip-team{color:#7aaaff}\n.dsh-pw-chip-team svg{display:block;width:14px;height:14px}\n.dsh-pw-card{--pw-team-accent:#4176e6;--pw-team-soft:rgba(65,118,230,.065);--pw-team-soft-hover:rgba(65,118,230,.10);--pw-team-border:rgba(65,118,230,.19);--pw-team-border-hover:rgba(65,118,230,.28);--pw-team-surface:rgba(36,28,58,.026);--pw-team-edge:rgba(36,28,58,.075);--pw-team-edge-hover:rgba(36,28,58,.13);--pw-team-switch-off:#d0d1d6;--pw-team-thumb:#ffffff;--pw-team-warn:#8b5a12;--pw-team-warn-bg:rgba(180,121,30,.095);--pw-team-danger:#b83b4d;--pw-team-danger-hover:#a62e40;--pw-team-danger-fg:#ffffff;--pw-team-cancel-border:rgba(36,28,58,.13);--pw-team-cancel-bg:rgba(36,28,58,.035);--pw-team-cancel-hover:rgba(36,28,58,.075)}\nbody[data-ds-dark-theme] .dsh-pw-card{--pw-team-accent:#7aaaff;--pw-team-soft:rgba(122,170,255,.105);--pw-team-soft-hover:rgba(122,170,255,.145);--pw-team-border:rgba(122,170,255,.23);--pw-team-border-hover:rgba(122,170,255,.34);--pw-team-surface:rgba(255,255,255,.032);--pw-team-edge:rgba(255,255,255,.085);--pw-team-edge-hover:rgba(255,255,255,.15);--pw-team-switch-off:#4a4b52;--pw-team-thumb:#ffffff;--pw-team-warn:#f0c47a;--pw-team-warn-bg:rgba(240,189,109,.10);--pw-team-danger:#c3485a;--pw-team-danger-hover:#c13d51;--pw-team-danger-fg:#ffffff;--pw-team-cancel-border:rgba(255,255,255,.15);--pw-team-cancel-bg:rgba(255,255,255,.045);--pw-team-cancel-hover:rgba(255,255,255,.09)}\n.dsh-pw-team-block{margin-top:16px}\n.dsh-pw-team{display:flex;align-items:center;gap:10px;box-sizing:border-box;width:100%;min-height:52px;margin:0;padding:9px 12px 9px 10px;border:1px solid var(--pw-team-edge);border-radius:14px;background:var(--pw-team-surface);color:var(--pw-text);font:inherit;text-align:left;cursor:pointer;outline:none;-webkit-user-select:none;user-select:none}\n.dsh-pw-team:hover:not(:disabled){border-color:var(--pw-team-edge-hover);background:rgba(36,28,58,.05)}\nbody[data-ds-dark-theme] .dsh-pw-team:hover:not(:disabled){background:rgba(255,255,255,.058)}\n.dsh-pw-team[aria-checked=\"true\"]{border-color:var(--pw-team-border);background:var(--pw-team-soft)}\n.dsh-pw-team[aria-checked=\"true\"]:hover:not(:disabled){border-color:var(--pw-team-border-hover);background:var(--pw-team-soft-hover)}\n.dsh-pw-team:focus-visible{box-shadow:0 0 0 2px var(--pw-surface),0 0 0 4px var(--pw-focus)}\n.dsh-pw-team:disabled{cursor:default}\n.dsh-pw-team:disabled .dsh-pw-team-icon,.dsh-pw-team:disabled .dsh-pw-team-switch{opacity:.5}\n.dsh-pw-team-icon{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:9px;background:rgba(36,28,58,.055);color:var(--pw-subtitle)}\nbody[data-ds-dark-theme] .dsh-pw-team-icon{background:rgba(255,255,255,.065)}\n.dsh-pw-team[aria-checked=\"true\"] .dsh-pw-team-icon{background:rgba(65,118,230,.115);color:var(--pw-team-accent)}\nbody[data-ds-dark-theme] .dsh-pw-team[aria-checked=\"true\"] .dsh-pw-team-icon{background:rgba(122,170,255,.14)}\n.dsh-pw-team-icon svg{display:block;width:19px;height:19px}\n.dsh-pw-team-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:1px}\n.dsh-pw-team-label{font-size:13px;line-height:19px;font-weight:500;letter-spacing:-.005em;color:var(--pw-text)}\n.dsh-pw-team-hint{font-size:12px;line-height:17px;font-weight:400;color:var(--pw-subtitle);overflow-wrap:anywhere}\n.dsh-pw-team-switch{position:relative;display:block;box-sizing:border-box;flex:none;width:36px;height:20px;border-radius:999px;background:var(--pw-team-switch-off);box-shadow:inset 0 0 0 1px rgba(0,0,0,.035)}\n.dsh-pw-team[aria-checked=\"true\"] .dsh-pw-team-switch{background:var(--pw-team-accent);box-shadow:none}\n.dsh-pw-team-thumb{position:absolute;left:2px;top:2px;display:block;width:16px;height:16px;border-radius:50%;background:var(--pw-team-thumb);box-shadow:0 1px 2px rgba(0,0,0,.22),0 0 0 .5px rgba(0,0,0,.04)}\n.dsh-pw-team[aria-checked=\"true\"] .dsh-pw-team-thumb{transform:translateX(16px)}\n.dsh-pw-team-error{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-top:7px;padding:0 11px;font-size:12px;line-height:17px;overflow-wrap:anywhere;color:#b43748}\nbody[data-ds-dark-theme] .dsh-pw-team-error{color:#ff969e}\n.dsh-pw-team-error-text{flex:1;min-width:0;overflow-wrap:anywhere}\n.dsh-pw-team-retry{flex:none;padding:1px 6px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;font-size:12px;line-height:17px;font-weight:600;cursor:pointer;outline:none}\n.dsh-pw-team-retry:hover:not(:disabled){background:rgba(180,55,72,.09)}\n.dsh-pw-team-retry:focus-visible{box-shadow:0 0 0 2px var(--pw-focus)}\n.dsh-pw-team-retry:disabled{opacity:.5;cursor:default}\n.dsh-pw-team-backdrop{position:fixed;inset:0;z-index:2147482999;background:rgba(18,22,34,.16)}\nbody[data-ds-dark-theme] .dsh-pw-team-backdrop{background:rgba(0,0,0,.32)}\n/* Disabling mid-conversation is a warning, not a routine picker step. It takes\n   the picker's own place so the conversation and its native modals stay untouched. */\n.dsh-pw-card--team-confirm{display:flex;flex-direction:column;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);padding:0;overflow:hidden}\n.dsh-pw-team-confirm{display:flex;flex:1 1 auto;flex-direction:column;min-width:0;min-height:0}\n.dsh-pw-team-confirm-scroll{display:flex;flex:1 1 auto;flex-direction:column;min-width:0;min-height:0;padding:24px 24px 0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}\n.dsh-pw-team-confirm-head{display:flex;align-items:center;gap:12px;margin-bottom:13px}\n.dsh-pw-team-confirm-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:12px;background:var(--pw-team-warn-bg);color:var(--pw-team-warn)}\n.dsh-pw-team-confirm-icon svg{display:block;width:22px;height:22px}\n.dsh-pw-team-confirm-title{flex:1;min-width:0;font-size:16px;line-height:24px;font-weight:600;letter-spacing:-.01em;color:var(--pw-text)}\n.dsh-pw-team-confirm-desc{margin:0;font-size:13px;line-height:20px;font-weight:400;color:var(--pw-text)}\n.dsh-pw-team-confirm-warning{margin:11px 0 0;padding:10px 12px;border:1px solid rgba(180,121,30,.16);border-radius:11px;background:var(--pw-team-warn-bg);font-size:12px;line-height:18px;font-weight:400;color:var(--pw-team-warn)}\nbody[data-ds-dark-theme] .dsh-pw-team-confirm-warning{border-color:rgba(240,189,109,.17)}\n.dsh-pw-team-confirm-error{margin-top:10px;font-size:12px;line-height:18px;overflow-wrap:anywhere;color:#b43748}\nbody[data-ds-dark-theme] .dsh-pw-team-confirm-error{color:#ff969e}\n.dsh-pw-team-confirm-actions{display:flex;flex:none;align-items:center;justify-content:flex-end;gap:8px;margin-top:20px;padding:0 24px 22px}\n.dsh-pw-team-confirm-btn{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 15px;border:1px solid transparent;border-radius:999px;font:inherit;font-size:12.5px;line-height:18px;font-weight:500;white-space:nowrap;cursor:pointer;outline:none}\n.dsh-pw-team-confirm-btn.is-cancel{border-color:var(--pw-team-cancel-border);background:var(--pw-team-cancel-bg);color:var(--pw-text)}\n.dsh-pw-team-confirm-btn.is-cancel:hover:not(:disabled){background:var(--pw-team-cancel-hover)}\n.dsh-pw-team-confirm-btn.is-danger{border-color:transparent;background:var(--pw-team-danger);color:var(--pw-team-danger-fg)}\n.dsh-pw-team-confirm-btn.is-danger:hover:not(:disabled){background:var(--pw-team-danger-hover)}\n.dsh-pw-team-confirm-btn:focus-visible{box-shadow:0 0 0 2px var(--pw-surface),0 0 0 4px var(--pw-focus)}\n.dsh-pw-team-confirm-btn:disabled{opacity:.5;cursor:default}\n\n/* Motion polish — restrained, interruptible transitions for every picker surface. */\n@property --pw-fill-a{syntax:\"<color>\";inherits:true;initial-value:#0069cc}\n@property --pw-fill-b{syntax:\"<color>\";inherits:true;initial-value:#0069cc}\n@property --pw-fill-c{syntax:\"<color>\";inherits:true;initial-value:#0069cc}\n/* The single animated geometry source: knob centre = fill reveal boundary. */\n@property --pw-progress{syntax:\"<number>\";inherits:true;initial-value:0}\n\n/* Card: rise from the real trigger anchor; a quicker, accelerating dismissal. */\n.dsh-pw-card{--pw-fill-a:#0069cc;--pw-fill-b:#0069cc;--pw-fill-c:#0069cc;--pw-fill-mid:50%;--pw-out:cubic-bezier(.16,1,.3,1);--pw-glide:cubic-bezier(.22,.8,.28,1);--pw-soft:cubic-bezier(.2,.8,.2,1);transform-origin:var(--pw-origin-x,50%) var(--pw-origin-y,100%);animation:dsh-pw-rise-in .56s cubic-bezier(.2,.82,.25,1) both}\n.dsh-pw-card[data-exit=\"true\"]{animation:dsh-pw-recede-out .26s cubic-bezier(.4,0,.2,1) both;pointer-events:none}\n@keyframes dsh-pw-rise-in{from{opacity:0;transform:translate3d(0,13px,0) scale(.93)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}\n@keyframes dsh-pw-recede-out{from{opacity:1;transform:translate3d(0,0,0) scale(1)}to{opacity:0;transform:translate3d(0,5px,0) scale(.965)}}\n\n/* One directional content transition per navigation; the first open relies on the card spring alone. */\n.dsh-pw-view[data-nav=\"true\"]{animation:dsh-pw-view-forward .38s var(--pw-out) both}\n.dsh-pw-view--power[data-nav=\"true\"]{animation-name:dsh-pw-view-back}\n@keyframes dsh-pw-view-forward{from{opacity:0;transform:translate3d(14px,0,0)}to{opacity:1;transform:translate3d(0,0,0)}}\n@keyframes dsh-pw-view-back{from{opacity:0;transform:translate3d(-10px,0,0)}to{opacity:1;transform:translate3d(0,0,0)}}\n\n/* Trigger: tactile press, rotating disclosure chevron, and a soft entrance for new labels. */\n.dsh-pw-chip{transition:background-color .24s ease,color .24s ease,transform .26s var(--pw-out)}\n.dsh-pw-chip:active:not(:disabled){transform:scale(.965)}\n.dsh-pw-chev{transition:transform .44s var(--pw-out)}\n.dsh-pw-chip[aria-expanded=\"true\"] .dsh-pw-chev{transform:rotate(180deg)}\n.dsh-pw-text-enter{display:inline-block;animation:dsh-pw-label-enter .38s var(--pw-out) both}\n@keyframes dsh-pw-label-enter{from{opacity:0;transform:translate3d(0,4px,0)}to{opacity:1;transform:translate3d(0,0,0)}}\n\n/* Strength title: all option labels remain mounted as a centred vertical dial. */\n.dsh-pw-title-idle{display:block;height:30px;min-width:1px;transform:translate3d(0,0,0);transition:opacity .24s ease .045s,transform .46s var(--pw-out)}\n.dsh-pw-title-persistent{top:-1px;transform:translate3d(-50%,8px,0) scale(.97);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .48s var(--pw-out)}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-title-idle{opacity:0;transform:translate3d(0,-8px,0) scale(.985);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .46s var(--pw-out)}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-title-persistent{opacity:1;transform:translate3d(-50%,0,0) scale(1);transition:opacity .24s ease .045s,transform .48s var(--pw-out)}\n.dsh-pw-title-option{position:absolute;left:50%;top:0;display:block;white-space:nowrap;pointer-events:none;z-index:1;opacity:0;transform:translate3d(-50%,calc(var(--pw-option-offset,1) * 11px),0) scale(.985);transition:transform .48s var(--pw-out),opacity .13s cubic-bezier(.4,0,1,1);will-change:transform,opacity}\n.dsh-pw-title-option.is-before{--pw-option-offset:-1}\n.dsh-pw-title-option.is-after{--pw-option-offset:1}\n.dsh-pw-title-option.is-active{z-index:2;opacity:1;transform:translate3d(-50%,0,0) scale(1);transition:transform .48s var(--pw-out),opacity .24s ease .045s}\n.dsh-pw-title-option[data-tier=\"standard\"]{color:#0069cc}\n.dsh-pw-title-option[data-tier=\"max\"]{color:#657de7}\n.dsh-pw-title-option[data-tier=\"ultra\"]{color:#704bd7}\nbody[data-ds-dark-theme] .dsh-pw-title-option[data-tier=\"standard\"]{color:#8ea9ff}\nbody[data-ds-dark-theme] .dsh-pw-title-option[data-tier=\"max\"]{color:#98a9ff}\nbody[data-ds-dark-theme] .dsh-pw-title-option[data-tier=\"ultra\"]{color:#a064ff}\n.dsh-pw-title-option.is-swap{opacity:1;animation:dsh-pw-title-swap .46s var(--pw-out) both}\n@keyframes dsh-pw-title-swap{from{opacity:0;transform:translate3d(-50%,7px,0) scale(.985)}to{opacity:1;transform:translate3d(-50%,0,0) scale(1)}}\n\n/* Subtitle: model and transient notice cross through each other instead of blinking. */\n.dsh-pw-sub{transition:color .36s ease}\n.dsh-pw-sub-warning{transform:translate3d(-50%,7px,0) scale(.985);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .48s var(--pw-out)}\n.dsh-pw-sub.is-warning .dsh-pw-sub-warning{transform:translate3d(-50%,0,0) scale(1);transition:opacity .24s ease .035s,transform .48s var(--pw-out)}\n.dsh-pw-modelbtn{opacity:1;transform:translate3d(0,0,0);transition:opacity .24s ease .035s,transform .48s var(--pw-out),color .22s ease}\n.dsh-pw-sub.is-warning .dsh-pw-modelbtn{opacity:0;transform:translate3d(0,-7px,0);transition:opacity .13s cubic-bezier(.4,0,1,1),transform .48s var(--pw-out),color .22s ease}\n.dsh-pw-subchev{transition:transform .36s var(--pw-out)}\n.dsh-pw-modelbtn:hover:not(:disabled) .dsh-pw-subchev{transform:translate3d(2px,0,0)}\n\n/* Fluid fill: typed color channels interpolate the gradient itself as the tier changes. */\n.dsh-pw-card[data-tier=\"max\"]:not([data-persistent=\"true\"]){--pw-fill-a:#0574e8;--pw-fill-b:#3379ed;--pw-fill-c:#7369ec;--pw-fill-mid:48%}\n.dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]){--pw-fill-a:#5c98ff;--pw-fill-b:#795ffa;--pw-fill-c:#8a5af3}\n.dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"max\"]{--pw-fill-a:#0574e8;--pw-fill-b:#3379ed;--pw-fill-c:#7369ec;--pw-fill-mid:48%}\n.dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"ultra\"]{--pw-fill-a:#5c98ff;--pw-fill-b:#795ffa;--pw-fill-c:#8a5af3}\nbody[data-ds-dark-theme] .dsh-pw-card{--pw-fill-a:#2a7af5;--pw-fill-b:#357df3;--pw-fill-c:#3f7ff1;--pw-fill-mid:50%}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"max\"]:not([data-persistent=\"true\"]){--pw-fill-a:#056bf5;--pw-fill-b:#456cf9;--pw-fill-c:#8964f3;--pw-fill-mid:48%}\nbody[data-ds-dark-theme] .dsh-pw-card[data-tier=\"ultra\"]:not([data-persistent=\"true\"]){--pw-fill-a:#5c8cff;--pw-fill-b:#7869ff;--pw-fill-c:#9356ff;--pw-fill-mid:48%}\nbody[data-ds-dark-theme] .dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"max\"]{--pw-fill-a:#056bf5;--pw-fill-b:#456cf9;--pw-fill-c:#8964f3;--pw-fill-mid:48%}\nbody[data-ds-dark-theme] .dsh-pw-card[data-persistent=\"true\"][data-idle-tier=\"ultra\"]{--pw-fill-a:#5c8cff;--pw-fill-b:#7869ff;--pw-fill-c:#9356ff;--pw-fill-mid:48%}\n.dsh-pw-row{transition:gap .46s var(--pw-out)}\n.dsh-pw-track{transition:--pw-progress .46s var(--pw-out),width .46s var(--pw-out),background-color .36s ease,box-shadow .42s ease}\n.dsh-pw-fill{width:100%;background:linear-gradient(90deg,var(--pw-fill-a) 0%,var(--pw-fill-b) var(--pw-fill-mid),var(--pw-fill-c) 100%);clip-path:inset(0 calc((1 - var(--pw-progress,0)) * (100% - 52px) + 26px) 0 0);transition:opacity .16s ease,--pw-fill-a .42s ease,--pw-fill-b .42s ease,--pw-fill-c .42s ease}\n.dsh-pw-card[data-persistent=\"true\"] .dsh-pw-fill{clip-path:inset(0)!important;opacity:1!important}\n.dsh-pw-fill::after{transition:opacity .36s ease}\n.dsh-pw-knob{left:calc(26px + (100% - 52px) * var(--pw-progress,0));transition:opacity .24s ease,transform .38s var(--pw-out),box-shadow .32s ease}\n.dsh-pw-card:not([data-persistent=\"true\"]) .dsh-pw-track:active:not([aria-disabled=\"true\"]) .dsh-pw-knob{transform:scale(1.045);box-shadow:0 0 0 1px var(--pw-knob-border),0 3px 11px rgba(0,0,0,.17),0 0 0 6px rgba(0,110,220,.075)}\n/* Dragging retargets the shared progress faster; both derived edges move together. */\n.dsh-pw-track[data-dragging=\"true\"]{transition:--pw-progress .25s cubic-bezier(.22,.8,.28,1),width .46s var(--pw-out),background-color .36s ease,box-shadow .42s ease}\n.dsh-pw-track[data-dragging=\"true\"] .dsh-pw-fill{transition:opacity .16s ease,--pw-fill-a .32s ease,--pw-fill-b .32s ease,--pw-fill-c .32s ease}\n.dsh-pw-track[data-dragging=\"true\"] .dsh-pw-knob{transition:opacity .16s ease,transform .2s ease,box-shadow .2s ease}\n.dsh-pw-dots{transition:opacity .32s ease}\n.dsh-pw-dot{transition:background-color .32s ease}\n.dsh-pw-dot.is-on{animation:dsh-pw-dot-on .38s var(--pw-out) both;animation-delay:calc(var(--pw-dot-index,0) * 18ms)}\n@keyframes dsh-pw-dot-on{from{transform:scale(.7);opacity:.6}to{transform:scale(1);opacity:1}}\n.dsh-pw-field{animation:dsh-pw-field-in .44s ease-out both}\n@keyframes dsh-pw-field-in{from{opacity:0}to{opacity:1}}\n.dsh-pw-dragtip{left:calc(26px + (100% - 52px) * var(--pw-progress,0));animation:dsh-pw-dragtip-in .24s var(--pw-out) both}\n@keyframes dsh-pw-dragtip-in{from{opacity:0;transform:translate3d(-50%,4px,0) scale(.9)}to{opacity:1;transform:translate3d(-50%,0,0) scale(1)}}\n\n/* Controls answer hover and press without shifting the settled official geometry. */\n.dsh-pw-bolt{transition:background-color .26s ease,color .26s ease,box-shadow .42s ease,transform .28s var(--pw-out),left .42s var(--pw-out),width .42s var(--pw-out),height .42s var(--pw-out),border-radius .42s var(--pw-out)}\n.dsh-pw-bolt:active:not(:disabled){transform:translateY(-50%) scale(.88)}\n.dsh-pw-bolt svg{transition:width .42s var(--pw-out),height .42s var(--pw-out)}\n.dsh-pw-reset{transition:background-color .24s ease,color .24s ease,transform .28s var(--pw-out)}\n.dsh-pw-reset:active:not(:disabled){transform:translateY(-50%) scale(.88)}\n.dsh-pw-reset svg{transition:transform .44s var(--pw-out)}\n.dsh-pw-reset:hover:not(:disabled) svg{transform:rotate(-24deg)}\n.dsh-pw-inf{transition:background-color .34s ease,color .34s ease,box-shadow .38s ease,transform .34s var(--pw-out),opacity .22s ease}\n.dsh-pw-inf:active:not(:disabled){transform:translateY(-50%) scale(.93)}\n.dsh-pw-inf svg{transition:transform .48s var(--pw-out)}\n.dsh-pw-inf[data-active=\"true\"] svg{transform:rotate(180deg)}\n.dsh-pw-inf[data-tip]::after{transform:translate3d(-50%,4px,0) scale(.96);transition:opacity .18s ease,transform .32s var(--pw-out),visibility .18s}\n.dsh-pw-inf[data-tip]:hover::after,.dsh-pw-inf[data-tip]:focus-visible::after{transform:translate3d(-50%,0,0) scale(1)}\n.dsh-pw-micon{transition:background-color .22s ease,color .22s ease,transform .26s var(--pw-out)}\n.dsh-pw-micon:active:not(:disabled){transform:scale(.9)}\n.dsh-pw-mrow{transition:background-color .22s ease,color .22s ease,transform .24s var(--pw-out)}\n.dsh-pw-mrow:active:not(:disabled){transform:scale(.985)}\n.dsh-pw-soft-enter{animation:dsh-pw-soft-in .34s var(--pw-out) both}\n@keyframes dsh-pw-soft-in{from{opacity:0;transform:translate3d(0,-4px,0)}to{opacity:1;transform:translate3d(0,0,0)}}\n.dsh-pw-mode-btn{transition:background-color .18s ease,color .18s ease,border-color .18s ease,transform .2s var(--pw-out)}\n.dsh-pw-mode-btn:active:not(:disabled){transform:scale(.97)}\n/* Agent Teams: a short thumb slide makes the state change legible; no idle motion. */\n.dsh-pw-team{transition:background-color .2s ease,border-color .2s ease,box-shadow .2s ease,transform .2s var(--pw-out)}\n.dsh-pw-team:active:not(:disabled){transform:scale(.996)}\n.dsh-pw-team-icon,.dsh-pw-team-switch{transition:background-color .2s ease,color .2s ease,opacity .18s ease}\n.dsh-pw-team-thumb{transition:transform .2s cubic-bezier(.22,.8,.28,1)}\n.dsh-pw-team-error,.dsh-pw-team-confirm-error{animation:dsh-pw-soft-in .3s var(--pw-out) both}\n.dsh-pw-team-confirm-btn{transition:background-color .18s ease,color .18s ease,border-color .18s ease,transform .18s var(--pw-out)}\n.dsh-pw-team-confirm-btn:active:not(:disabled){transform:scale(.97)}\n"
    const ALL_CSS = CSS + CSS_EXTRA + POWER_CSS

    function ensureStyle() {
      if (typeof document === 'undefined' || !document.head) return null
      let style = document.getElementById(STYLE_ID)
      if (!style) {
        style = document.createElement('style')
        style.id = STYLE_ID
        document.head.appendChild(style)
      }
      if (style.textContent !== ALL_CSS) style.textContent = ALL_CSS
      return style
    }

    function formatDuration(ms) {
      const total = Math.max(0, Math.floor(Number(ms) / 1000))
      if (!Number.isFinite(total)) return '0:00'
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60
      const tail = String(minutes % 60).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
      return hours > 0 ? String(hours) + ':' + tail : String(minutes) + ':' + String(seconds).padStart(2, '0')
    }

    function localTime(ts) {
      if (!Number.isFinite(ts)) return ''
      try { return new Date(ts).toLocaleString() } catch (error) { return String(ts) }
    }

    function shortPath(path) {
      const text = String(path || '')
      const pieces = text.split(/[\\/]+/).filter(Boolean)
      if (pieces.length <= 2) return pieces.join('/')
      return '…/' + pieces.slice(-2).join('/')
    }

    // ---- per-session state store -------------------------------------------

    const stores = new Map()

    function createStore(sessionId) {
      let snapshot = { status: 'loading', state: null, busy: false, error: null }
      const listeners = new Set()
      let timer = null
      let inFlight = false
      let busy = false
      let generation = 0

      const emit = () => { for (const listener of Array.from(listeners)) listener() }
      const setSnapshot = (patch) => { snapshot = { ...snapshot, ...patch }; emit() }

      async function request(path, init) {
        const response = await fetch(API + path, init)
        let payload = null
        try { payload = await response.json() } catch (error) {}
        if (!response.ok || !payload || payload.ok !== true) {
          const message = payload && typeof payload.error === 'string' ? payload.error : ('HTTP ' + response.status)
          throw new Error(message)
        }
        return payload
      }

      async function refresh() {
        if (inFlight || busy) return
        inFlight = true
        const ticket = generation
        try {
          const payload = await request('/status?sessionId=' + encodeURIComponent(sessionId), {
            method: 'GET',
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          if (ticket === generation) setSnapshot({ status: 'ready', state: payload.state, error: null })
        } catch (error) {
          if (ticket === generation) setSnapshot({ status: 'unavailable' })
        } finally {
          inFlight = false
        }
      }

      async function post(path, body, requestKind) {
        if (busy) return false
        busy = true
        generation += 1
        setSnapshot({ busy: true, error: null })
        try {
          const payload = await request(path, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-persistent-mode': requestKind },
            body: JSON.stringify(body),
          })
          setSnapshot({ status: 'ready', state: payload.state, busy: false, error: null })
          return true
        } catch (error) {
          setSnapshot({ busy: false, error: messageOf(error) })
          return false
        } finally {
          busy = false
        }
      }

      function start() {
        if (timer !== null) return
        void refresh()
        timer = setInterval(() => { void refresh() }, POLL_MS)
      }

      function stop() {
        if (timer !== null) { clearInterval(timer); timer = null }
      }

      return {
        getSnapshot() { return snapshot },
        subscribe(listener) {
          listeners.add(listener)
          if (listeners.size === 1) start()
          return () => {
            listeners.delete(listener)
            if (listeners.size === 0) stop()
          }
        },
        toggle() {
          const enabled = snapshot.state ? snapshot.state.enabled === true : false
          return post('/toggle', { sessionId, enabled: !enabled }, 'toggle')
        },
        action(name, extra) {
          const body = Object.assign({ sessionId, action: name }, extra || {})
          return post('/action', body, 'action')
        },
      }
    }

    function storeFor(sessionId) {
      let store = stores.get(sessionId)
      if (!store) { store = createStore(sessionId); stores.set(sessionId, store) }
      return store
    }

    function useSessionStore(sessionId) {
      const store = storeFor(sessionId)
      const subscribe = React.useCallback((notify) => store.subscribe(notify), [store])
      const getSnapshot = React.useCallback(() => store.getSnapshot(), [store])
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
      return { store, snapshot }
    }

    function useLocaleSubscription(locale) {
      const subscribe = React.useCallback((notify) => (locale && typeof locale.subscribe === 'function' ? locale.subscribe(notify) : function () {}), [locale])
      const getSnapshot = React.useCallback(() => (locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null), [locale])
      React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    }

    function useSecondTick(enabled) {
      const setTick = React.useState(0)[1]
      React.useEffect(() => {
        if (!enabled) return undefined
        const id = setInterval(() => { setTick((value) => (value + 1) % 1000000) }, 1000)
        return () => clearInterval(id)
      }, [enabled])
    }

    function InfinityMark() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z' }),
      )
    }

    function phaseLabel(t, phase) {
      const key = 'phase.' + (phase || 'off')
      const value = t(key)
      return value === key ? String(phase || 'off') : value
    }

    function restCondition(rest, now, t) {
      const parts = []
      if (rest && rest.waitForUser) parts.push(t('rest.waitForUser'))
      if (rest && rest.file) {
        const mode = rest.file.mode
        const key = 'rest.file.' + mode
        const template = t(key, { path: shortPath(rest.file.path) })
        parts.push(template === key ? String(rest.file.path) : template)
      }
      if (rest && Number.isFinite(rest.wakeAt)) parts.push(t('rest.wakeAt', { time: formatDuration(rest.wakeAt - now) }))
      return parts.length > 0 ? parts.join(t('condition.or')) : t('condition.unknown')
    }

    // ---- model menu switch ------------------------------------------------

    function PersistentMenuRow(props) {
      const sessionId = props.pmSessionId || props.sessionId
      const t = props.pmTranslate || fallbackTranslator()
      useLocaleSubscription(props.pmLocale)
      const { store, snapshot } = useSessionStore(sessionId)
      const state = snapshot.state
      const enabled = !!state && state.enabled === true
      const phase = state ? state.phase : 'off'
      const busy = snapshot.busy === true
      const label = phaseLabel(t, phase)
      const reportFailure = typeof props.reportFailure === 'function' ? props.reportFailure : null

      const onClick = () => {
        if (busy) return
        void store.toggle().then((ok) => {
          if (ok) return
          const after = store.getSnapshot()
          if (reportFailure && after.error) reportFailure(t('error.action', { message: after.error }))
        })
      }

      return h('button', {
        type: 'button',
        role: 'switch',
        className: 'dsh-pm-row',
        'aria-checked': enabled ? 'true' : 'false',
        'aria-label': t('menu.aria', { phase: label }),
        'aria-busy': busy ? 'true' : undefined,
        'aria-disabled': busy ? 'true' : undefined,
        'data-enabled': enabled ? 'true' : 'false',
        'data-phase': phase,
        title: t('menu.title', { phase: label }),
        onClick: onClick,
      },
        h('span', { className: 'dsh-pm-glyph' }, h(InfinityMark)),
        h('span', { className: 'dsh-pm-name' }, t('menu.label')),
        h('span', { className: 'dsh-pm-pill' }, label),
        h('span', { className: 'dsh-pm-switch', 'aria-hidden': 'true' }),
      )
    }



    function effortChoices(reasoning, providerId) {
      if (!reasoning || !Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0) return []
      const hideOff = HIDDEN_PROVIDERS.indexOf(providerId) >= 0
      const choices = []
      if (reasoning.defaultEffort === undefined) choices.push({ effort: undefined, label: undefined })
      for (const level of reasoning.efforts) {
        if (hideOff && level.id === 'off' && level.id !== reasoning.defaultEffort) continue
        choices.push({ effort: level.id, label: level.name })
      }
      return choices
    }

    function foldNativeEffort(rowRef, enabled) {
      React.useEffect(() => {
        if (!enabled) return undefined
        const row = rowRef.current
        if (!row || typeof row.closest !== 'function') return undefined
        const menu = row.closest('[data-model-menu]')
        if (!menu) return undefined
        let hidden = null
        const restore = (element) => {
          if (!element) return
          element.style.removeProperty('display')
          if (element.getAttribute('style') === '') element.removeAttribute('style')
          element.removeAttribute('aria-hidden')
          element.removeAttribute(FOLD_ATTR)
          element.disabled = false
        }
        const fold = () => {
          const nativeRows = []
          for (let index = 0; index < menu.children.length; index += 1) {
            const child = menu.children[index]
            if (child.tagName === 'BUTTON' && child.getAttribute('role') === 'menuitem') nativeRows.push(child)
          }
          if (nativeRows.length !== 2) {
            if (hidden && !menu.contains(hidden)) hidden = null
            return
          }
          const target = nativeRows[1]
          if (target === row) return
          if (hidden && hidden !== target) restore(hidden)
          hidden = target
          if (target.style.getPropertyValue('display') !== 'none') target.style.setProperty('display', 'none', 'important')
          if (!target.disabled) target.disabled = true
          if (target.getAttribute('aria-hidden') !== 'true') target.setAttribute('aria-hidden', 'true')
          if (target.getAttribute(FOLD_ATTR) !== 'true') target.setAttribute(FOLD_ATTR, 'true')
        }
        fold()
        const observer = new MutationObserver(fold)
        observer.observe(menu, { childList: true, subtree: true, attributes: true, attributeFilter: ['role', 'style', 'disabled'] })
        return () => { observer.disconnect(); restore(hidden) }
      }, [enabled])
    }


    const FOLD_ATTR = 'data-dsh-effort-slider-folded'
    const HIDDEN_PROVIDERS = ['deepseek-account', 'deepseek-official']
    const EFFORT_EMPTY = { current: null, groups: [], failures: [], routable: null, status: 'idle', pending: null, error: null }
    const SETTINGS_FALLBACK = { deadlineHours: 24, maxGoalRounds: 512, restPollSeconds: 30, effortSlider: true, motion: 'auto', sound: false }
    let preferencesStore = null
    let tickAudio = null

    function playEffortTick(level, total) {
      try {
        if (typeof window === 'undefined') return
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        if (!tickAudio) tickAudio = new Ctx()
        if (tickAudio.state === 'suspended') void tickAudio.resume()
        const now = tickAudio.currentTime
        const osc = tickAudio.createOscillator()
        const gain = tickAudio.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(440 + Math.round((level / Math.max(1, total - 1)) * 260), now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime(0.025, now + 0.008)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
        osc.connect(gain)
        gain.connect(tickAudio.destination)
        osc.start(now)
        osc.stop(now + 0.065)
      } catch (error) {}
    }

    function useShownLocale(locale) {
      const subscribe = React.useCallback(function (notify) {
        return locale && typeof locale.subscribe === 'function' ? locale.subscribe(notify) : function () {}
      }, [locale])
      const read = React.useCallback(function () {
        return locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null
      }, [locale])
      React.useSyncExternalStore(subscribe, read)
    }

    function getPreferencesStore() {
      if (preferencesStore) return preferencesStore
      let snapshot = { status: 'loading', settings: null, busy: false, error: null, savedAt: null }
      const listeners = new Set()
      let loadPromise = null
      function set(patch) {
        snapshot = Object.assign({}, snapshot, patch)
        for (const listener of Array.from(listeners)) listener()
      }
      async function payloadOf(response) {
        let payload = null
        try { payload = await response.json() } catch (error) {}
        if (!response.ok || !payload || payload.ok !== true || !payload.settings) {
          throw new Error(payload && typeof payload.error === 'string' ? payload.error : 'HTTP ' + response.status)
        }
        return payload.settings
      }
      function reload() {
        if (loadPromise) return loadPromise
        set({ status: 'loading', error: null })
        loadPromise = (async function () {
          try {
            const response = await fetch(API + '/settings', { headers: { accept: 'application/json' }, cache: 'no-store' })
            const settings = await payloadOf(response)
            set({ status: 'ready', settings: settings, error: null })
          } catch (error) {
            set({ status: 'unavailable', error: messageOf(error) })
          } finally {
            loadPromise = null
          }
        })()
        return loadPromise
      }
      async function send(payload) {
        const response = await fetch(API + '/settings', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-persistent-mode': 'settings' },
          body: JSON.stringify(payload),
        })
        return payloadOf(response)
      }
      async function save(next) {
        if (snapshot.busy) return false
        set({ busy: true, error: null })
        try {
          const settings = await send({ settings: next })
          set({ busy: false, status: 'ready', settings: settings, error: null, savedAt: Date.now() })
          return true
        } catch (error) {
          set({ busy: false, error: messageOf(error) })
          return false
        }
      }
      async function reset() {
        if (snapshot.busy) return false
        set({ busy: true, error: null })
        try {
          const settings = await send({ reset: true })
          set({ busy: false, status: 'ready', settings: settings, error: null, savedAt: Date.now() })
          return true
        } catch (error) {
          set({ busy: false, error: messageOf(error) })
          return false
        }
      }
      function subscribe(listener) {
        listeners.add(listener)
        if (listeners.size === 1 && snapshot.status === 'loading') void reload()
        return function () { listeners.delete(listener) }
      }
      preferencesStore = { getSnapshot: function () { return snapshot }, subscribe: subscribe, save: save, reset: reset, reload: reload }
      return preferencesStore
    }

    function usePreferencesState() {
      const store = getPreferencesStore()
      const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
      return { store: store, snapshot: snapshot }
    }

    function effortOptionLabel(option, t) {
      if (option.effort === undefined) return t('effort.default')
      if (option.label) return option.label
      const key = 'effort.value.' + String(option.effort)
      const translated = t(key)
      return translated === key ? String(option.effort) : translated
    }

    function CodexEffortSlider(props) {
      const t = props.pmTranslate
      const directory = typeof props.pmDirectoryFor === 'function' ? props.pmDirectoryFor(props.pmSessionId) : null
      const directoryStore = directory ? directory.store : null
      const locked = props.locked === true
      const reportFailure = typeof props.reportFailure === 'function' ? props.reportFailure : function () {}
      const rowRef = React.useRef(null)
      const trackRef = React.useRef(null)
      const pointerRef = React.useRef(null)
      const [preview, setPreview] = React.useState(null)
      const [dragging, setDragging] = React.useState(false)
      const [hovered, setHovered] = React.useState(false)
      const subscribeDirectory = React.useCallback(function (notify) { return directoryStore ? directoryStore.subscribe(notify) : function () {} }, [directoryStore])
      const readDirectory = React.useCallback(function () { return directoryStore ? directoryStore.getSnapshot() : EFFORT_EMPTY }, [directoryStore])
      const state = React.useSyncExternalStore(subscribeDirectory, readDirectory)
      useShownLocale(props.pmLocale)
      const current = state.current
      const providerId = current ? current.provider : ''
      const modelId = current ? current.model : ''
      const model = React.useMemo(function () {
        if (!current) return undefined
        const groups = state.groups || []
        for (const group of groups) {
          if (group.id !== providerId) continue
          const models = group.models || []
          for (const entry of models) if (entry.id === modelId) return entry
        }
        return undefined
      }, [state.groups, current, providerId, modelId])
      const reasoning = model ? model.reasoning : undefined
      const options = React.useMemo(function () { return effortChoices(reasoning, providerId) }, [reasoning, providerId])
      const effective = current && current.reasoningEffort !== undefined ? current.reasoningEffort : (reasoning ? reasoning.defaultEffort : undefined)
      let currentIndex = -1
      for (let index = 0; index < options.length; index += 1) {
        if (options[index].effort === effective) { currentIndex = index; break }
      }
      const pending = state.pending !== null && state.pending !== undefined
      const busy = pending || locked
      foldNativeEffort(rowRef, options.length >= 2)

      React.useEffect(function () {
        pointerRef.current = null
        setPreview(null)
        setDragging(false)
        setHovered(false)
      }, [providerId, modelId, effective])

      function indexAt(clientX) {
        const track = trackRef.current
        if (!track || options.length < 2) return 0
        const rect = track.getBoundingClientRect()
        if (!rect || rect.width <= 0) return 0
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
        return Math.round(ratio * (options.length - 1))
      }

      function commit(index) {
        if (busy || !current || index < 0 || index >= options.length) return
        const choice = options[index]
        if (choice.effort === effective) { setPreview(null); return }
        const payload = choice.effort === undefined
          ? { provider: current.provider, model: current.model }
          : { provider: current.provider, model: current.model, reasoningEffort: choice.effort }
        let outcome
        try {
          outcome = directory.select(payload)
        } catch (error) {
          setPreview(null)
          reportFailure(t('effort.error', { message: messageOf(error) }))
          return
        }
        if (props.pmSound === true) playEffortTick(index, options.length)
        Promise.resolve(outcome).then(function (result) {
          if (result && result.ok === false) {
            setPreview(null)
            reportFailure(t('effort.error', { message: messageOf(result.error) }))
          } else {
            setPreview(null)
          }
        }).catch(function (error) {
          setPreview(null)
          reportFailure(t('effort.error', { message: messageOf(error) }))
        })
      }

      function onPointerDown(event) {
        if (busy) return
        if (typeof event.button === 'number' && event.button !== 0) return
        if (!trackRef.current) return
        event.preventDefault()
        const index = indexAt(event.clientX)
        pointerRef.current = { startX: event.clientX, index: index, dragging: false, pointerId: event.pointerId }
        setPreview(index)
        setDragging(false)
        try { event.currentTarget.focus({ preventScroll: true }) } catch (error) {}
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch (error) {}
      }

      function onPointerMove(event) {
        const track = trackRef.current
        if (!pointerRef.current) {
          if (event.pointerType === 'mouse' && track) {
            const rect = track.getBoundingClientRect()
            const ratio = Math.max(0, currentIndex) / Math.max(1, options.length - 1)
            const thumbX = rect.left + 8 + (rect.width - 16) * ratio
            setHovered(Math.abs(event.clientX - thumbX) <= rect.height / 2)
          }
          return
        }
        const pointer = pointerRef.current
        if (!pointer.dragging && Math.abs(event.clientX - pointer.startX) >= 3) {
          pointer.dragging = true
          setDragging(true)
        }
        if (!pointer.dragging) return
        const next = indexAt(event.clientX)
        if (next !== pointer.index) { pointer.index = next; setPreview(next) }
      }

      function onPointerUp(event) {
        const pointer = pointerRef.current
        if (!pointer) return
        pointerRef.current = null
        setDragging(false)
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch (error) {}
        commit(pointer.index)
      }

      function onPointerCancel() {
        pointerRef.current = null
        setDragging(false)
        setPreview(null)
      }

      function onKeyDown(event) {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.nativeEvent && event.nativeEvent.isComposing) return
        const key = event.key
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return
        event.preventDefault()
        event.stopPropagation()
        if (busy) return
        const from = currentIndex < 0 ? 0 : currentIndex
        let next = from
        if (key === 'ArrowRight') next = Math.min(options.length - 1, from + 1)
        else if (key === 'ArrowLeft') next = Math.max(0, from - 1)
        else if (key === 'Home') next = 0
        else next = options.length - 1
        if (next !== from) commit(next)
      }

      if (!directoryStore || !current) return null
      if (!model || !reasoning || options.length < 2) return null
      const activeIndex = preview !== null ? Math.min(preview, options.length - 1) : Math.max(0, currentIndex)
      const activeOption = options[activeIndex]
      const label = effortOptionLabel(activeOption, t)
      const fillPercent = (activeIndex / Math.max(options.length - 1, 1)) * 100
      const fillFraction = fillPercent / 100
      const fillWidth = 'calc(' + fillPercent + '% + ' + (16 - (16 * fillPercent) / 100) + 'px)'
      const glow = 'color-mix(in srgb, #3b82f6 ' + (100 - fillPercent) + '%, #8b5cf6)'
      const aria = t('effort.aria', { value: label })
      const rungs = options.map(function (option, index) {
        return h('span', { key: 'rung-' + index, className: 'dsh-cm-rung' + (index <= activeIndex ? ' is-on' : ''), 'data-reasoning-slider-rung': 'true' })
      })
      return h('button', {
        ref: rowRef, type: 'button', role: 'menuitem', className: 'dsh-cm-slider',
        'data-dsh-cm-slider': 'true', 'data-motion': props.pmMotion || 'auto',
        'data-dragging': dragging ? 'true' : 'false',
        'aria-label': aria, title: aria,
        'aria-disabled': busy ? 'true' : undefined, 'aria-busy': pending ? 'true' : undefined,
        onPointerDown: onPointerDown, onPointerMove: onPointerMove, onPointerUp: onPointerUp,
        onPointerCancel: onPointerCancel, onPointerLeave: function () { setHovered(false) },
        onKeyDown: onKeyDown, onDragStart: function (event) { event.preventDefault() },
      },
        h('span', { key: 'ends', className: 'dsh-cm-ends' },
          h('span', { key: 'faster' }, t('effort.faster')),
          h('span', { key: 'smarter' }, t('effort.smarter'))
        ),
        h('span', { key: 'track', className: 'dsh-cm-track', ref: trackRef },
          h('span', { key: 'bg', className: 'dsh-cm-track-bg' }),
          h('span', { key: 'fill', className: 'dsh-cm-fill', style: { width: fillWidth } },
            h('span', { key: 'purple', className: 'dsh-cm-fill-purple', style: { opacity: fillFraction } })
          ),
          h('span', { key: 'rungs', className: 'dsh-cm-rungs' }, rungs),
          h('span', { key: 'thumb-layer', className: 'dsh-cm-thumb-layer' },
            h('span', { key: 'anchor', className: 'dsh-cm-thumb-anchor', style: { left: fillPercent + '%' } },
              h('span', { key: 'squeeze', className: 'dsh-cm-thumb-squeeze', 'data-hovered': hovered ? 'true' : 'false' },
                h('span', { key: 'glow', className: 'dsh-cm-thumb-glow', style: { opacity: fillFraction, '--dsw-cm-glow': glow } }),
                h('span', { key: 'thumb-' + String(activeOption.effort), className: 'dsh-cm-thumb', style: { opacity: 0.84 + fillFraction * 0.16 } })
              )
            ),
            dragging ? h('span', { key: 'tooltip', className: 'dsh-cm-tooltip', style: { left: fillPercent + '%' } }, label) : null
          )
        )
      )
    }

    function CodexModePanel(props) {
      const prefs = usePreferencesState()
      const settings = prefs.snapshot.settings || SETTINGS_FALLBACK
      const children = []
      if (settings.effortSlider !== false) {
        children.push(h(CodexEffortSlider, Object.assign({}, props, { key: 'reasoning', pmMotion: settings.motion, pmSound: settings.sound })))
      }
      children.push(h(PersistentMenuRow, Object.assign({}, props, { key: 'persistent' })))
      return h('div', { className: 'dsh-cm-panel', 'data-dsh-codex-mode': 'true' }, children)
    }

    function CodexSwitch(props) {
      return h('button', {
        type: 'button', role: 'switch', className: 'dsh-cm-switch', 'aria-label': props.label || '',
        'aria-checked': props.checked ? 'true' : 'false', 'data-checked': props.checked ? 'true' : 'false',
        disabled: props.disabled === true ? true : undefined,
        onClick: function () { if (props.disabled !== true) props.onChange(!props.checked) },
      }, h('span', { className: 'dsh-cm-switch-knob' }))
    }

    function CodexNumberField(props) {
      return h('label', { className: 'dsh-cm-field' },
        h('span', { className: 'dsh-cm-field-label' }, props.label),
        h('span', { className: 'dsh-cm-inputwrap' },
          h('input', {
            type: 'number', min: props.min, max: props.max, step: props.step || 1,
            value: props.value == null ? '' : props.value, disabled: props.disabled === true ? true : undefined,
            onChange: function (event) { props.onChange(event.target.value) },
          }),
          h('span', { className: 'dsh-cm-input-unit' }, props.unit)
        ),
        h('span', { className: 'dsh-cm-field-hint' }, props.hint)
      )
    }

    function CodexSettingsSection(props) {
      const t = props.pmTranslate
      useShownLocale(props.pmLocale)
      const prefs = usePreferencesState()
      const snap = prefs.snapshot
      const [draft, setDraft] = React.useState(null)
      const [feedback, setFeedback] = React.useState(null)
      React.useEffect(function () { if (snap.settings) setDraft(snap.settings) }, [snap.settings])
      const shown = snap.settings || SETTINGS_FALLBACK
      const value = draft || shown
      const dirty = !!snap.settings && JSON.stringify(value) !== JSON.stringify(snap.settings)
      const errorMessage = feedback && feedback.kind === 'error' ? feedback.text : snap.error
      function edit(key, next) { setDraft(Object.assign({}, value, { [key]: next })); setFeedback(null) }
      function numeric(key, raw) { edit(key, raw === '' ? '' : Number(raw)) }
      async function save() {
        const keys = ['deadlineHours', 'maxGoalRounds', 'restPollSeconds']
        for (const key of keys) {
          if (value[key] === '' || !Number.isFinite(Number(value[key]))) {
            setFeedback({ kind: 'error', text: t('settings.invalidNumber') })
            return
          }
        }
        const ok = await prefs.store.save({
          deadlineHours: Number(value.deadlineHours), maxGoalRounds: Number(value.maxGoalRounds),
          restPollSeconds: Number(value.restPollSeconds), effortSlider: value.effortSlider !== false,
          motion: value.motion || 'auto', sound: value.sound === true,
        })
        if (ok) setFeedback({ kind: 'saved', text: '' })
      }
      async function reset() {
        const ok = await prefs.store.reset()
        if (ok) setFeedback({ kind: 'saved', text: '' })
      }
      if (!snap.settings && snap.status === 'loading') {
        return h('section', { className: 'dsh-cm-settings' }, h('div', { className: 'dsh-cm-settings-inner' }, h('div', { className: 'dsh-cm-empty' }, t('settings.loading'))))
      }
      if (!snap.settings) {
        return h('section', { className: 'dsh-cm-settings' }, h('div', { className: 'dsh-cm-settings-inner' },
          h('div', { className: 'dsh-cm-empty' },
            h('span', {}, snap.error || t('settings.unavailable')), ' ',
            h('button', { type: 'button', className: 'dsh-cm-btn', onClick: function () { void prefs.store.reload() } }, t('settings.retry'))
          )
        ))
      }
      const statusText = dirty ? t('settings.unsaved') : (feedback && feedback.kind === 'saved' ? t('settings.saved') : '')
      const signal = h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M4 14h4l3-8 4 14 3-6h2' }))
      const infinity = h('svg', { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z' }))
      return h('section', { className: 'dsh-cm-settings', 'data-dsh-cm-settings': 'true', 'aria-labelledby': 'dsh-cm-settings-title' },
        h('div', { className: 'dsh-cm-settings-inner' },
          h('header', { className: 'dsh-cm-hero' },
            h('div', { className: 'dsh-cm-hero-mark' }, infinity),
            h('div', { className: 'dsh-cm-hero-copy' },
              h('div', { className: 'dsh-cm-hero-eyebrow' }, 'DSH · CODEX MODE'),
              h('h1', { id: 'dsh-cm-settings-title' }, t('settings.title')),
              h('p', {}, t('settings.subtitle'))
            )
          ),
          errorMessage ? h('div', { className: 'dsh-cm-settings-alert', role: 'alert' },
            h('span', {}, errorMessage),
            feedback && feedback.kind === 'error' ? h('button', { type: 'button', className: 'dsh-cm-btn', onClick: function () { setFeedback(null) } }, '×') : null
          ) : null,
          h('section', { className: 'dsh-cm-card', 'aria-labelledby': 'dsh-cm-appearance-title' },
            h('div', { className: 'dsh-cm-card-head' },
              h('div', { className: 'dsh-cm-card-icon' }, signal),
              h('div', { className: 'dsh-cm-card-title' },
                h('h2', { id: 'dsh-cm-appearance-title' }, t('settings.appearance.title')),
                h('p', {}, t('settings.appearance.desc'))
              ),
              h('span', { className: 'dsh-cm-badge' }, t('settings.appearance.badge'))
            ),
            h('div', { className: 'dsh-cm-row' },
              h('div', { className: 'dsh-cm-row-copy' },
                h('span', { className: 'dsh-cm-row-title' }, t('settings.motion.label')),
                h('span', { className: 'dsh-cm-row-hint' }, t('settings.motion.hint'))
              ),
              h('select', { className: 'dsh-cm-select', 'aria-label': t('settings.motion.label'), value: value.motion || 'auto', onChange: function (event) { edit('motion', event.target.value) } },
                h('option', { value: 'auto' }, t('settings.motion.auto')),
                h('option', { value: 'full' }, t('settings.motion.full')),
                h('option', { value: 'reduced' }, t('settings.motion.reduced'))
              )
            ),
          ),
          h('section', { className: 'dsh-cm-card', 'aria-labelledby': 'dsh-cm-persistent-title' },
            h('div', { className: 'dsh-cm-card-head' },
              h('div', { className: 'dsh-cm-card-icon' }, infinity),
              h('div', { className: 'dsh-cm-card-title' },
                h('h2', { id: 'dsh-cm-persistent-title' }, t('settings.persistent.title')),
                h('p', {}, t('settings.persistent.desc'))
              )
            ),
            h('div', { className: 'dsh-cm-fields' },
              h(CodexNumberField, { label: t('settings.deadline.label'), hint: t('settings.deadline.hint'), unit: t('settings.hoursUnit'), min: 0.25, max: 168, step: 0.25, value: value.deadlineHours, disabled: snap.busy, onChange: function (raw) { numeric('deadlineHours', raw) } }),
              h(CodexNumberField, { label: t('settings.rounds.label'), hint: t('settings.rounds.hint'), unit: t('settings.roundsUnit'), min: 4, max: 100000, step: 1, value: value.maxGoalRounds, disabled: snap.busy, onChange: function (raw) { numeric('maxGoalRounds', raw) } }),
              h(CodexNumberField, { label: t('settings.poll.label'), hint: t('settings.poll.hint'), unit: t('settings.secondsUnit'), min: 0.05, max: 3600, step: 1, value: value.restPollSeconds, disabled: snap.busy, onChange: function (raw) { numeric('restPollSeconds', raw) } })
            )
          ),
          h('footer', { className: 'dsh-cm-actions' },
            h('span', { className: 'dsh-cm-action-status' + (dirty ? ' is-dirty' : ''), role: 'status' }, statusText),
            h('button', { type: 'button', className: 'dsh-cm-btn', disabled: snap.busy, onClick: reset }, t('settings.reset')),
            h('button', { type: 'button', className: 'dsh-cm-btn dsh-cm-btn-primary', disabled: snap.busy || !dirty, onClick: save }, snap.busy ? t('settings.saving') : t('settings.save'))
          ),
          h('p', { className: 'dsh-cm-footnote' }, t('settings.footnote'))
        )
      )
    }


    const POWER_DICTS = {
      zh: {
        'power.loading': '正在加载模型…',
        'power.selectModel': '选择模型',
        'power.aria': '模型与推理强度：{model}，{effort}。按回车打开选择面板',
        'power.ariaPersistent': '模型：{model}，Persistent 模式已开启。按回车打开选择面板',
        'power.openModels': '选择模型：{model}',
        'power.models': '选择模型',
        'power.back': '返回推理强度',
        'power.close': '关闭',
        'power.reset': '重置为默认推理强度',
        'power.boost': '切换到最高推理强度',
        'power.persistentEnable': '启用 Persistent 模式',
        'power.persistentDisable': '关闭 Persistent 模式',
        'power.persistentFixed': 'Persistent 模式已开启；调档会退出 Persistent',
        'power.persistentModelIncompatible': '该模型不支持 Persistent 模式当前固定的推理强度',
        'power.chainHint': '点击切换模型；打开面板后按左右方向键调整推理强度',
        'power.loadingModels': '正在加载模型列表…',
        'power.noModels': '没有可用的模型',
        'power.retry': '重试',
        'power.check': '当前模型',
        'power.error.generic': '操作失败：{message}',
        'power.noReasoning': '此模型没有可调推理强度',
        'power.mode.waitReason': '等待原因：{reason}',
        'power.team.label': '开启智能体团队协作',
        'power.team.trigger': 'Team',
        'power.team.ariaSuffix': ' · Team 已开启',
        'power.team.hint': '共享任务板协作 · token 开销更高',
        'power.team.description': '通过共享任务板协调多个智能体的分工与进度，复杂任务表现更佳，token 开销也相应更高。',
        'power.team.failed': '无法确认智能体团队协作设置已保存，请重试：{message}',
        'power.team.retry': '重试',
        'power.team.disable.title': '确认关闭智能体团队协作？',
        'power.team.disable.description': '对话过程中关闭智能体团队协作，将停止共享任务工具和团队协调指令。',
        'power.team.disable.warning': '关闭后可能影响缓存复用、增加后续 token 用量与开销，并影响当前任务的协作效果。',
        'power.team.disable.cancel': '取消',
        'power.team.disable.confirm': '确认关闭',
      },
      en: {
        'power.loading': 'Loading model…',
        'power.selectModel': 'Select model',
        'power.aria': 'Model and reasoning effort: {model}, {effort}. Press Enter to open the picker',
        'power.ariaPersistent': 'Model: {model}, Persistent mode is on. Press Enter to open the picker',
        'power.openModels': 'Select model: {model}',
        'power.models': 'Select model',
        'power.back': 'Back to reasoning effort',
        'power.close': 'Close',
        'power.reset': 'Reset to the default reasoning effort',
        'power.boost': 'Switch to the highest reasoning effort',
        'power.persistentEnable': 'Turn on Persistent mode',
        'power.persistentDisable': 'Turn off Persistent mode',
        'power.persistentFixed': 'Persistent mode is on; choosing another effort turns it off',
        'power.persistentModelIncompatible': 'This model does not support the reasoning effort fixed by Persistent mode',
        'power.chainHint': 'Click to change the model. Use Left and Right arrows in the picker to change reasoning effort',
        'power.loadingModels': 'Loading models…',
        'power.noModels': 'No models available',
        'power.retry': 'Retry',
        'power.check': 'Current model',
        'power.error.generic': 'Action failed: {message}',
        'power.noReasoning': 'This model has no adjustable reasoning effort',
        'power.mode.waitReason': 'Reason: {reason}',
        'power.team.label': 'Enable agent teamwork',
        'power.team.trigger': 'Team',
        'power.team.ariaSuffix': ' · Team on',
        'power.team.hint': 'Shared task board · higher token costs',
        'power.team.description': 'Coordinate work and progress across agents with a shared task board for better results on complex tasks, with correspondingly higher token costs.',
        'power.team.failed': 'Could not confirm the agent teamwork setting was saved. Try again: {message}',
        'power.team.retry': 'Retry',
        'power.team.disable.title': 'Disable agent teamwork?',
        'power.team.disable.description': 'Disabling agent teamwork during a conversation stops the use of shared task tools and team coordination instructions.',
        'power.team.disable.warning': 'Disabling it may affect cache reuse, increase subsequent token usage and costs, and affect collaboration on the current task.',
        'power.team.disable.cancel': 'Cancel',
        'power.team.disable.confirm': 'Disable',
      },
    }
    Object.assign(DICTS.zh, POWER_DICTS.zh)
    Object.assign(DICTS.en, POWER_DICTS.en)

    function makePowerStars() {
      let seed = 0x51a7c0de
      const next = function () {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const out = []
      for (let i = 0; i < 30; i += 1) {
        const rightward = i % 2 === 0
        const big = next() > 0.77
        const size = Math.round((big ? 5.8 + next() * 3.0 : 2.2 + next() * 3.1) * 10) / 10
        const time = 1.7 + next() * 0.5
        const base = {
          x: Math.round(next() * 1000) / 10,
          y: rightward ? 7 + next() * 16 : 27 + next() * 17,
          size: size,
          dur: Math.round(time * 100) / 100,
          delay: Math.round(-next() * time * 100) / 100,
          opacity: Math.round((0.42 + next() * 0.58) * 100) / 100,
          travel: rightward ? 440 : -440,
          blur: big ? '0.15px' : '0px',
        }
        out.push(base)
        out.push({ x: base.x + (rightward ? -100 : 100), y: base.y, size: base.size, dur: base.dur, delay: base.delay, opacity: base.opacity, travel: base.travel, blur: base.blur })
      }
      return out
    }
    const POWER_STARS = makePowerStars()
    // The 52px knob rides on dot centres. Both endpoints include its 26px radius
    // so the circular knob stays inside the 24px-rounded track, with no exposed fill crescent.
    const POWER_KNOB_RADIUS = 26

    function PowerBoltIcon() {
      return h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M13.6 2.1 4.1 13.1h7.1l-1 8.8 9.8-11.9h-7.4l1-7.9Z', fill: 'currentColor' })
      )
    }

    function PowerInfinityMark(props) {
      const size = props && props.size ? props.size : 34
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 3.05, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4Zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4Z' })
      )
    }

    // Reuse the product's Agents glyph so the setting reads as the same feature
    // in the composer chip and inside the custom picker.
    function PowerAgentsIcon() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' },
        h('rect', { x: '2.6', y: '3.35', width: '7.6', height: '5.4', rx: '1.8' }),
        h('path', { d: 'M6.4 3.35V1.85' }),
        h('circle', { cx: '5.05', cy: '6.05', r: '0.65', fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: '7.75', cy: '6.05', r: '0.65', fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M2.15 13.85C2.15 11.45 4 10.45 6.4 10.45C8.8 10.45 10.65 11.45 10.65 13.85' }),
        h('path', { d: 'M11.95 4.45H12.15C12.9 4.45 13.4 4.95 13.4 5.7V7.5C13.4 8.25 12.9 8.75 12.15 8.75H11.95' }),
        h('path', { d: 'M11.9 10.95C13.05 11.3 13.8 12.2 13.85 13.85' })
      )
    }

    function PowerChevronDown() {
      return h('svg', { className: 'dsh-pw-chev', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'm6 9 6 6 6-6' })
      )
    }

    function PowerChevronRight() {
      return h('svg', { className: 'dsh-pw-subchev', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'm9 18 6-6-6-6' })
      )
    }

    function PowerResetIcon() {
      return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }),
        h('path', { d: 'M3 3v5h5' })
      )
    }
    function powerEffortTier(label, effort) {
      const normalizedLabel = String(label || '').toLowerCase()
      const normalizedEffort = String(effort || '').toLowerCase()
      if (normalizedLabel === 'ultra' || normalizedEffort === 'ultra') return 'ultra'
      if (normalizedLabel === 'max' || normalizedEffort === 'max') return 'max'
      return 'standard'
    }

    // Persistent state lives in the model picker that already owns the ∞ switch.
    // The footer is the only persistent surface: a quiet summary plus the actions.
    function PowerPersistentFooter(props) {
      const t = props.t
      const state = props.state
      const snapshot = props.snapshot || {}
      if (!state || state.enabled !== true) return null
      const phase = state.phase
      const busy = snapshot.busy === true
      const now = Date.now()
      const rest = state.rest
      const metaParts = []
      let hint = ''

      if (phase === 'awaiting') {
        hint = t('dock.awaiting')
      } else if (phase === 'resting' && rest) {
        hint = t('power.mode.waitReason', { reason: rest.reason })
        metaParts.push(restCondition(rest, now, t))
      } else if (phase === 'blocked') {
        hint = t('dock.blocked')
      } else if (phase === 'stalled') {
        hint = t('dock.stalled')
      } else if (phase === 'active' || phase === 'paused') {
        if (state.roundsStarted !== null && state.roundsStarted !== undefined) metaParts.push(t('dock.rounds', { rounds: state.roundsStarted }))
      }

      if (phase !== 'awaiting' && Number.isFinite(state.remainingMs)) metaParts.push(t('dock.remaining', { time: formatDuration(state.remainingMs) }))
      const meta = metaParts.join(' · ')
      const errorText = snapshot.error ? t('error.action', { message: snapshot.error }) : (snapshot.status === 'unavailable' ? t('status.unavailable') : '')
      const deadline = localTime(state.deadlineAt)
      const detailTitle = [deadline ? t('dock.deadline', { time: deadline }) : '', rest ? t('dock.restCondition', { condition: restCondition(rest, now, t) }) : ''].filter(Boolean).join('\n')
      const actions = []
      const act = function (key, labelKey, titleKey, action, primary) {
        const title = t(titleKey)
        const controlKey = primary ? 'primary' : key
        actions.push(h('button', {
          key: controlKey, ref: primary ? props.primaryRef : (key === 'stop' ? props.stopRef : undefined),
          type: 'button', className: 'dsh-pw-mode-btn' + (primary ? ' is-primary' : ''),
          disabled: busy, title: title, 'aria-label': title,
          onClick: function (event) {
            if (busy) return
            if (typeof props.onActionFocus === 'function') props.onActionFocus(controlKey, event)
            if (props.store && typeof props.store.action === 'function') void props.store.action(action)
          },
        }, t(labelKey)))
      }
      if (phase === 'active') act('pause', 'action.pause', 'action.pauseTitle', 'pause', true)
      if (phase === 'resting') act('wake', 'action.wake', 'action.wakeTitle', 'wake', true)
      if (phase === 'paused' || phase === 'stalled' || phase === 'blocked') act('resume', 'action.resume', 'action.resumeTitle', 'resume', true)
      act('stop', 'action.stop', 'action.stopTitle', 'stop', false)

      return h('div', {
        className: 'dsh-pw-mode', 'data-phase': phase, 'data-dsh-persistent-status': 'true',
        role: 'group', 'aria-label': t('dock.title'), title: detailTitle || undefined,
      },
        h('div', { className: 'dsh-pw-mode-copy' },
          h('div', { className: 'dsh-pw-mode-line' },
            h('span', { className: 'dsh-pw-mode-dot', 'aria-hidden': 'true' }),
            h('span', { className: 'dsh-pw-mode-phase' }, phaseLabel(t, phase)),
            meta ? h('span', { className: 'dsh-pw-mode-meta' }, meta) : null
          ),
          hint ? h('div', { className: 'dsh-pw-mode-hint', title: hint }, hint) : null,
          errorText ? h('div', { className: 'dsh-pw-mode-error', role: 'alert', title: errorText }, errorText) : null
        ),
        h('div', { className: 'dsh-pw-mode-actions' }, actions)
      )
    }

    function PowerModelCard(props) {
      const t = props.pwTranslate || fallbackTranslator()
      useLocaleSubscription(props.pwLocale)
      const sessionId = props.pwSessionId || props.sessionId
      const directory = typeof props.pwDirectoryFor === 'function' ? props.pwDirectoryFor(sessionId) : null
      const directoryStore = directory ? directory.store : null
      const preferences = usePreferencesState()
      const motion = (preferences.snapshot.settings || SETTINGS_FALLBACK).motion || 'auto'

      const subscribeDirectory = React.useCallback(function (notify) { return directoryStore ? directoryStore.subscribe(notify) : function () {} }, [directoryStore])
      const readDirectory = React.useCallback(function () { return directoryStore ? directoryStore.getSnapshot() : EFFORT_EMPTY }, [directoryStore])
      const state = React.useSyncExternalStore(subscribeDirectory, readDirectory)
      const session = useSessionStore(sessionId)
      const pmStore = session.store
      const pmSnapshot = session.snapshot

      const rootRef = React.useRef(null)
      const triggerRef = React.useRef(null)
      const popRef = React.useRef(null)
      const trackRef = React.useRef(null)
      const infRef = React.useRef(null)
      const footerPrimaryRef = React.useRef(null)
      const footerStopRef = React.useRef(null)
      const footerFocusRef = React.useRef(null)
      const footerWasBusyRef = React.useRef(false)
      const pointerRef = React.useRef(null)
      const closeTimer = React.useRef(null)
      const noticeTimer = React.useRef(null)
      const measureRef = React.useRef(null)
      const teamToggleRef = React.useRef(null)
      const teamCancelRef = React.useRef(null)
      const teamConfirmRef = React.useRef(null)
      const teamFocusRef = React.useRef(null)
      const teamPendingRef = React.useRef(false)
      const teamRetryRef = React.useRef(null)
      const activeSessionRef = React.useRef(sessionId)
      activeSessionRef.current = sessionId
      const [open, setOpen] = React.useState(false)
      const [leaving, setLeaving] = React.useState(false)
      const [view, setView] = React.useState('power')
      const [viewRevision, setViewRevision] = React.useState(0)
      const [preview, setPreview] = React.useState(null)
      const [dragging, setDragging] = React.useState(false)
      const [busySelf, setBusySelf] = React.useState(false)
      const [failure, setFailure] = React.useState('')
      const [position, setPosition] = React.useState(null)
      const [persistentNotice, setPersistentNotice] = React.useState(false)
      const [teamPending, setTeamPending] = React.useState(false)
      const [teamFailure, setTeamFailure] = React.useState('')
      const [teamRetryAction, setTeamRetryAction] = React.useState(null)
      const [confirmingTeamOff, setConfirmingTeamOff] = React.useState(false)

      // Agent Teams is a root-session setting owned by the native projections.
      // The optional hooks keep this picker compatible with DSH builds that do
      // not expose the projection yet. Hook calls stay unconditional: the host
      // either supplies them for the whole picker lifetime or never does.
      const teamProjection = typeof props.useProjection === 'function' ? props.useProjection('agentTeam') : undefined
      const modelSelection = typeof props.useProjection === 'function' ? props.useProjection('modelSelection') : undefined
      const teamChildBySession = typeof props.useSession === 'function' ? props.useSession(function (snapshot) { return !!(snapshot && snapshot.subagent !== null) }) === true : false
      const teamChildByList = typeof props.useSessions === 'function' ? props.useSessions(function (snapshot) { const row = snapshot && snapshot.byId ? snapshot.byId[sessionId] : null; return !!(row && row.origin === 'subagent') }) === true : false
      const teamRowsObserved = typeof props.useSession === 'function' || typeof props.useSessions === 'function'
      const teamVisible = !!sessionId && teamProjection !== undefined && teamProjection !== null && teamRowsObserved && !teamChildBySession && !teamChildByList
      const teamEnabled = teamVisible && teamProjection.enabled === true
      const teamSelectionKnown = modelSelection !== undefined && modelSelection !== null
      const teamHasSetter = typeof props.pwTeamSetEnabled === 'function'

      const current = state.current
      const providerId = current ? current.provider : ''
      const modelId = current ? current.model : ''
      const model = React.useMemo(function () {
        if (!current) return undefined
        const groups = state.groups || []
        for (let g = 0; g < groups.length; g += 1) {
          const group = groups[g]
          if (group.id !== providerId) continue
          const models = group.models || []
          for (let m = 0; m < models.length; m += 1) if (models[m].id === modelId) return models[m]
        }
        return undefined
      }, [state.groups, current, providerId, modelId])

      const reasoning = model ? model.reasoning : undefined
      const options = React.useMemo(function () { return effortChoices(reasoning, providerId) }, [reasoning, providerId])
      const effective = current && current.reasoningEffort !== undefined ? current.reasoningEffort : (reasoning ? reasoning.defaultEffort : undefined)
      let currentIndex = -1
      for (let i = 0; i < options.length; i += 1) {
        if (options[i].effort === effective) { currentIndex = i; break }
      }
      const activeIndex = preview !== null ? Math.min(preview, options.length - 1) : Math.max(0, currentIndex)
      const activeOption = options[activeIndex]
      const label = activeOption ? effortOptionLabel(activeOption, t) : ''
      const hasSlider = options.length >= 2
      const persistent = !!(pmSnapshot.state && pmSnapshot.state.enabled === true)
      const phase = pmSnapshot.state ? pmSnapshot.state.phase : 'off'
      const persistentBusy = pmSnapshot.busy === true
      useSecondTick(persistent)
      const directoryPending = state.pending !== null && state.pending !== undefined
      const effortLocked = props.locked === true || busySelf || directoryPending || persistentBusy || teamPending
      const modelChoiceBusy = props.locked === true || busySelf || directoryPending || persistentBusy || teamPending
      const teamLocked = props.locked === true || busySelf || directoryPending || persistentBusy || teamPending || !teamHasSetter || !teamSelectionKnown
      const loading = !directoryStore || !current
      const modelName = model && (model.name || model.id) ? (model.name || model.id) : (current && current.model ? current.model : t('power.loading'))
      const effortTier = (String(label).toLowerCase() === 'ultra' || String(activeOption && activeOption.effort).toLowerCase() === 'ultra') ? 'ultra' : (String(label).toLowerCase() === 'max' || String(activeOption && activeOption.effort).toLowerCase() === 'max') ? 'max' : 'standard'
      // Tier colours are kept per option so an outgoing label keeps its own colour while it
      // recedes. The shared helper also drives the layered fill, title, and control morph.
      const showField = persistent || effortTier === 'ultra' || effortTier === 'max'
      const tier = persistent ? 'persistent' : effortTier
      const ready = !!(directoryStore && current)

      React.useEffect(function () {
        if (!directory) return undefined
        try {
          const result = typeof directory.load === 'function' ? directory.load() : null
          if (result && typeof result.catch === 'function') result.catch(function () {})
        } catch (error) {}
        return undefined
      }, [directory])

      React.useEffect(function () {
        pointerRef.current = null
        setPreview(null)
        setDragging(false)
        setFailure('')
      }, [providerId, modelId, effective, persistent])

      React.useEffect(function () {
        setOpen(false)
        setLeaving(false)
        setView('power')
        setViewRevision(0)
        setPosition(null)
        pointerRef.current = null
        setPersistentNotice(false)
        setTeamFailure('')
        setTeamRetryAction(null)
        setConfirmingTeamOff(false)
        teamFocusRef.current = null
        if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null }
        if (noticeTimer.current) { clearTimeout(noticeTimer.current); noticeTimer.current = null }
      }, [sessionId])

      React.useEffect(function () {
        if (!persistent) {
          setPersistentNotice(false)
          if (noticeTimer.current) { clearTimeout(noticeTimer.current); noticeTimer.current = null }
        }
      }, [persistent])

      // A busy footer button is disabled (and may be re-keyed as the phase changes),
      // so browsers drop its focus while the action is in flight. Put keyboard focus
      // back on the control that took the action once it settles. Exit removes the
      // footer, so fall back to the picker's Persistent switch.
      React.useEffect(function () {
        const wasBusy = footerWasBusyRef.current
        footerWasBusyRef.current = persistentBusy
        const requested = footerFocusRef.current
        if (!requested || !wasBusy || persistentBusy) return
        footerFocusRef.current = null
        if (!open) return
        let target = null
        if (persistent) target = requested === 'primary' ? footerPrimaryRef.current : footerStopRef.current
        if (!target || target.disabled === true) target = infRef.current || popRef.current || triggerRef.current
        if (!target || target.disabled === true || typeof target.focus !== 'function') return
        try { target.focus({ preventScroll: true }) } catch (error) {
          try { target.focus() } catch (ignored) {}
        }
      }, [persistentBusy, persistent, open])


      // A switch click opens its warning with the safe action focused. After a
      // native busy-disabled control drops focus, restore it to the action that
      // was taken: the switch, Cancel, or the retry button after a failed save.
      React.useEffect(function () {
        if (!open || teamPending) return undefined
        const requested = teamFocusRef.current
        if (!requested) return undefined
        teamFocusRef.current = null
        const frame = requestAnimationFrame(function () {
          let target = null
          if (requested === 'cancel' && confirmingTeamOff) target = teamCancelRef.current
          else if (requested === 'confirm' && confirmingTeamOff) target = teamConfirmRef.current
          else if (requested === 'retry' && teamRetryAction !== null) target = teamRetryRef.current
          else if (teamVisible) target = teamToggleRef.current
          if ((!target || target.disabled === true) && teamVisible) target = teamToggleRef.current
          if ((!target || target.disabled === true) && confirmingTeamOff) target = teamCancelRef.current
          if (!target || target.disabled === true || typeof target.focus !== 'function') return
          try { target.focus({ preventScroll: true }) } catch (error) { try { target.focus() } catch (ignored) {} }
        })
        return function () { cancelAnimationFrame(frame) }
      }, [open, teamPending, confirmingTeamOff, teamEnabled, teamVisible, teamFailure, teamRetryAction])

      React.useEffect(function () {
        return function () {
          if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null }
          if (noticeTimer.current) { clearTimeout(noticeTimer.current); noticeTimer.current = null }
          pointerRef.current = null
        }
      }, [])

      function openCard() {
        if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null }
        setLeaving(false)
        setPreview(null)
        setFailure('')
        setConfirmingTeamOff(false)
        teamFocusRef.current = null
        setView('power')
        setViewRevision(0)
        setPosition(null)
        setOpen(true)
      }

      function showView(next) {
        setView(next)
        setViewRevision(function (revision) { return revision + 1 })
      }

      function closeCard(restoreFocus) {
        if (!open) return
        if (leaving) {
          if (restoreFocus) { try { if (triggerRef.current) triggerRef.current.focus({ preventScroll: true }) } catch (error) {} }
          return
        }
        const focusBack = function () { if (restoreFocus) { try { if (triggerRef.current) triggerRef.current.focus({ preventScroll: true }) } catch (error) {} } }
        if (motion === 'reduced') {
          setOpen(false)
          setView('power')
          setViewRevision(0)
          focusBack()
          return
        }
        setLeaving(true)
        closeTimer.current = setTimeout(function () {
          closeTimer.current = null
          setOpen(false)
          setLeaving(false)
          setView('power')
          setViewRevision(0)
          focusBack()
        }, 260)
      }

      function measure() {
        if (typeof window === 'undefined' || !open || !triggerRef.current) return
        const rect = triggerRef.current.getBoundingClientRect()
        const width = Math.max(280, Math.min(512, window.innerWidth - 16))
        const card = popRef.current
        const height = card ? card.offsetHeight : 195
        let left = rect.left + rect.width / 2 - width / 2
        left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
        let top = rect.top - height - 20
        if (top < 8) top = Math.min(window.innerHeight - height - 8, rect.bottom + 12)
        top = Math.max(8, top)
        const next = {
          left: Math.round(left), top: Math.round(top), width: Math.round(width),
          // Scale from the clicked control itself, not an arbitrary corner of the popover.
          originX: Math.round((rect.left + rect.width / 2 - left) * 10) / 10,
          originY: Math.round((rect.top + rect.height / 2 - top) * 10) / 10,
        }
        setPosition(function (prev) {
          if (prev && prev.left === next.left && prev.top === next.top && prev.width === next.width && prev.originX === next.originX && prev.originY === next.originY) return prev
          return next
        })
      }
      measureRef.current = measure
      React.useLayoutEffect(function () { if (open) measure() }, [open, confirmingTeamOff])

      React.useEffect(function () {
        if (!open) return undefined
        const later = function () { if (measureRef.current) measureRef.current() }
        window.addEventListener('resize', later)
        window.addEventListener('scroll', later, true)
        let observer = null
        if (typeof ResizeObserver !== 'undefined' && popRef.current) {
          observer = new ResizeObserver(later)
          observer.observe(popRef.current)
        }
        return function () {
          window.removeEventListener('resize', later)
          window.removeEventListener('scroll', later, true)
          if (observer) observer.disconnect()
        }
      }, [open])

      React.useEffect(function () {
        if (!open || leaving) return undefined
        const onPointerDown = function (event) {
          if (confirmingTeamOff) return
          const target = event.target
          if (rootRef.current && rootRef.current.contains(target)) return
          if (popRef.current && popRef.current.contains(target)) return
          closeCard(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return function () { document.removeEventListener('pointerdown', onPointerDown, true) }
      }, [open, leaving, motion, confirmingTeamOff])

      React.useEffect(function () {
        if (!open) return undefined
        const onKeyDown = function (event) {
          // The confirmation replaces the non-modal picker with an alertdialog.
          // Keep Tab inside its two decisions even while saving disables both.
          if (confirmingTeamOff && event.key === 'Tab') {
            event.preventDefault()
            const cancel = teamCancelRef.current
            const confirm = teamConfirmRef.current
            const available = function (button) { return button && button.disabled !== true && typeof button.focus === 'function' }
            let target = popRef.current
            if (!teamPendingRef.current) {
              if (available(cancel) && available(confirm)) {
                target = document.activeElement === cancel ? confirm : document.activeElement === confirm ? cancel : event.shiftKey ? confirm : cancel
              } else if (available(cancel)) target = cancel
              else if (available(confirm)) target = confirm
            }
            if (target && typeof target.focus === 'function') {
              try { target.focus({ preventScroll: true }) } catch (error) { try { target.focus() } catch (ignored) {} }
            }
            return
          }
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          if (confirmingTeamOff) {
            if (!teamPendingRef.current) {
              teamFocusRef.current = 'toggle'
              setConfirmingTeamOff(false)
              setTeamFailure('')
            }
            return
          }
          if (view === 'models' && !leaving) { showView('power'); return }
          closeCard(true)
        }
        document.addEventListener('keydown', onKeyDown, true)
        return function () { document.removeEventListener('keydown', onKeyDown, true) }
      }, [open, view, leaving, motion, confirmingTeamOff])

      // Unlike the picker, the warning is a true modal layer: pointers, wheel,
      // and unrelated shortcuts must not reach the conversation underneath it.
      // Tab and Escape still reach the document handler above for their actions.
      React.useEffect(function () {
        if (!open || !confirmingTeamOff) return undefined
        const outsideCard = function (event) {
          const card = popRef.current
          return !card || typeof card.contains !== 'function' || !card.contains(event.target)
        }
        const onPointer = function (event) {
          if (!outsideCard(event)) return
          event.preventDefault()
          event.stopPropagation()
        }
        const onWheel = function (event) {
          if (!outsideCard(event)) return
          event.preventDefault()
          event.stopPropagation()
        }
        const onKey = function (event) {
          if (event.key === 'Escape' || event.key === 'Tab') return
          event.stopPropagation()
        }
        window.addEventListener('pointerdown', onPointer, true)
        window.addEventListener('mousedown', onPointer, true)
        window.addEventListener('wheel', onWheel, { capture: true, passive: false })
        window.addEventListener('keydown', onKey, true)
        return function () {
          window.removeEventListener('pointerdown', onPointer, true)
          window.removeEventListener('mousedown', onPointer, true)
          window.removeEventListener('wheel', onWheel, true)
          window.removeEventListener('keydown', onKey, true)
        }
      }, [open, confirmingTeamOff])

      React.useEffect(function () {
        if (!open || leaving) return undefined
        const frame = requestAnimationFrame(function () {
          const card = popRef.current
          if (!card) return
          try { card.focus({ preventScroll: true }) } catch (error) {}
        })
        return function () { cancelAnimationFrame(frame) }
      }, [open, leaving])

      function fail(message) {
        setFailure(message)
        if (typeof props.pwReportFailure === 'function') {
          try { props.pwReportFailure(message) } catch (error) {}
        }
      }

      async function commitChoice(index) {
        if (effortLocked || !directory || !current) return
        const choice = options[index]
        if (!choice) return
        const mustExitPersistent = persistent && typeof sessionId === 'string' && pmStore && typeof pmStore.toggle === 'function'
        if (choice.effort === effective && !mustExitPersistent) { setPreview(null); return }
        const payload = { provider: current.provider, model: current.model }
        if (choice.effort !== undefined) payload.reasoningEffort = choice.effort
        setFailure('')
        setBusySelf(true)
        try {
          if (mustExitPersistent) {
            const toggled = await pmStore.toggle()
            const snapshot = pmStore.getSnapshot()
            const nowEnabled = !!(snapshot.state && snapshot.state.enabled === true)
            if (!toggled || nowEnabled) {
              fail(t('power.error.generic', { message: (snapshot && snapshot.error) || t('status.unavailable') }))
              return
            }
            setPersistentNotice(false)
            if (noticeTimer.current) { clearTimeout(noticeTimer.current); noticeTimer.current = null }
          }
          if (choice.effort === effective) { setPreview(null); return }
          const result = await directory.select(payload)
          if (result && result.ok === false) {
            setPreview(null)
            fail(t('effort.error', { message: messageOf(result.error) }))
          } else {
            setPreview(null)
          }
        } catch (error) {
          setPreview(null)
          fail(t('effort.error', { message: messageOf(error) }))
        } finally {
          setBusySelf(false)
        }
      }

      async function togglePersistent() {
        if (persistentBusy || teamPendingRef.current || !sessionId) return
        const wasPersistent = persistent
        setFailure('')
        try {
          const ok = await pmStore.toggle()
          if (!ok) {
            const snap = pmStore.getSnapshot()
            fail(t('power.error.generic', { message: snap.error || t('status.unavailable') }))
          } else {
            const snap = pmStore.getSnapshot()
            const nowEnabled = !!(snap.state && snap.state.enabled === true)
            if (noticeTimer.current) { clearTimeout(noticeTimer.current); noticeTimer.current = null }
            if (!wasPersistent && nowEnabled) {
              setPersistentNotice(true)
              noticeTimer.current = setTimeout(function () {
                noticeTimer.current = null
                setPersistentNotice(false)
              }, 2050)
            } else if (!nowEnabled) {
              setPersistentNotice(false)
            }
          }
        } catch (error) {
          fail(t('power.error.generic', { message: messageOf(error) }))
        }
      }

      // Team mode shares the native projection but sits inside this picker's own
      // popover. Turning it on mirrors the native direct call. Turning it off
      // during a conversation requires the same explicit warning, including for
      // a model selection already recorded in history (modelSelection.lastUsed).
      async function applyTeamMode(enabled) {
        if (teamPendingRef.current || typeof props.pwTeamSetEnabled !== 'function' || !sessionId) return
        const targetSession = sessionId
        teamPendingRef.current = true
        setTeamPending(true)
        setTeamFailure('')
        setTeamRetryAction(null)
        try {
          const result = await props.pwTeamSetEnabled(targetSession, enabled)
          if (activeSessionRef.current !== targetSession) return
          if (!result || result.ok !== true) {
            const message = result && result.error !== undefined && result.error !== null ? messageOf(result.error) : t('status.unavailable')
            setTeamFailure(message)
            setTeamRetryAction(enabled)
            return
          }
          setConfirmingTeamOff(false)
          setTeamFailure('')
          setTeamRetryAction(null)
        } catch (error) {
          if (activeSessionRef.current !== targetSession) return
          setTeamFailure(messageOf(error))
          setTeamRetryAction(enabled)
        } finally {
          teamPendingRef.current = false
          setTeamPending(false)
        }
      }

      function toggleTeam(event) {
        if (teamPendingRef.current || teamLocked || !teamVisible) return
        if (teamEnabled) {
          if (teamSelectionKnown && modelSelection.lastUsed !== null) {
            teamFocusRef.current = 'cancel'
            setTeamFailure('')
            setConfirmingTeamOff(true)
            return
          }
          teamFocusRef.current = 'toggle'
          void applyTeamMode(false)
          return
        }
        teamFocusRef.current = 'toggle'
        void applyTeamMode(true)
      }

      function cancelTeamDisable() {
        if (teamPendingRef.current || teamPending) return
        teamFocusRef.current = 'toggle'
        setConfirmingTeamOff(false)
        setTeamFailure('')
        setTeamRetryAction(null)
      }

      function confirmTeamDisable() {
        if (teamPendingRef.current) return
        teamFocusRef.current = 'confirm'
        void applyTeamMode(false)
      }

      function retryTeamMode() {
        if (teamPendingRef.current || teamRetryAction === null) return
        teamFocusRef.current = 'retry'
        void applyTeamMode(teamRetryAction)
      }

      function persistentModelAllowed(group, entry) {
        if (!persistent) return true
        const choices = effortChoices(entry.reasoning, group.id)
        for (let i = 0; i < choices.length; i += 1) if (choices[i].effort === effective) return true
        return false
      }

      async function chooseModel(group, entry) {
        if (modelChoiceBusy || !directory || !current) return
        if (current.provider === group.id && current.model === entry.id) { showView('power'); return }
        if (!persistentModelAllowed(group, entry)) return
        const payload = { provider: group.id, model: entry.id }
        const nextEffort = persistent ? effective : (entry.reasoning ? entry.reasoning.defaultEffort : undefined)
        if (nextEffort !== undefined) payload.reasoningEffort = nextEffort
        setFailure('')
        setBusySelf(true)
        try {
          const result = await directory.select(payload)
          if (result && result.ok === false) {
            fail(t('effort.error', { message: messageOf(result.error) }))
          } else {
            showView('power')
          }
        } catch (error) {
          fail(t('effort.error', { message: messageOf(error) }))
        } finally {
          setBusySelf(false)
        }
      }

      function indexAt(clientX) {
        const track = trackRef.current
        if (!track || options.length < 2) return 0
        const rect = track.getBoundingClientRect()
        const inner = rect.width - POWER_KNOB_RADIUS * 2
        if (inner <= 0) return 0
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left - POWER_KNOB_RADIUS) / inner))
        return Math.round(ratio * (options.length - 1))
      }

      function onPointerDown(event) {
        if (effortLocked || !hasSlider) return
        if (typeof event.button === 'number' && event.button !== 0) return
        event.preventDefault()
        const index = indexAt(event.clientX)
        pointerRef.current = { startX: event.clientX, index: index, pointerId: event.pointerId, dragging: false }
        setPreview(index)
        setDragging(false)
        setFailure('')
        try { event.currentTarget.focus({ preventScroll: true }) } catch (error) {}
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch (error) {}
      }

      function onPointerMove(event) {
        const pointer = pointerRef.current
        if (!pointer) return
        if (!pointer.dragging && Math.abs(event.clientX - pointer.startX) >= 3) {
          pointer.dragging = true
          setDragging(true)
        }
        if (!pointer.dragging) return
        const next = indexAt(event.clientX)
        if (next !== pointer.index) { pointer.index = next; setPreview(next) }
      }

      function onPointerUp(event) {
        const pointer = pointerRef.current
        if (!pointer) return
        pointerRef.current = null
        setDragging(false)
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch (error) {}
        void commitChoice(pointer.index)
      }

      function onPointerCancel() {
        pointerRef.current = null
        setDragging(false)
        setPreview(null)
      }

      function onTrackKeyDown(event) {
        if (event.altKey || event.ctrlKey || event.metaKey) return
        if (event.nativeEvent && event.nativeEvent.isComposing) return
        const key = event.key
        if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Home' && key !== 'End') return
        event.preventDefault()
        event.stopPropagation()
        if (effortLocked) return
        const from = currentIndex < 0 ? 0 : currentIndex
        let next = from
        if (key === 'ArrowRight') next = Math.min(options.length - 1, from + 1)
        else if (key === 'ArrowLeft') next = Math.max(0, from - 1)
        else if (key === 'Home') next = 0
        else next = options.length - 1
        if (next !== from) void commitChoice(next)
      }

      const ratio = options.length > 1 ? activeIndex / (options.length - 1) : 0
      // The knob centre and the filled pill's reveal both read this one registered
      // progress value in CSS. Only this variable transitions; the two visible edges
      // are derived views of the same interpolated number, never independent tweens.
      const progressStyle = { '--pw-progress': String(ratio) }
      const resetDefault = reasoning && reasoning.defaultEffort !== undefined ? reasoning.defaultEffort : undefined
      let resetIndex = 0
      if (resetDefault !== undefined) {
        resetIndex = -1
        for (let i = 0; i < options.length; i += 1) if (options[i].effort === resetDefault) { resetIndex = i; break }
        if (resetIndex < 0) resetIndex = 0
      }
      const atDefault = resetIndex === activeIndex && activeIndex === currentIndex
      const idleTitle = hasSlider ? label : modelName
      const displayTitle = persistent ? 'Persistent' : idleTitle
      const cardStyle = position ? {
        left: position.left + 'px', top: position.top + 'px', width: position.width + 'px',
        ...(position.originX !== undefined ? { '--pw-origin-x': position.originX + 'px', '--pw-origin-y': position.originY + 'px' } : {}),
      } : { left: 0, top: 0, visibility: 'hidden' }

      let triggerLabel = t('power.aria', { model: modelName, effort: label })
      if (persistent) triggerLabel = t('power.ariaPersistent', { model: modelName })
      else if (!hasSlider) triggerLabel = t('power.openModels', { model: modelName })
      if (teamEnabled) triggerLabel += t('power.team.ariaSuffix')
      const chipText = persistent ? 'Persistent' : hasSlider ? label : null
      // The native service logs the new selection before flush finishes, and keeps
      // it active even when durability fails. The warning belongs to this request,
      // not to the optimistic projection: a retry must flush the same value.
      const showingTeamConfirmation = confirmingTeamOff

      const trigger = h('button', {
        ref: triggerRef, type: 'button', className: 'dsh-pw-chip',
        'aria-label': triggerLabel, 'aria-haspopup': 'dialog', 'aria-expanded': open && !leaving ? 'true' : 'false',
        'aria-controls': open ? 'dsh-pw-picker' : undefined,
        disabled: !ready || props.locked === true,
        onClick: function () { if (confirmingTeamOff) return; if (open && !leaving) closeCard(false); else openCard() },
      },
        h('span', { className: 'dsh-pw-chip-bolt', 'aria-hidden': 'true' }, h(PowerBoltIcon)),
        h('span', { key: 'chip-model-' + modelName, className: 'dsh-pw-chip-name dsh-pw-text-enter' }, modelName),
        teamEnabled ? h('span', { key: 'chip-team', className: 'dsh-pw-chip-team dsh-pw-text-enter' }, h(PowerAgentsIcon), t('power.team.trigger')) : null,
        chipText ? h('span', { key: 'chip-effort-' + chipText, className: 'dsh-pw-chip-effort dsh-pw-text-enter' + (persistent ? ' is-persistent' : '') }, chipText) : null,
        h(PowerChevronDown)
      )

      if (!open) return h('span', { ref: rootRef, className: 'dsh-pw-root', 'data-dsh-power-model': 'true' }, trigger)

      let card = null

      if (view === 'models' && directoryStore) {
        const groups = state.groups || []
        const rows = []
        for (let g = 0; g < groups.length; g += 1) {
          const group = groups[g]
          const models = group.models || []
          if (models.length === 0) continue
          rows.push(h('div', { key: 'group-' + group.id, className: 'dsh-pw-mgroup' }, group.name || group.id))
          for (let m = 0; m < models.length; m += 1) {
            const entry = models[m]
            const selected = current && current.provider === group.id && current.model === entry.id
            rows.push(h('button', {
              key: group.id + '/' + entry.id, type: 'button', className: 'dsh-pw-mrow',
              'data-selected': selected ? 'true' : 'false',
              'aria-label': (entry.name || entry.id) + (selected ? ', ' + t('power.check') : ''),
              'aria-pressed': selected ? 'true' : 'false',
              title: persistent && !persistentModelAllowed(group, entry) ? t('power.persistentModelIncompatible') : undefined,
              disabled: modelChoiceBusy || !persistentModelAllowed(group, entry),
              onClick: function () { void chooseModel(group, entry) },
            },
              h('span', { className: 'dsh-pw-mrow-name' }, entry.name || entry.id),
              selected ? h('span', { className: 'dsh-pw-mrow-mark', 'aria-hidden': 'true' }, '✓') : null
            ))
          }
        }
        let body = null
        if (rows.length === 0) {
          body = h('div', { className: 'dsh-pw-models-status' }, state.status === 'loading' ? t('power.loadingModels') : t('power.noModels'))
        } else {
          body = h('div', { className: 'dsh-pw-models-scroll', role: 'listbox', 'aria-label': t('power.models') }, rows)
        }
        card = h('div', {
          ref: popRef, id: 'dsh-pw-picker', role: 'dialog', 'aria-modal': 'false', tabIndex: -1,
          className: 'dsh-pw-card dsh-pw-card--models', 'data-dsh-power-picker': 'models',
          'data-exit': leaving ? 'true' : undefined, 'data-motion': motion,
          style: cardStyle,
        },
          h('div', { key: 'view-models', className: 'dsh-pw-view dsh-pw-view--models', 'data-nav': viewRevision > 0 ? 'true' : undefined },
          h('div', { className: 'dsh-pw-models-head' },
            h('button', { type: 'button', className: 'dsh-pw-micon', 'aria-label': t('power.back'), disabled: busySelf, onClick: function () { showView('power') } },
              h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'm15 18-6-6 6-6' }))
            ),
            h('span', { className: 'dsh-pw-models-title' }, t('power.models')),
            h('button', { type: 'button', className: 'dsh-pw-micon', 'aria-label': t('power.close'), onClick: function () { closeCard(true) } }, '×')
          ),
          body,
          failure ? h('div', { className: 'dsh-pw-error dsh-pw-soft-enter', role: 'alert' }, failure) : null
          )
        )
      } else {
        const dots = []
        if (!showField && options.length > 1) {
          for (let i = 0; i < options.length; i += 1) {
            const r = i / (options.length - 1)
            const p = Math.round(r * 10000) / 100
            const q = Math.round((POWER_KNOB_RADIUS - POWER_KNOB_RADIUS * 2 * r) * 100) / 100
            dots.push(h('span', { key: 'dot-' + i, className: 'dsh-pw-dot' + (i <= activeIndex ? ' is-on' : ''), style: { left: 'calc(' + p + '% ' + (q >= 0 ? '+ ' : '- ') + Math.abs(q) + 'px)', '--pw-dot-index': i } }))
          }
        }
        const stars = []
        // Do not create 60 blurred, compositor-promoted animation nodes while the ordinary picker
        // is open. A paused animation still allocates style/compositor work. Mount the field only
        // for tiers that actually show it, as the known-good 0.3.2 implementation did.
        if (showField) for (let i = 0; i < POWER_STARS.length; i += 1) {
          const s = POWER_STARS[i]
          stars.push(h('span', {
            key: 'star-' + i, className: 'dsh-pw-star', 'aria-hidden': 'true',
            style: {
              '--pw-x': s.x + '%', '--pw-y': s.y + 'px', '--pw-size': s.size + 'px',
              '--pw-dur': s.dur + 's', '--pw-delay': s.delay + 's', '--pw-o': s.opacity,
              '--pw-travel': s.travel + 'px', '--pw-blur': s.blur,
            },
          }))
        }
        const row = (hasSlider || persistent) ? h('div', { className: 'dsh-pw-row', 'data-persistent': persistent ? 'true' : 'false' },
          h('div', {
            ref: trackRef, className: 'dsh-pw-track', role: 'slider', tabIndex: effortLocked ? -1 : 0, style: progressStyle,
            'aria-label': t('effort.aria', { value: label || t('power.selectModel') }),
            'aria-valuemin': 0, 'aria-valuemax': Math.max(0, options.length - 1), 'aria-valuenow': activeIndex,
            'aria-valuetext': label || modelName, 'aria-disabled': effortLocked ? 'true' : 'false',
            'data-dragging': dragging ? 'true' : 'false',
            onPointerDown: onPointerDown, onPointerMove: onPointerMove, onPointerUp: onPointerUp,
            onPointerCancel: onPointerCancel, onPointerLeave: function () { if (!pointerRef.current) setDragging(false) },
            onKeyDown: onTrackKeyDown, onDragStart: function (event) { event.preventDefault() },
          },
            h('span', { className: 'dsh-pw-fill', 'aria-hidden': 'true', style: { width: '100%', opacity: activeIndex === 0 ? 0 : 1 } }),
            h('span', { className: 'dsh-pw-dots', 'aria-hidden': 'true' }, dots),
            h('span', { className: 'dsh-pw-field', 'aria-hidden': 'true' }, stars),
            h('span', { className: 'dsh-pw-knob', 'aria-hidden': 'true' }),
            dragging && label ? h('span', { className: 'dsh-pw-dragtip' }, label) : null
          ),
          h('button', {
            ref: infRef,
            type: 'button', className: 'dsh-pw-inf', 'data-active': persistent ? 'true' : 'false',
            'data-tip': 'Persistent', 'aria-label': t(persistent ? 'power.persistentDisable' : 'power.persistentEnable'),
            'aria-pressed': persistent ? 'true' : 'false', 'aria-busy': persistentBusy ? 'true' : undefined,
            disabled: persistentBusy || teamPending || !sessionId,
            onClick: function () { void togglePersistent() },
          }, h(PowerInfinityMark, { size: 34 }))
        ) : null

        const teamErrorText = teamFailure ? t('power.team.failed', { message: teamFailure }) : ''
        const teamBlock = teamVisible ? h('div', { className: 'dsh-pw-team-block', 'data-dsh-agent-team-block': 'true' },
          h('button', {
            ref: teamToggleRef, type: 'button', className: 'dsh-pw-team', role: 'switch',
            'aria-checked': teamEnabled ? 'true' : 'false', 'aria-label': t('power.team.label'),
            'aria-describedby': 'dsh-pw-team-hint', 'aria-busy': teamPending ? 'true' : undefined,
            title: t('power.team.description'), 'data-dsh-agent-team': 'true', disabled: teamLocked,
            onClick: function (event) { toggleTeam(event) },
          },
            h('span', { className: 'dsh-pw-team-icon', 'aria-hidden': 'true' }, h(PowerAgentsIcon)),
            h('span', { className: 'dsh-pw-team-copy' },
              h('span', { className: 'dsh-pw-team-label' }, t('power.team.label')),
              h('span', { id: 'dsh-pw-team-hint', className: 'dsh-pw-team-hint' }, t('power.team.hint'))
            ),
            h('span', { className: 'dsh-pw-team-switch', 'aria-hidden': 'true' }, h('span', { className: 'dsh-pw-team-thumb' }))
          ),
          teamErrorText ? h('div', { className: 'dsh-pw-team-error', role: 'alert', title: teamErrorText },
            h('span', { className: 'dsh-pw-team-error-text' }, teamErrorText),
            teamRetryAction !== null ? h('button', { ref: teamRetryRef, type: 'button', className: 'dsh-pw-team-retry', disabled: teamPending, onClick: retryTeamMode }, t('power.team.retry')) : null
          ) : null
        ) : null
        const teamConfirmation = showingTeamConfirmation ? h('div', { key: 'view-team-confirm', className: 'dsh-pw-team-confirm', 'data-dsh-team-confirm': 'true' },
          h('div', { className: 'dsh-pw-team-confirm-scroll' },
            h('div', { className: 'dsh-pw-team-confirm-head' },
              h('span', { className: 'dsh-pw-team-confirm-icon', 'aria-hidden': 'true' }, h(PowerAgentsIcon)),
              h('div', { id: 'dsh-pw-team-confirm-title', className: 'dsh-pw-team-confirm-title', role: 'heading', 'aria-level': 3 }, t('power.team.disable.title'))
            ),
            h('p', { id: 'dsh-pw-team-confirm-description', className: 'dsh-pw-team-confirm-desc' }, t('power.team.disable.description')),
            h('p', { id: 'dsh-pw-team-confirm-warning', className: 'dsh-pw-team-confirm-warning' }, t('power.team.disable.warning')),
            teamErrorText ? h('div', { className: 'dsh-pw-team-confirm-error', role: 'alert', title: teamErrorText }, teamErrorText) : null
          ),
          h('div', { className: 'dsh-pw-team-confirm-actions' },
            h('button', { ref: teamCancelRef, type: 'button', className: 'dsh-pw-team-confirm-btn is-cancel', disabled: teamPending, onClick: cancelTeamDisable }, t('power.team.disable.cancel')),
            h('button', { ref: teamConfirmRef, type: 'button', className: 'dsh-pw-team-confirm-btn is-danger', disabled: teamPending, 'aria-busy': teamPending ? 'true' : undefined, onClick: confirmTeamDisable }, t('power.team.disable.confirm'))
          )
        ) : null

        const showPersistentNotice = persistent && persistentNotice
        const subContent = [
          h('button', {
              key: 'sub-model',
              type: 'button', className: 'dsh-pw-modelbtn', 'aria-label': t('power.openModels', { model: modelName }),
              title: persistent ? t('power.persistentFixed') : undefined,
              disabled: !ready || modelChoiceBusy,
              'aria-hidden': showPersistentNotice ? 'true' : undefined,
              tabIndex: showPersistentNotice ? -1 : undefined,
              onClick: function () {
                if (modelChoiceBusy) return
                showView('models')
                try {
                  const result = directory && typeof directory.load === 'function' ? directory.load() : null
                  if (result && typeof result.catch === 'function') result.catch(function () {})
                } catch (error) {}
              },
            }, h('span', { key: 'sub-model-' + modelName, className: 'dsh-pw-text-enter' }, modelName), h(PowerChevronRight)),
          h('span', {
            key: 'sub-warning', className: 'dsh-pw-sub-warning',
            'data-persistent-notice': showPersistentNotice ? 'true' : undefined,
            'aria-hidden': showPersistentNotice ? undefined : 'true',
          }, 'Consumes usage limits faster')
        ]
        // Every strength label stays mounted at a stable position. Moving the active index
        // therefore lets CSS animate the real outgoing and incoming text in the direction of
        // travel; swapping a single text node can only snap or fade the new label in.
        const titleOptions = hasSlider ? options.map(function (option, index) {
          const optionLabel = effortOptionLabel(option, t)
          const positionClass = index === activeIndex ? ' is-active' : (index < activeIndex ? ' is-before' : ' is-after')
          return h('span', {
            key: 'title-' + option.effort + ':' + optionLabel,
            className: 'dsh-pw-title-option' + positionClass,
            'data-tier': powerEffortTier(optionLabel, option.effort),
            'aria-hidden': 'true',
          }, optionLabel)
        }) : [h('span', {
          key: 'title-model-' + modelName,
          className: 'dsh-pw-title-option is-active is-swap',
          'data-tier': effortTier,
          'aria-hidden': 'true',
        }, modelName)]

        card = h('div', {
          key: 'team-dialog', ref: popRef, id: 'dsh-pw-picker', role: showingTeamConfirmation ? 'alertdialog' : 'dialog', 'aria-modal': showingTeamConfirmation ? 'true' : 'false', tabIndex: -1,
          className: 'dsh-pw-card' + (showingTeamConfirmation ? ' dsh-pw-card--team-confirm' : ''), 'data-dsh-power-picker': 'power', 'data-persistent': persistent ? 'true' : 'false',
          'data-tier': tier, 'data-idle-tier': effortTier, 'data-team-confirmation': showingTeamConfirmation ? 'true' : undefined,
          'aria-labelledby': showingTeamConfirmation ? 'dsh-pw-team-confirm-title' : undefined,
          'aria-describedby': showingTeamConfirmation ? 'dsh-pw-team-confirm-description dsh-pw-team-confirm-warning' : undefined,
          'data-field': showField ? 'true' : 'false',
          'data-exit': leaving ? 'true' : undefined, 'data-motion': motion,
          style: cardStyle,
        },
          showingTeamConfirmation ? teamConfirmation : h('div', { key: 'view-power', className: 'dsh-pw-view dsh-pw-view--power', 'data-nav': viewRevision > 0 ? 'true' : undefined },
          h('div', { className: 'dsh-pw-head' },
            h('div', { className: 'dsh-pw-title-row' },
              h('button', {
                type: 'button', className: 'dsh-pw-bolt', title: t('power.boost'), 'aria-label': t('power.boost'),
                disabled: effortLocked || !hasSlider,
                onClick: function () { void commitChoice(options.length - 1) },
              }, h(PowerBoltIcon)),
              h('div', { className: 'dsh-pw-title', role: 'heading', 'aria-level': 2, 'aria-label': displayTitle },
                h('span', { className: 'dsh-pw-title-idle', 'aria-hidden': persistent ? 'true' : undefined }, titleOptions),
                h('span', { className: 'dsh-pw-title-persistent', 'aria-hidden': persistent ? undefined : 'true' }, 'Persistent')
              ),
              h('button', {
                type: 'button', className: 'dsh-pw-reset', 'aria-label': t('power.reset'), title: t('power.reset'),
                disabled: effortLocked || !hasSlider,
                onClick: function () { void commitChoice(resetIndex) },
              }, h(PowerResetIcon))
            ),
            h('div', { className: 'dsh-pw-sub' + (showPersistentNotice ? ' is-warning' : '') }, subContent)
          ),
          row,
          teamBlock,
          (persistent && !hasSlider) ? h('div', { className: 'dsh-pw-error dsh-pw-soft-enter' }, t('power.noReasoning')) : null,
          failure ? h('div', { className: 'dsh-pw-error dsh-pw-soft-enter', role: 'alert' }, failure) : null
          ),
          (!showingTeamConfirmation && persistent) ? h(PowerPersistentFooter, {
            t: t, state: pmSnapshot.state, snapshot: (teamPending && pmSnapshot.busy !== true) ? Object.assign({}, pmSnapshot, { busy: true }) : pmSnapshot, store: pmStore,
            primaryRef: footerPrimaryRef, stopRef: footerStopRef,
            onActionFocus: function (key, event) {
              const button = event && event.currentTarget
              if (button && typeof document !== 'undefined' && document.activeElement === button) footerFocusRef.current = key
            },
          }) : null
        )
      }

      const portalContent = showingTeamConfirmation ? [
        h('div', { key: 'team-modal-backdrop', className: 'dsh-pw-team-backdrop', 'data-dsh-team-backdrop': 'true', 'aria-hidden': 'true' }),
        card,
      ] : card
      return h('span', { ref: rootRef, className: 'dsh-pw-root', 'data-dsh-power-model': 'true' }, trigger, ReactDOM.createPortal(portalContent, document.body))
    }

    function noop() {}

    return {
      name: 'dsh-persistent-mode',
      inject: ['slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        let translate = fallbackTranslator()
        const t = (key, params) => translate(key, params)
        let teamSetEnabled = null

        // Agent Teams stays a native host capability. Peek at its optional remote
        // service only; the picker hides its row when the native projection is
        // absent and never talks to the network directly.
        if (typeof ctx.inject === 'function') {
          ctx.inject(['remote', 'remote:agentTeams'], (scope) => {
            teamSetEnabled = (sessionId, enabled) => scope.remote.agentTeams.setEnabled(sessionId, enabled)
          })
        }

        ctx.effect(() => {
          let dispose = noop
          try {
            dispose = ctx.locale.register(NS, DICTS)
            const bound = ctx.locale.bind(NS)
            translate = (key, params) => bound(key, params)
          } catch (error) {
            translate = fallbackTranslator()
          }
          return () => {
            translate = fallbackTranslator()
            dispose()
          }
        }, 'persistent-mode: dictionaries')

        ctx.effect(() => {
          const style = ensureStyle()
          return () => {
            if (style && style.parentNode) style.parentNode.removeChild(style)
          }
        }, 'persistent-mode: styles')

        ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
          name: 'conversation.input.model',
          id: 'codex-power-model',
          priority: -1,
          inject: (sessionId) => ({
            pwSessionId: sessionId,
            pwTranslate: t,
            pwLocale: ctx.locale,
            pwDirectoryFor: (id) => {
              try { return ctx.modelDirectories.directoryFor(id) } catch (error) { return null }
            },
            pwTeamSetEnabled: (sessionId, enabled) => typeof teamSetEnabled === 'function' ? teamSetEnabled(sessionId, enabled) : undefined,
          }),
        }, PowerModelCard))

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'codex-mode',
          order: 45,
          label: () => t('settings.nav'),
          inject: () => ({ pmTranslate: t, pmLocale: ctx.locale }),
        }, CodexSettingsSection))
      },
    }
  },
})
