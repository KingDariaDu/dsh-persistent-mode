# Single-surface persistent footer (0.6.7)

0.6.7 removes the standalone persistent strip above the composer. The window now gives each visual surface one job: DSH's native Goal owns the objective, DSH Timeline owns task progress, and the existing model card owns the Persistent switch, live status and controls.

| Surface | Responsibility |
| --- | --- |
| Native Goal bar | The one copy of the objective and its native Goal actions |
| Timeline | DSH task progress, unchanged |
| Collapsed model chip | Already signals the selected model and Persistent mode |
| Open model card + footer | Phase, live round/deadline metadata, phase-specific hint and the actions valid now |

The closed composer therefore has only the two existing DSH rows, no extra persistent chrome:

![Closed live DSH composer: native Goal, Timeline, and the model chip; no plugin strip](mode-footer-live-closed.png)

Opening the card in this state gives the familiar slider the quiet footer below it:

![Live DSH model card with an integrated Persistent footer](mode-footer-live-open.png)

Both are crops from the running DSH desktop window during an active Goal. The unrelated host overlay at the top-left of the capture is outside the crops. The detail is deliberately subordinate to the power controls: a hairline, a small semantic dot and phase, tabular metadata, then at most two pill controls on the right.

## States and actions

The footer exists only when Persistent is enabled and the card is open in its main power view. It is absent from the closed chip and from the model-list view. It never repeats the objective, including in its root tooltip. The root tooltip carries only the deadline and, while resting, the wake condition.

| Phase | Dot / label color, light → dark | Supporting line | Actions |
| --- | --- | --- | --- |
| `active` 进行中 | `#1b7b52` → `#72d6a3` | round + remaining time | 暂停, 退出 |
| `paused` 已暂停 | `#9a5a08` → `#f0bd6d` | round + remaining time | 继续, 退出 |
| `awaiting` 等待目标 | `#9a5a08` → `#f0bd6d` | Send the next message to set the persistent goal | 退出 |
| `resting` 等待唤醒 | `#2765b5` → `#8dbcff` | Waiting reason / wake condition + remaining time | 立即唤醒, 退出 |
| `stalled` 需要恢复 | `#b43748` → `#ff9099` | Auto continuation is not armed; Resume restarts it | 继续, 退出 |
| `blocked` 已阻断 | `#b43748` → `#ff9099` | Goal is blocked; Resume restarts it | 继续, 退出 |

English labels in the table describe the localized copy; the screenshots and shipped Chinese dictionary render the Chinese labels. The primary pause/resume/wake control is the first action with a faint neutral pill; Exit is a quieter ghost control. The colors are phase semantics only. There is no new pulsing or looping status animation. Buttons retain a small press scale and hover/focus feedback, and the existing Reduced preference removes those transitions.

When an action is in flight, the store's busy flag disables both buttons immediately. On success the footer stays mounted and moves to the returned state; Exit unmounts it because `enabled` is false while the card stays open. A rejected action keeps the previous phase and displays `操作失败：…` inline with `role="alert"`; the controls become available for retry. The footer calls the existing same-origin `/persistent-mode/api/action` with the session id and `pause`, `resume`, `wake`, or `stop`; there is no second action path.

## Typography, layout and accessibility

- **Quiet hierarchy:** footer top hairline is 11% ink in light and 11% white in dark. Phase is 13px/20px weight 600; metadata is 12px tabular numerals; contextual copy is 12px/17px with ellipsis fallback; actions are 12px/18px pill buttons with 11px horizontal padding and 30px height. Root space is 20px above, 13px inner top padding and 16px between the two columns.
- **Fits the existing card:** the desktop card measures 512×260 CSS px in active/paused, 512×270 with a hint or error; the footer is 464px wide and 44px high normally, 54px with supporting copy. Light and dark screenshots use the same dimensions. Metadata, hints and errors do not overflow at that width.
- **Graceful narrow cards:** at at most 400px the footer wraps. The status copy takes a full row and actions align right beneath it. At 360px the footer is 296px wide: active is 74px high and blocked is 94px high, with zero horizontal overflow and no clipped hint text. At 480px the single row still fits (416px footer; 298px copy + 102px actions).
- **Semantics:** a root `div` is `role="group"` with accessible name `持续模式`. The dot is decorative and `aria-hidden`; phase and metadata are live text. Every action is a native `type="button"` with matching visible label, title and aria-label. Errors are alerts. The card Escape handling remains unchanged; disconnect cleanup still releases intervals and observers.

## Visual record

![Active footer, light theme](mode-footer-active-light.png)

![Active footer, dark theme](mode-footer-active-dark.png)

![Awaiting a goal, dark theme](mode-footer-awaiting-dark.png)

![Resting with wake reason, light theme](mode-footer-resting-light.png)

![Action error inline, light theme](mode-footer-error-light.png)

These are actual component renders in controlled Edge/Chromium screenshots from the delivered source and CSS, at 1440×1000 viewport and 2× DPR, after the picker's opening motion settled at 1350ms. The model name is the smoke fixture, not a live account. The live desktop crops above are the authority for placement in DSH.

## Implementation and verification

- `src/pw_component.js` defines `PowerPersistentFooter`; `PowerModelCard` mounts it only beside the final power view. `src/pw.css` owns footer geometry, theme colors and the narrow breakpoint; `src/pw_motion.css` adds only button press/hover transitions. `src/client.v0.2.0.backup.js` no longer defines the old DockButton/PersistentDock or registers `conversation.input.dock`. The independent dock declarations and styles are gone from the shipped `client.js`.
- `scripts/build-client.mjs` now anchors the power-card slice at `settings.section` after the legacy registration's end anchor was removed. It writes a 232911-character `client.js` (234625 bytes; SHA-256 `137faa6a7fd86dbc976aa828ba84e48c412e158567d2812f97a1924f2fad28f1`), from repository-local inputs only.
- Offline acceptance: `node --check index.js`, `node --check client.js`, `node smoke.goal.mjs` (9 groups), `node smoke.host.mjs` (39 groups), `node smoke.client.mjs` all pass. The client regression asserts legacy dock source/CSS absence, no dock slot registration, and footer absence while closed, while non-persistent, and on the model list. Across six phases it checks exactly one group, localized phase, metadata, hint, deadlines, no objective in text or title, dot semantics, action labels/order/primary emphasis. It separately verifies busy-disable, one exact action payload, phase change, Stop unmount, error/alert and retry, plus cleanup.
- Live acceptance in the running desktop through accessibility + screenshots: before opening, above-composer content showed only DSH Goal and Timeline; the model chip still said Persistent. Opening the card showed one footer group with deadline help text, phase 进行中, round 13 + remaining time, and exactly one pause plus one exit button. Escape returned the chip to collapsed; the native Goal stayed active and the Persistent preference was untouched. The real action buttons were not clicked during live acceptance because they would mutate the active engineering Goal; their behavior is covered by the offline store contract and DOM interaction smoke above.
- The unauthenticated web probe returned 401 for the page and 404 for guessed asset routes, so no independent served-bundle hash is claimed. The updated UI was visibly present in the already-running desktop window and matches the rebuilt linked files. The previous design is retained as [before evidence](dock-before-2x.png) for comparison only.
