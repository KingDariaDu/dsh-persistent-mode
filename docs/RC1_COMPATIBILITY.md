# DSH 0.4.0 RC1 compatibility report — v0.8.0

Date: 2026-12-27 (Asia/Hong_Kong). Scope: `dsh-persistent-mode` v0.8.0, released from the v0.7.0 baseline.

## Result

**DSH 0.4.0 RC1 passed the compatibility checks and isolated runtime acceptance. No RC1-caused runtime failure was reproduced, so v0.8.0 makes no speculative change to `index.js` or `client.js`.** The delivery is a verified-support release: actual installed-package contract tests, compatibility analysis, reproducible evidence, and updated installation guidance. The plugin's interactive behavior, styling, security model, and MIT license are unchanged.

Two facts matter when reading this claim:

- The existing desktop at `E:\DSH\resources\app.asar\dsh` is **0.4.0-alpha.1**. It was neither upgraded nor restarted nor used to claim RC1 behavior. The verified runtime is a separate official **npm CLI** installation.
- The broad live probes first ran on the available `D:\node\node.exe` v24.15.0, outside RC1's declared engine range, which produced an npm `EBADENGINE` warning. I then repeated the core persistent flow on the bundled Electron-as-Node v24.22.3 runtime, which satisfies RC1's declared engine. See [Runtime variants and limits](#runtime-variants-and-limits).

## Actual RC1 artifact and environment

| Item | Observed value |
| --- | --- |
| Registry distribution | `@deepseek-ai/dsh@0.4.0-rc.1` from `https://registry.npmjs.org/@deepseek-ai/dsh/-/dsh-0.4.0-rc.1.tgz` |
| Install command | `npm install @deepseek-ai/dsh@0.4.0-rc.1 --prefix D:\dby\Documents\_dsh-persistent-rc1-runtime` |
| Install result | exit code 0; 668 packages; npm warned that D:\node was outside the declared engine |
| RC1 package path | `D:\dby\Documents\_dsh-persistent-rc1-runtime\node_modules\@deepseek-ai\dsh` |
| Version proof | that package's `package.json` is `0.4.0-rc.1`; `lib/bin.js --version` printed `0.4.0-rc.1` |
| Core package versions | `dsh-goal`, `dsh-agent`, `dsh-agent-loop`, `dsh-agent-team`, `dsh-llm`, `dsh-system-prompt`, `dsh-tools`, `dsh-commands`, `dsh-host-webserver`, `dsh-client-modules`, `dsh-client-ui-model-selection`: `0.4.0-rc.1` |
| Declared Node engine | `^24.22.3 || >=26.13.1` |
| Node for broad probes | `D:\node\node.exe` v24.15.0 (outside declared range; warning observed) |
| Supported runtime rerun | `E:\DSH\DeepSeek Harness.exe` with `ELECTRON_RUN_AS_NODE=1`, bundled Node v24.22.3, running the isolated RC1 CLI Host; this is not the desktop GUI or the shared profile |
| Isolated DSH_HOME | `D:\dby\Documents\_dsh-persistent-rc1-runtime\_home-probe` |
| Live transport | isolated local Host on `127.0.0.1:3687`; real headless Microsoft Edge controlled by Playwright; local mock OpenAI-compatible endpoint on `127.0.0.1:8799` |
| Desktop baseline | `E:\DSH\resources\app.asar\dsh` = `0.4.0-alpha.1`; untouched. No desktop RC1 installer was located; the RC1 check is the official npm CLI artifact. |

The disposable scratch directory, raw JSONL request logs, and mock/LLM profile configuration live outside this repository. Only the small screenshot and this reproducible analysis are published. The mock is not a real provider and these were not paid model calls.

## API and loading comparison: alpha.1 to RC1

Comparison used installed package source and declarations from both versions, not release notes alone. Alpha sources were read from the desktop asar; RC1 sources were read from the isolated installation. No RC1 delta removed a service used by this plugin.

| Contract used by the plugin | RC1 observation | Compatibility consequence |
| --- | --- | --- |
| `ctx.agents.create`, `ctx.goals.get/disarm/create/edit/pause/resume/block`, Goal view and phases | Methods and view fields remain available. `agentLoop.create` was removed, but this plugin does not call it. | Goal creation, clarification, pause/resume, round activation and completion still use the supported path. |
| `ctx.llm.prepareCall(config, signal, configure)` | Signature and effective call behavior remain; observed changes are image/content type maps. | Goal clarifier and streaming calls still work through `prepareCall`. |
| `ctx.systemPrompt.section` / `getSectionOrder` | Section API remains. RC1's agent dispatcher supplies the agent in its assembled context. | Policy and goal-context sections still inject; `persistent_rest` policy appears in the observed round prompts. |
| `ctx.tools.register`, tool definition, output render | Existing independent Host definitions remain compatible. | `persistent_rest` and `persistent_status` were exposed and executed in real rounds. |
| `ctx.commands.register` | Register handler/default contract unchanged. | No migration needed. |
| `ctx.webServer.register` with legacy prefix route | Legacy `kind: 'prefix', path, handler(req, res, peer?)` is still supported and returns a disposer. | `/persistent-mode/api` GET/POST works without changing the server integration. |
| `ctx.agents` / `ctx.agentTeams.setEnabled` | `AgentRegistry` and `TeamService.setEnabled` remain; Team `defaultEnabled` became a volatile getter. | Agent lookup and team enable/disable remain valid. |
| Client module registration | RC1 split the boot graph, but the queued/live loader still accepts `window.__ModuleLoader__.load({ id, factory })`. | The existing bundle mounts without a loader rewrite. |
| Conversation input model slot and native model selector | Our `dsh-pw-root` / `dsh-pw-chip` mounts in the real session composer. The picker opens, shows the mock route and exposes native effort controls. | Slot props and picker integration still work; no visual or runtime code rewrite was necessary. |
| Dependencies | cordis, cosmokit and timers advanced (notably cordis `4.2.2-alpha.3` to `4.3.0`, cosmokit `1.10.2-alpha.3` to `1.11.0`, timers `1.3.2-alpha.3` to `1.4.0`). | No incompatibility surfaced through import or the real Host/client path. |

One pre-existing UI rule looked surprising during probing: selecting an effort tier while Persistent is enabled first disables Persistent, then delegates model effort selection to native DSH. It is intentional in `src/pw_component.js` (`commitChoice`), predates RC1, and was preserved rather than reported as an RC1 defect.

## What changed in v0.8.0

- `package.json`: version `0.8.0`; optional `npm run test:rc1` -> `node smoke.rc1.mjs`. No new runtime dependencies.
- `smoke.rc1.mjs`: 21 assertions against the **actually installed** RC1 package versions, exported service methods, native client selector contract, and our plugin/client loader markers. It does not download DSH and is not a substitute for CI's offline stubs.
- `README.md` and `docs/README.zh.md`: latest version, precise verification scope, isolated-run caveat, and optional contract-smoke setup. Earlier release history is retained.
- `docs/rc1-resting-0.8.0.png`: real screenshot from the supported Node v24.22.3 isolated RC1 run, showing the plugin picker open on the resting timer UI with the mock route and a native goal still active.
- **No changes to `index.js`, `client.js`, `src/`, permission declarations, network destinations, pricing/consent text, or license.** The existing three offline suites and build workflow remain the release gate.

## Verification commands and observed results

Run from the repository root, with `node` representing `D:\node\node.exe` and `git` representing `D:\Git\cmd\git.exe`:

```powershell
node --check index.js
node --check client.js
node --check smoke.rc1.mjs
node smoke.goal.mjs
node smoke.host.mjs
node smoke.client.mjs
node scripts/build-client.mjs
git diff --exit-code -- client.js
$env:DSH_RC1_ROOT = 'D:\dby\Documents\_dsh-persistent-rc1-runtime'
npm run test:rc1
```

The three existing suites pass unchanged: GOAL SMOKE OK (9 groups), HOST SMOKE OK (39 groups), CLIENT SMOKE OK. `client.js` is byte-identical to the published v0.7.0 baseline after deterministic rebuild. Syntax checks pass. `npm run test:rc1` prints `RC1 CONTRACT SMOKE OK — @deepseek-ai/dsh 0.4.0-rc.1, 21 contracts checked`. The same contract smoke also passes with `DSH_RC1_ROOT` set and `ELECTRON_RUN_AS_NODE=1` using the bundled Node v24.22.3 executable.

The existing GitHub Actions workflow still covers offline build/diff/check/tests on its configured Node version; RC1 is deliberately not downloaded in CI. It remains useful to set `DSH_RC1_ROOT` explicitly on a machine with the official installation for the contract check.

## Isolated runtime acceptance

### Supported Node v24.22.3 rerun (authoritative RC1 flow)

The official RC1 CLI Host was launched from the isolated prefix with Electron-as-Node v24.22.3, its own DSH_HOME, the local mock route configured only in the disposable profile, and no shared desktop/profile changes. In headless Edge:

1. The real composer showed our plugin chip `Mock RC1 / Low` (the plugin's `dsh-pw-root`, not an imitation native label). Opening it showed the plugin picker, native effort controls, Agent Teams control, and the `启用 Persistent 模式` button.
2. Clicking `启用 Persistent 模式` changed the button to `关闭 Persistent 模式` / pressed and the chip to `Mock RC1 / Persistent`, and displayed the plugin footer `等待目标`.
3. I submitted `[MOCK_REST] 请验证 RC1 定时唤醒。` through the real composer. The Host invoked our tool and ran a real goal in session `session-a1f1b8cd-f9d3-4f8f-9c0f-2f6ddca33981`, goal `goal-8e1fbaca-fb8c-4d95-8d24-5cc69b13bd51`. The mock replies deliberately call `persistent_rest` with `wakeAfterSeconds: 6` on successive goal rounds; this exercises the timer without depending on a paid provider or on a human click.
4. Authenticated browser `GET /persistent-mode/api/status?sessionId=...` returned HTTP 200 with `ok: true`, `enabled: true`, `phase: "resting"`, `goalPhase: "active"`, `activation: "disarmed"`, `roundsStarted: 10`, `lastError: null`, and a live rest record (`rest-6e8200f9-63cc-4884-8d74-f55280397f3d`, `wakeAt - startedAt = 6000` ms). The native transcript already showed automatic continuation rounds after the rest reminders. The captured screenshot later showed 12 rounds and the resting panel with a countdown and wake reason.
5. An archived sample contains 18 new model requests from this supported runtime, including successive native `<goal_round>` prompts at round 1, 2, 3, 4 and the plugin's `persistent_rest` tool result reminders. Raw sample: outside the repository at `D:\dby\Documents\_dsh-persistent-rc1-runtime\evidence\rest-timer-probe-electron-node.jsonl`, with state beside it. The native agent repeated-call warning is expected because the mock deliberately sends the same rest tool call every round; it is not a plugin failure.
6. With no session selected, the status endpoint returned HTTP 400 with `{ "ok": false, "error": "sessionId must be a non-empty string" }`. This is expected input validation, not a plugin load error. The plugin's chip was already mounted in that clean page.

> The evidence page is populated by `MOCK_REPLY` and labeled `Mock RC1`; it is a real DSH Host/client integration against a deterministic local provider, not a claim about a production model or billing.

### Broader probes on available D:\node v24.15.0

These extra cases predate the supported-engine rerun and used the available older Node, so they are supporting evidence rather than the strict engine proof:

- Plugin toggle produced the expected `/persistent-mode/api/toggle` POST; the clean UI was mounted and enabled.
- Native effort selection and Agent Teams switch were exercised. Team enable returned HTTP 200 (`/api/agentTeams/setEnabled`), the trigger reflected the Team state, and native model-effort selection returned HTTP 200. Toggling effort while Persistent was on followed the intentional auto-disable rule described above.
- A plain-reply probe (no completion tool call) exposed the existing bounded goal loop: the real Goal clarifier ran, the native Goal was created, and automatic rounds advanced with `persistent_status` and `persistent_rest` in the available tools. I stopped it after the archived sample of 70 mock requests / 67 reported rounds; the state record had goal `goal-972ce308-89fd-454d-a808-5c9b97bc9947`. This run proves API integration, not a test that a real assistant will ever complete a goal. The mock was then changed to disarm via `persistent_rest`.
- A second timer sample recorded 35 new mock requests for 16 native continuation rounds and repeated rest records with a 6000 ms wake delta. This is the same behavior rechecked on the supported runtime above.

Raw supporting logs/state are under `D:\dby\Documents\_dsh-persistent-rc1-runtime\evidence` (not versioned; scratch evidence only). I stopped only the isolated Host, mock backend, and own browser session. The shared desktop was not restarted and no claim is made that it loaded this source.

## Runtime variants and limits

- **Node engine:** the broad probe used v24.15.0 although RC1 declares `^24.22.3 || >=26.13.1`; npm emitted `EBADENGINE`. The supported-runtime rerun uses bundled Electron Node v24.22.3 and independently confirms plugin mount/toggle, goal creation/rounds and timed `persistent_rest` wake. Team/effort probes were only in the older-Node run and in the installed-package contract checks. Electron-as-Node is still a CLI Host launched from the npm package, not an install or run of the RC1 desktop app.
- **No upstream regression found:** this is a support-verification update. There is no source fix to point to because none of the suspected alpha-to-RC1 removals was used by the plugin or failed in the real path. The new smoke adds durable warning checks for future RC1-specific drift.
- **Provider and platform:** only Windows was exercised; the model was a deterministic local OpenAI-compatible mock, not a real model, credential, network provider, billing path, or live team backend. The screenshot is mock evidence, not production UI copy.
- **Desktop/profile:** the shared desktop stayed on alpha.1 and was not upgraded or restarted. Nothing was installed into the active user profile. A fresh package refresh/restart of the actual user instance remains the user's deployment step.
- **Tests are not absolute proof:** all checks passed for the exercised paths. HOST/CLIENT/GOAL smokes use stubs by design; the new smoke checks installed exports and shapes, while the real isolated Host/browser flow covers wiring. No paid-provider, long-duration, or non-Windows compatibility claim is made.

## Release references

Version: **v0.8.0**. Source: `https://github.com/KingDariaDu/dsh-persistent-mode`. Release/tag: `v0.8.0` (annotated tag and public GitHub Release, published from the verified commit). Install guidance is in [README.md](../README.md) and [docs/README.zh.md](README.zh.md).