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
        'power.team.labelDisable': '关闭智能体团队协作',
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
        'power.team.labelDisable': 'Turn off agent teamwork',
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
        // A peer to the boost bolt, not a settings row: the robot is a real
        // on/off switch, so its blue badge and aria-checked state match, while a
        // click anywhere on its 34px icon target toggles directly.
        const teamToggle = teamVisible ? h('button', {
          ref: teamToggleRef, type: 'button', className: 'dsh-pw-team', role: 'switch',
          'aria-checked': teamEnabled ? 'true' : 'false', 'aria-label': t('power.team.label'),
          'aria-describedby': 'dsh-pw-team-hint', 'aria-busy': teamPending ? 'true' : undefined,
          title: t(teamEnabled ? 'power.team.labelDisable' : 'power.team.label'),
          'data-dsh-agent-team': teamEnabled ? 'on' : 'off', disabled: teamLocked,
          onClick: function (event) { toggleTeam(event) },
        }, h(PowerAgentsIcon)) : null
        // Keep the native cost tradeoff available to assistive descriptions
        // without spending a second row of visible copy on it.
        const teamHint = teamVisible ? h('span', { id: 'dsh-pw-team-hint', className: 'dsh-pw-team-hint' }, t('power.team.hint')) : null
        const teamError = teamVisible && teamErrorText ? h('div', { className: 'dsh-pw-team-error', role: 'alert', title: teamErrorText },
          h('span', { className: 'dsh-pw-team-error-text' }, teamErrorText),
          teamRetryAction !== null ? h('button', { ref: teamRetryRef, type: 'button', className: 'dsh-pw-team-retry', disabled: teamPending, onClick: retryTeamMode }, t('power.team.retry')) : null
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
              teamToggle,
              teamHint,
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
          teamError,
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
