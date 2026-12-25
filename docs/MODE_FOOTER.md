# Single-surface persistent footer (0.6.7; hardened in 0.6.8)

0.6.7 removes the standalone persistent strip above the composer. The window now gives each visual surface one job: DSH's native Goal owns the objective, DSH Timeline owns task progress, and the existing model card owns the Persistent switch, live status and controls. 0.6.8 keeps that one surface and closes interaction gaps found in an independent review: keyboard focus survives state changes after an action, full errors wrap, narrow wrapping matches the 400px card, and a healthy status poll clears a stale alert.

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

When an action is in flight, the store's busy flag disables both buttons immediately and blocks duplicate posts. A keyboard user can press Pause, Resume, Wake, or Exit: if the pending request drops focus, the settled render restores it. Pause/Resume share one stable primary React control, so its DOM node and focus survive the label swap; a rejection returns focus to the enabled retry control. On successful Exit the footer unmounts and focus moves to the Persistent switch in the still-open card. On success the footer stays mounted and moves to the returned state. A rejected action keeps the previous phase and displays `操作失败：…` inline with `role="alert"` and a matching title; the controls become available for retry. Error text wraps anywhere and is never clipped; only the one-line contextual hint uses ellipsis with its title. The next successful status poll clears a previous action error, so a recovered host does not leave a stale alert. The footer calls the existing same-origin `/persistent-mode/api/action` with the session id and `pause`, `resume`, `wake`, or `stop`; there is no second action path.

## Typography, layout and accessibility

- **Quiet hierarchy:** footer top hairline is 11% ink in light and 11% white in dark. Phase is 13px/20px weight 600; metadata is 12px tabular numerals; contextual hints are 12px/17px with ellipsis and a title; error copy wraps on the same line height instead of clipping; actions are 12px/18px pill buttons with 11px horizontal padding and 30px height. Root space is 20px above, 13px inner top padding and 16px between the two columns.
- **Fits the existing card:** at desktop width the card measures 512×260 CSS px in active/paused with a 44px footer; a one-line hint gives a 54px footer and 270px card. Errors grow vertically instead of clipping: a three-line host rejection measured an 88px footer and 304px card. Metadata, hints and errors do not overflow horizontally at that width.
- **Graceful narrow cards:** wrapping starts when the card is at most 400px wide, i.e. viewport ≤416px with `min(512px, 100vw − 16px)`. Chromium measured viewport 417→card 401 / footer 353 in one row (44px high); viewport 416→card 400 / footer 352 wrapped (74px high); viewport 360→card 344 / footer 296 wrapped (74px high). All three had zero horizontal overflow and no clipped active metadata. At 480px the single row still fits (464px card, 416px footer: 298px copy + 102px actions).
- **Semantics:** a root `div` is `role="group"` with accessible name `持续模式`. The dot is decorative and `aria-hidden`; phase and metadata are live text. Every action is a native `type="button"` with matching visible label, title and aria-label. Errors are alerts with the full text in their title and are not truncated. After a busy action the picker restores keyboard focus to the same primary DOM control (or to Exit after a failure); successful Exit moves it to the Persistent switch. The card Escape handling remains unchanged; disconnect cleanup still releases intervals and observers.

## Visual record

![Active footer, light theme](mode-footer-active-light.png)

![Active footer, dark theme](mode-footer-active-dark.png)

![Awaiting a goal, dark theme](mode-footer-awaiting-dark.png)

![Resting with wake reason, light theme](mode-footer-resting-light.png)

![Action error inline, light theme](mode-footer-error-light.png)

These are actual component renders in controlled Edge/Chromium screenshots from the delivered source and CSS, at 1440×1000 viewport and 2× DPR, after the picker's opening motion settled at 1350ms. The model name is the smoke fixture, not a live account. The live desktop crops above are the authority for placement in DSH.

## Implementation and verification

- `src/pw_component.js` defines `PowerPersistentFooter`; `PowerModelCard` mounts it only beside the final power view. `src/pw.css` owns footer geometry, theme colors and the narrow breakpoint; `src/pw_motion.css` adds only button press/hover transitions. `src/client.v0.2.0.backup.js` no longer defines the old DockButton/PersistentDock or registers `conversation.input.dock`. The independent dock declarations and styles are gone from the shipped `client.js`.
- `scripts/build-client.mjs` anchors the power-card slice at `settings.section` after the legacy registration end anchor was removed. It writes a 235089-character `client.js` (236803 bytes; SHA-256 `ce89a658a2ddcd6dd656b2295e199765388f327fb9d36ef67d4bd3ac7f490139`) from repository-local inputs only.
- Offline acceptance: `node --check index.js`, `node --check client.js`, `node smoke.goal.mjs` (9 groups), `node smoke.host.mjs` (39 groups), and `node smoke.client.mjs` all pass. The client regression checks legacy dock absence, footer mounts, all six phases, labels, metadata, no objective duplicate, action payloads and phase changes. New 0.6.8 checks cover the real awaiting fixture (`deadlineAt:null`) having no dangling tooltip, the 416px breakpoint and wrapped error CSS, one stable primary key/ref, focus restoration after success and failure, Exit falling back to the Persistent switch, and a successful poll clearing a rejected action alert.
- Live acceptance in the running desktop through accessibility + screenshots: before opening, above-composer content showed only DSH Goal and Timeline; the model chip still said Persistent. Opening the card showed one footer group with deadline help text, phase 进行中, round 13 + remaining time, and exactly one pause plus one exit button. Escape returned the chip to collapsed; the native Goal stayed active and the Persistent preference was untouched. The real action buttons were not clicked during live acceptance because they would mutate the active engineering Goal; their behavior is covered by the offline store contract and DOM interaction smoke above.
- **0.6.8 controlled-browser acceptance.** Actual built `client.js` was applied through its module factory, mounted with React 18.3.1 in Microsoft Edge / Chromium 159 via Playwright and driven through the real UI. Same-origin status/action responses were mocked with 220ms latency; the status poll callback was invoked directly. Keyboard Enter on Pause dropped focus to BODY while busy; after the response, focus was on the same DOM node now labelled Resume. Enter resumed in place, and a rejected request returned focus to the enabled Pause button. The long rejection rendered three lines (51px in a 17px line box; 88px footer) with its full title, no clipping and no horizontal overflow. A successful status poll removed the alert and footer height returned to 44px. Keyboard Exit removed the footer, left the card open and focused the infinity switch (`aria-pressed="false"`). Measured widths are in the layout bullet above. Full report: [browser measurements](mode-footer-browser-0.6.8.json); screenshots: [focused Resume](mode-footer-focus-0.6.8.png), [wrapped error](mode-footer-error-wrap-0.6.8.png). This is controlled Chromium on the delivered bundle, not a new action click inside the live DSH desktop; the active Goal was not touched.
- The unauthenticated web probe returned 401 for the page and 404 for guessed asset routes, so no independent served-bundle hash is claimed. The updated UI was visibly present in the already-running desktop window and matches the rebuilt linked files. The previous design is retained as [before evidence](dock-before-2x.png) for comparison only.
