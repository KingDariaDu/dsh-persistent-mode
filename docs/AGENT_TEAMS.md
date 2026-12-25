# Agent Teams in the existing power card (0.6.9)

0.6.9 adds DSH's native **Enable agent teamwork** setting to the custom power picker. It is one more row in the same card, not a second settings dialog with another design language. The implementation follows the contracts and copy of the installed DSH 0.4.0-alpha.1 Agent Teams plugin, while keeping the row optional on older hosts.

![Light theme: Agent Teams enabled in the power card](agent-teams-light.png)

## One ownership model

- The **closed composer chip** continues to identify the model and strength. If Agent Teams is enabled, it also carries the native Agents glyph and a compact Team mark before the effort/Persistent label; its accessible name appends that Team is on. Off adds no Team text or glyph.
- The **open power card** owns the enable/disable control. It is a full-width button with role=switch and aria-checked, not a tiny floating toggle. The left native Agents outline glyph sits in a soft rounded tile; the label and short consequence line occupy the middle; an accessible native-style 36×20 switch occupies the right. The whole row is a single focus target and click area.
- The **same hint** is deliberately short: 共享任务板协作 · token 开销更高 / Shared task board · higher token costs. The complete native explanation stays available as the row title and in the confirmation warning.
- The **existing power slider and Persistent footer remain where they were**. When Persistent is active, the Team row sits between the slider and that footer. The compact page footer never repeats the objective.
- Child sessions hide Team just as the native toggle does. A host without the native agentTeam/modelSelection projections or without session hooks gets no broken row. The remote bridge is injected optionally and only forwards the native setEnabled call.

| State | Surface treatment |
| --- | --- |
| Off | Quiet neutral tinted row, neutral thumb on the left. The rest of the picker carries the visual emphasis. |
| On | The native accent family, #4176e6 in light and #7aaaff in dark, tints the row and thumb track. The glyph picks up the accent and the thumb slides 16px. No pulsing or looping animation is added. |
| Saving | The row reports the effective native selection with aria-busy and disabled; effort, model, lightning, reset, ∞ and persistent actions serialize behind the pending save. A second click cannot send another request. |

![Dark theme: Team enabled and Persistent active together](agent-teams-persistent-dark.png)

## The native contract, including failures

In DSH 0.4.0-alpha.1, agent-team setEnabled appends team/mode when the desired value differs and then awaits sessions.flush. The selection takes effect before durability settles. The toggle consumes the native agentTeam.enabled projection, so this picker does the same: during a pending enable the switch already reads on; during a pending disable it reads off. It does not invent a rollback that native DSH does not perform.

Disabling during a conversation needs one warning when modelSelection.lastUsed is not null, even if the setting is already off now. Enabling needs none. With no recorded use (lastUsed === null), disabling goes directly to the native bridge. When the bridge returns ok:false, its error.message is kept verbatim. A rejected promise uses Error.message. The localized prefix is 无法确认智能体团队协作设置已保存，请重试：… / Could not confirm the agent teamwork setting was saved. Try again: …. Success clears the error and any retry intent.

The error is not the old disabled switch with a toast that disappears. A normal enable or direct-disable failure stays directly below the row in an inline alert, wraps its full message (also its title), and offers **重试 / Retry**. That action repeats the ORIGINAL requested value: enabling retries true; a failed direct disable retries false. It does not invert the already-effective selection. Closing the non-modal picker while a request is pending is allowed; if it fails while closed, reopening still shows the alert and its same-value retry. Switching sessions drops stale local feedback, and a response for the previous session is ignored.

## The disable warning is a real modal decision

![Light theme: the disable warning](agent-teams-confirm-light.png)

Confirming a disable while a model has been used replaces the picker body with an alertdialog. Its title, explanation and cache/cost warning match the native English and Chinese copy. Cancel is the first focus; the destructive action is visibly stronger. There is no click-outside or trigger-click bypass. While open, a fixed full-viewport backdrop sits below the card; capture handlers cancel outside pointer/mousedown and wheel input and stop unrelated global shortcuts. Tab and Shift+Tab cycle only between the two decisions and never fall back to page focus. Escape cancels while idle. While saving both buttons are disabled, repeated confirmation is ignored and Tab stays on the busy alertdialog instead of dropping behind it.

The alertdialog has its own lifetime, not the projection's: a native disable changes enabled to false immediately, but the dialog stays in saving state until flush succeeds. If DSH returns a failure or the promise rejects, the warning remains open, the complete error appears inside it, both controls unlock, focus returns to Confirm disable, and retrying sends the SAME false value. Only success, Cancel, or Escape-before-saving closes it. This closes the original race where a slow flush unmounted the dialog and left a retry that turned Team back on.

Sizing is bounded to the viewport. The header, explanation, warning and any error scroll in the middle; the action row stays fixed and visible. At 320×280 with the longer English error, the dialog is 263.92px high inside the viewport, with a 186px client height over 324px of scrollable content; scrolling to the end reveals all of the error while both buttons remain on screen. This was checked for 16 combinations of light/dark, Chinese/English and 320×280, 360×320, 480×360, 1440×1000. The dark destructive hover is #c13d51 with white text: measured contrast 5.18:1.

![Dark narrow viewport: the error is scrolled into view; both decisions remain fixed](agent-teams-confirm-narrow-dark.png)

## Failure visible next to the real switch

![Light theme: enable took effect, its flush failed, and inline Retry remains](agent-teams-error-light.png)

## Implementation and checks

- src/pw_component.js contains the icon, accessible row, optional projection hooks, pending/error/retry state, focus transfer, dialog, viewport blocker and portal. src/pw.css contains both theme token sets, switch geometry, warning/error/danger styles and the short-viewport layout. src/pw_motion.css adds only button/thumb transitions and a soft alert entry; the existing explicit Reduced setting disables them. Dictionaries live beside the other PowerModelCard strings. src/client.v0.2.0.backup.js injects remote:agentTeams optionally and passes a narrow setEnabled bridge; scripts/build-client.mjs emits it into the model slot.
- **Rebuild:** node scripts/build-client.mjs — built 261588 characters, 263644 UTF-8 bytes, SHA-256 7c61b5c2a58e6d8785fb4235d86b0973c52aca1e95e027cd2370e406a00720e5. Both index.js and client.js pass node --check. The build has no machine-specific input.
- **Regression:** npm test covers 9 goal groups, 39 host groups and the client harness. The Team cases check optional absence, root versus either child signal, off/on semantics and trigger caption, double-click coalescing, all other controls locking during pending, exact remote payloads, result-failure and thrown-failure paths, retained feedback after close/reopen, direct and confirmed disables, failed flush staying modal, retrying the same value, alert clearing on success, Cancel/Escape/outside behavior, Tab cycling/busy fallback, focus restoration, and portal/backdrop presence. The footer, slider and previous model flows stay in the same suite.
- **Negative control:** the updated client smoke run against clean prior release e20435d fails at its first new precondition, missing pwTeamSetEnabled; the working tree passes. This establishes that the new tests exercise behavior absent from 0.6.8.
- **Real browser rendering:** an independent Edge/Chromium engine rendered the delivered component and CSS at 2×. At 1440×1000 the card is 512px wide: off/on 269px high with a 57px Team row; with Persistent active the card is 333px and the existing footer is 44px. The confirmation is 242px, its failure state 270px, and the inline enable error grows the normal card to 295px without clipping text. A 72-case locale/theme/width sweep covers 480 through 320px; all cards stay in their viewports and labels/hints wrap. The only automated overflow notices are the known entrance-label animation (26px scroll height versus 24px client height), not clipped lines at rest. The action-row/backdrop/contrast measurements above and their raw data are in [the 0.6.9 browser audit](agent-teams-browser-0.6.9.json).
- **Not claimed:** these are controlled Chromium renders and contract-level React DOM interaction tests, not a click through a live active Goal. The desktop host was showing a separate ongoing user task during verification, so its controls and session were left untouched. Final live appearance and click-through should be checked in a fresh picker view with the linked client reloaded; an installed/enabled plugin entry alone is not evidence that this renderer loaded the update.
