# Agent Teams: a compact robot beside lightning (0.7.0)

0.7.0 folds DSH's native **Enable agent teamwork** switch into the same header gesture as reasoning boost. It is a true `button` with `role="switch"` and `aria-checked`, not a decorative icon: click or press Space/Enter to change the native setting. The implementation still follows the installed DSH Agent Teams contract and remains optional on older hosts.

![Light theme: Agent Teams on as a blue robot badge next to the lightning](team-icon-light-on.png)

## One icon, one state, one action

- **The face stays quiet.** The old full-width row, settings copy, 36×20 track and sliding thumb are deleted. The remaining robot uses DSH's own Agents outline glyph, 28px inside a circular 34×34 hit area immediately after the lightning. Both controls measure 34×34; their visible boxes have a 2px gap.
- **State uses the existing accent family.** Off is a neutral outline robot on transparent ground. On uses the native blue `#3473e6` on a 10.5% tint in light, `#86b5ff` on a 14.5% tint in dark. Hover deepens only the tint; pressing scales the icon to 88% and releasing returns it. There is no idle pulse, star field or thumb motion. The explicit Reduced-motion setting still removes transitions.
- **Meaning is not carried by colour alone.** A stable accessible name says what the control changes. Its title is the next action: `开启智能体团队协作` / `Enable agent teamwork` when off, `关闭智能体团队协作` / `Turn off agent teamwork` when on. The hidden description retains the concise consequence: `共享任务板协作 · token 开销更高` / `Shared task board · higher token costs`. The full native cost explanation remains in the confirmation warning.
- **It stays in the title row.** Markup order is lightning, robot, hidden description, centred strength title, reset. No text block sits under the title, so turning Team on or off never moves the slider or adds a row. Persistent's existing single-footer geometry is retained. The ultra tier shifts the robot one pixel to accommodate the lightning's larger glow.
- **The closed composer chip is unchanged.** With Team on it still carries the native robot mark and compact `Team` cue before the effort/Persistent label; with Team off there is no Team text or glyph.

![Light theme: off is a neutral outline robot on transparent ground](team-icon-light-off.png)

### Pending, confirmation and failure

- Saving reports the effective native selection immediately, sets `aria-busy`, shows the checked badge at 48% opacity and disables a duplicate click. All other power controls serialize behind that pending request; on success the original button regains keyboard focus.
- Disabling after model use still opens a viewport-blocking warning rather than changing the native setting from the icon. The alertdialog keeps its previous copy, initial focus on Cancel, trapped Tab focus, Escape and outside-input handling, fixed footer buttons and independently tracked flush. A failed flush leaves the warning open with Retry for the same off value.
- Direct failure and retries use the existing inline `role=alert` below the controls. It keeps the full native error text and a Retry action that repeats the original requested value, including after closing and reopening the picker. In the 512px card the normal height is 196px; the alert grows it to 222px without overlapping the icon or slider.

![Dark theme: Agent Teams badge and Persistent remain on one surface](team-icon-persistent-dark.png)

![Light theme: native write failed; the inline alert and Retry are visible under the controls](team-icon-error-light.png)

## Native contract and optionality

The optional `remote:agentTeams.setEnabled(sessionId, enabled)` bridge is still the only writer. Root sessions see the robot only when the host supplies the `agentTeam` and `modelSelection` projections and session hooks. Either child signal or missing hooks fail closed. A locked selection, unknown selection or missing bridge leaves a known enabled capability visible but disabled; an older host without the projection gets no broken control.

In DSH 0.4.0-alpha.1, `setEnabled` applies `team/mode` before awaiting `sessions.flush`. The plugin therefore displays the effective selection while pending and does not invent a rollback on failure. A failed direct call surfaces the native error message; Retry repeats that same desired state. The native warning for disabling after use, successful confirmation, Cancel/Escape, pending modal lock and focus restoration are all regression-tested, as are response rejection, stale-session suppression, retained errors across close/reopen and all cleanup paths.

## Sources and verification

- `src/pw_component.js` contains the icon switch, native projection hooks, pending/error/retry state, focus handoff, confirmation dialog, viewport blocker and portal. `src/pw.css` holds compact geometry and both theme palettes; `src/pw_motion.css` holds only the short hover/press/opacity response and existing modal/error motion. The dictionaries include both next-action titles.
- `node scripts/build-client.mjs` rebuilt the delivered `client.js` from repository sources. The client smoke covers icon-only content, 16px source glyph rendered as 28px, title-row order, state-specific titles/colours, absent row markup, double-click coalescing, serialized controls, keyboard focus, confirmation, error/retry and optional-host behavior. Host and Goal suites are unchanged; see the current release summary in [README](../README.md).
- A real Chromium/Edge engine mounted the delivered plugin with React 18.3.1 and stubbed only native host services/API responses. The harness loaded the real 0.7.0 module and CSS, not a redrawn mock. Its 12 captured states cover normal light/dark off → pending → on → hover, keyboard focus and return, disable confirmation, Ultra, Persistent dark, failed write, successful Retry and a 360px viewport. Raw measurements live in [the 0.7.0 browser report](team-icon-browser-0.7.0.json).
- At 1440×1000 the ordinary card is 512×196: lightning `x=30…64`, robot `x=66…100`, reset `x=471…499`, all `y≈68…102`, with a 1px centred title anchor at `x=263.5`. No control rectangles overlap. Ultra widens the lightning to 36px at `x=25…61`; the robot moves to `x=63…97` with no overlap. Persistent dark grows the card to 512×260 and keeps the footer at `y=230…274`. At a 360px viewport the card is 344px wide, the robot remains 34px at `x=66…100`, and document width stays 360: no horizontal overflow. The error state adds a 19px-high inline alert and Retry; successful retry returns to 196px and checked on.
- Browser keyboard evidence: in the light harness the button was focused and Space pressed while a delayed native save was in flight. The button was disabled/busy/checked during the save; after resolution it was the active element again, unbusy and checked. In the dark confirmation the initial focus was the Cancel button, and the native writer had received zero calls before confirmation.
- **Not claimed:** these are controlled-browser results on the linked build. They do not claim a fresh click-through of the running desktop picker or any change to a live Team or Goal setting. The linked profile already resolves to the rebuilt artifact, but the running desktop window still needs a refresh before it loads this revision. This guide uses fixture model names such as GPT-6.3 Astra; a live card displays the real session model.
- Additional captures: [pending](team-icon-light-pending.png), [hover](team-icon-light-hover.png), [restored keyboard focus](team-icon-light-focus.png), [dark on](team-icon-dark-on.png), [Ultra](team-icon-ultra-on.png), [after Retry](team-icon-retried-light.png), [narrow](team-icon-narrow-light.png), [dark confirmation](team-icon-confirm-dark.png).