/**
 * dsh-persistent-mode - browser half.
 *
 * Two composer views on top of the host half: a model-menu switch (role
 * "switch") that turns persistent mode on or off, and an input dock strip
 * that shows the active deadline / resting condition with pause, resume,
 * wake and exit actions. They talk to the host's small same-origin API.
 */
window.__ModuleLoader__.load({
  id: 'dsh-persistent-mode',
  factory(require) {
    const React = require('react')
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

    Object.assign(DICTS.zh, {"effort.faster":"更快","effort.smarter":"更聪明","effort.aria":"推理强度：{value}。左右方向键切换，按住拖动","effort.default":"默认","effort.value.none":"无","effort.value.minimal":"极低","effort.value.low":"低","effort.value.medium":"中","effort.value.high":"高","effort.value.xhigh":"超高","effort.value.max":"最高","effort.value.ultra":"Ultra","effort.error":"切换推理强度失败：{message}","settings.nav":"Codex 模式","settings.title":"Codex 模式","settings.subtitle":"一条顺手的推理滑杆，一个会自己续跑的长期目标。","settings.appearance.title":"推理强度","settings.appearance.desc":"用 Codex 的 Faster–Smarter 滑杆替代原生推理列表。强度写入当前会话的模型选择，模型、路由与计费方式都不变。","settings.appearance.toggle":"启用滑杆","settings.appearance.toggleHint":"关闭后恢复 DSH 原生推理强度行。","settings.motion.label":"滑杆动效","settings.motion.hint":"0.3 秒缓动与拖柄回弹；自动会跟随系统“减少动态效果”。","settings.motion.auto":"跟随系统","settings.motion.full":"完整","settings.motion.reduced":"精简","settings.sound.label":"滑杆音效","settings.sound.hint":"官方 Codex 的推理强度控件本身没有音效。默认保持原版静音；可选轻提示音为实验开关。","settings.sound.experimental":"实验","settings.persistent.title":"持续模式","settings.persistent.desc":"这些默认值对下一次启动持续模式生效；已经在跑的会话保留它开始时的期限和轮次预算。","settings.deadline.label":"单次时限","settings.deadline.hint":"0.25–168 小时。到点会阻断目标并停止自动续轮。","settings.rounds.label":"轮次预算","settings.rounds.hint":"4–100000 轮。用尽时插件会自动追加预算，不会中断长任务。","settings.poll.label":"文件监听间隔","settings.poll.hint":"Resting 等待文件条件时，每轮检查的秒数。","settings.hoursUnit":"小时","settings.secondsUnit":"秒","settings.roundsUnit":"轮","settings.save":"保存更改","settings.saving":"正在保存…","settings.saved":"已保存","settings.reset":"恢复默认","settings.unsaved":"有未保存的更改","settings.loading":"正在读取设置…","settings.unavailable":"设置服务不可用","settings.retry":"重试","settings.invalidNumber":"三项持久模式参数都必须是范围内的数字。","settings.footnote":"设置保存在本机的 DSH 状态目录，不会上传。","settings.summary":"三个数字，刚好够用","settings.appearance.badge":"Codex 同款"})
    Object.assign(DICTS.en, {"effort.faster":"Faster","effort.smarter":"Smarter","effort.aria":"Reasoning effort: {value}. Use Left and Right arrows, or drag.","effort.default":"Default","effort.value.none":"None","effort.value.minimal":"Minimal","effort.value.low":"Light","effort.value.medium":"Medium","effort.value.high":"High","effort.value.xhigh":"Extra high","effort.value.max":"Max","effort.value.ultra":"Ultra","effort.error":"Could not change reasoning effort: {message}","settings.nav":"Codex mode","settings.title":"Codex mode","settings.subtitle":"A tactile reasoning slider and a long-running goal that keeps going.","settings.appearance.title":"Reasoning effort","settings.appearance.desc":"Replace the native effort list with the Codex Faster–Smarter slider. Effort still goes through the current session model selection; model, routing and billing do not change.","settings.appearance.toggle":"Enable slider","settings.appearance.toggleHint":"Turn off to restore DSH native reasoning rows.","settings.motion.label":"Slider motion","settings.motion.hint":"0.3s easing and thumb bounce; Auto follows the system reduce-motion setting.","settings.motion.auto":"Follow system","settings.motion.full":"Full","settings.motion.reduced":"Reduced","settings.sound.label":"Slider sound","settings.sound.hint":"Codex native effort control has no sound. It stays silent by default; an optional soft tick is experimental.","settings.sound.experimental":"Experimental","settings.persistent.title":"Persistent mode","settings.persistent.desc":"These defaults apply the next time persistent mode starts; a running session keeps the deadline and budget it began with.","settings.deadline.label":"Session deadline","settings.deadline.hint":"0.25–168 hours. When it expires the goal is blocked and auto-continuation stops.","settings.rounds.label":"Round budget","settings.rounds.hint":"4–100000 rounds. The plugin automatically adds budget if it runs out; long tasks continue.","settings.poll.label":"File watch interval","settings.poll.hint":"Seconds between file-condition checks while Resting.","settings.hoursUnit":"hours","settings.secondsUnit":"seconds","settings.roundsUnit":"rounds","settings.save":"Save changes","settings.saving":"Saving…","settings.saved":"Saved","settings.reset":"Restore defaults","settings.unsaved":"Unsaved changes","settings.loading":"Loading settings…","settings.unavailable":"Settings service unavailable","settings.retry":"Retry","settings.invalidNumber":"The three persistent-mode values must be valid numbers in range.","settings.footnote":"Settings are stored locally in the DSH state directory and never uploaded.","settings.summary":"Three numbers, nothing more","settings.appearance.badge":"Codex original"})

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
      '.dsh-pm-dock{box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance) - var(--dsh-composer-side-clearance) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset) - var(--dsh-composer-dock-inset));margin:0 auto}',
      '.dsh-pm-bar{position:relative;isolation:isolate;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;max-width:calc(var(--dsh-composer-card-max-width) - 4 * var(--dsh-composer-dock-inset));height:36px;margin:0 auto;padding:4px 5px 4px 12px;border:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);box-shadow:var(--dsw-elevation-panel)}',
      '.dsh-pm-bar::before{position:absolute;z-index:-1;inset:0;border-radius:inherit;background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);content:"";pointer-events:none}',
      '.dsh-pm-bar .dsh-pm-glyph{width:20px;height:20px;border-radius:6px}',
      '.dsh-pm-dock-label{flex:none;font-size:13px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary)}',
      '.dsh-pm-dock-phase{flex:none;font-size:11px;line-height:18px;padding:1px 7px;border-radius:999px;white-space:nowrap;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}',
      '.dsh-pm-dock[data-phase=active] .dsh-pm-dock-phase{color:#1E6B3F;background:rgba(64,170,108,.16)}',
      '.dsh-pm-dock[data-phase=resting] .dsh-pm-dock-phase{color:#1D5799;background:rgba(85,145,220,.16)}',
      '.dsh-pm-dock[data-phase=paused] .dsh-pm-dock-phase,.dsh-pm-dock[data-phase=awaiting] .dsh-pm-dock-phase{color:#7A5514;background:rgba(214,158,58,.18)}',
      '.dsh-pm-dock[data-phase=blocked] .dsh-pm-dock-phase,.dsh-pm-dock[data-phase=stalled] .dsh-pm-dock-phase{color:#9B2C3D;background:rgba(211,75,96,.16)}',
      '.dsh-pm-dock-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary-dimmed)}',
      '.dsh-pm-dock-meta{flex:0 1 auto;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:20px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}',
      '.dsh-pm-error{flex:0 1 auto;max-width:32%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:20px;color:var(--dsw-alias-state-error-primary,#c33)}',
      '.dsh-pm-actions{display:flex;align-items:center;gap:2px;flex:none;margin-left:auto}',
      '.dsh-pm-btn{display:inline-flex;align-items:center;flex:none;height:26px;padding:0 8px;border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:20px;white-space:nowrap;cursor:pointer;outline:none}',
      '.dsh-pm-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));color:var(--dsw-alias-label-primary)}',
      '.dsh-pm-btn:focus-visible{box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l2,rgba(0,0,0,.1))}',
      '.dsh-pm-btn:disabled{opacity:.45;cursor:default}',
      '@media (max-width:640px){.dsh-pm-dock-label,.dsh-pm-dock-meta{display:none}}',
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
    const ALL_CSS = CSS + CSS_EXTRA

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
          if (ticket === generation) setSnapshot({ status: 'ready', state: payload.state })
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

    // ---- input dock strip --------------------------------------------------

    function DockButton(props) {
      const t = props.t
      return h('button', {
        type: 'button',
        className: 'dsh-pm-btn',
        disabled: props.disabled === true,
        title: props.title,
        'aria-label': props.title,
        onClick: props.onClick,
      }, t(props.labelKey))
    }

    function PersistentDock(props) {
      const sessionId = props.pmSessionId || props.sessionId
      const t = props.pmTranslate || fallbackTranslator()
      useLocaleSubscription(props.pmLocale)
      const { store, snapshot } = useSessionStore(sessionId)
      const state = snapshot.state
      const enabled = !!state && state.enabled === true
      useSecondTick(enabled)
      if (!state || !enabled) return null

      const phase = state.phase
      const busy = snapshot.busy === true
      const now = Date.now()
      const label = phaseLabel(t, phase)
      const rest = state.rest
      const metaParts = []
      // The native Goal bar already owns the objective text. Keep this strip
      // for mode state and actions only, so the same long paragraph is never
      // printed twice above one composer.
      let passage = null

      if (phase === 'awaiting') {
        passage = t('dock.awaiting')
      } else if (phase === 'resting' && rest) {
        passage = t('dock.resting', { reason: rest.reason })
        metaParts.push(restCondition(rest, now, t))
      } else if (phase === 'blocked') {
        passage = t('dock.blocked')
      } else if (phase === 'stalled') {
        passage = t('dock.stalled')
      } else if (phase === 'active' || phase === 'paused') {
        if (state.roundsStarted !== null && state.roundsStarted !== undefined) metaParts.push(t('dock.rounds', { rounds: state.roundsStarted }))
      }

      if (phase !== 'awaiting' && Number.isFinite(state.remainingMs)) metaParts.push(t('dock.remaining', { time: formatDuration(state.remainingMs) }))
      const meta = metaParts.join(' · ')
      const detailTitle = [state.objective, t('dock.deadline', { time: localTime(state.deadlineAt) }), rest ? t('dock.restCondition', { condition: restCondition(rest, now, t) }) : ''].filter(Boolean).join('\n')
      const errorText = snapshot.error ? t('error.action', { message: snapshot.error }) : (snapshot.status === 'unavailable' ? t('status.unavailable') : '')

      const actions = []
      if (phase === 'active') actions.push(h(DockButton, { key: 'pause', t, labelKey: 'action.pause', title: t('action.pauseTitle'), disabled: busy, onClick: () => { void store.action('pause') } }))
      if (phase === 'resting') actions.push(h(DockButton, { key: 'wake', t, labelKey: 'action.wake', title: t('action.wakeTitle'), disabled: busy, onClick: () => { void store.action('wake') } }))
      if (phase === 'paused' || phase === 'stalled' || phase === 'blocked') actions.push(h(DockButton, { key: 'resume', t, labelKey: 'action.resume', title: t('action.resumeTitle'), disabled: busy, onClick: () => { void store.action('resume') } }))
      actions.push(h(DockButton, { key: 'stop', t, labelKey: 'action.stop', title: t('action.stopTitle'), disabled: busy, onClick: () => { void store.action('stop') } }))

      return h('div', { className: 'dsh-pm-dock', 'data-phase': phase, 'data-persistent-mode-dock': 'true' },
        h('div', { className: 'dsh-pm-bar' },
          h('span', { className: 'dsh-pm-glyph', 'aria-hidden': 'true' }, h(InfinityMark)),
          h('span', { className: 'dsh-pm-dock-label' }, t('dock.title')),
          h('span', { className: 'dsh-pm-dock-phase' }, label),
          passage ? h('span', { className: 'dsh-pm-dock-text', title: detailTitle }, passage) : null,
          meta ? h('span', { className: 'dsh-pm-dock-meta', title: detailTitle }, meta) : null,
          errorText ? h('span', { className: 'dsh-pm-error', role: 'alert', title: errorText }, errorText) : null,
          h('span', { className: 'dsh-pm-actions' }, actions),
        ),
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
                h('span', { className: 'dsh-cm-row-title' }, t('settings.appearance.toggle')),
                h('span', { className: 'dsh-cm-row-hint' }, t('settings.appearance.toggleHint'))
              ),
              h(CodexSwitch, { label: t('settings.appearance.toggle'), checked: value.effortSlider !== false, disabled: snap.busy, onChange: function (next) { edit('effortSlider', next) } })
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
            h('div', { className: 'dsh-cm-row' },
              h('div', { className: 'dsh-cm-row-copy' },
                h('span', { className: 'dsh-cm-row-title' }, t('settings.sound.label'), h('span', { className: 'dsh-cm-experimental' }, t('settings.sound.experimental'))),
                h('span', { className: 'dsh-cm-row-hint' }, t('settings.sound.hint'))
              ),
              h(CodexSwitch, { label: t('settings.sound.label'), checked: value.sound === true, disabled: snap.busy, onChange: function (next) { edit('sound', next) } })
            )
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


    function noop() {}

    return {
      name: 'dsh-persistent-mode',
      inject: ['slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        let translate = fallbackTranslator()
        const t = (key, params) => translate(key, params)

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

        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: 'codex-mode',
          order: -1,
          inject: (sessionId) => ({
            pmSessionId: sessionId,
            pmTranslate: t,
            pmLocale: ctx.locale,
            pmDirectoryFor: (id) => {
              try { return ctx.modelDirectories.directoryFor(id) } catch (error) { return null }
            },
          }),
        }, CodexModePanel))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'persistent-mode',
          order: 20,
          inject: (sessionId) => ({
            pmSessionId: sessionId,
            pmTranslate: t,
            pmLocale: ctx.locale,
          }),
        }, PersistentDock))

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
