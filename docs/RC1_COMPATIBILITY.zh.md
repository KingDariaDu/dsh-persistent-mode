# DSH 0.4.0 RC1 兼容性报告 — v0.8.0

日期：2026-12-27（Asia/Hong_Kong）。范围：`dsh-persistent-mode` v0.8.0，以 v0.7.0 为发布基线。

## 结论

**DSH 0.4.0 RC1 已通过兼容性检查和隔离运行时验收；没有复现 RC1 引起的运行时故障，因此 v0.8.0 不对 `index.js` 或 `client.js` 做猜测性修改。** 这是一次已验证支持范围的发布：加入针对真实安装包的合约测试、差异分析、可复查验收证据和更新后的安装说明。既有交互行为、外观、安全模型与 MIT 许可不变。

阅读结论时请注意两个边界：

- 桌面现有安装 `E:\DSH\resources\app.asar\dsh` 是 **0.4.0-alpha.1**，没有升级、没有重启、没有用它证明 RC1 行为。验收对象是独立的官方 **npm CLI** 安装。
- 前期较广的实测先用了本机 `D:\node\node.exe` v24.15.0，低于 RC1 声明的引擎范围，npm 给出 `EBADENGINE` 警告；随后用 Electron-as-Node 自带 v24.22.3（满足声明范围）重跑了核心持续模式验收。区别见[运行环境与边界](#运行环境与边界)。

## 实际 RC1 来源与安装位置

| 项目 | 实际值 |
| --- | --- |
| 官方包 | `@deepseek-ai/dsh@0.4.0-rc.1`，tarball：`https://registry.npmjs.org/@deepseek-ai/dsh/-/dsh-0.4.0-rc.1.tgz` |
| 安装 | `npm install @deepseek-ai/dsh@0.4.0-rc.1 --prefix D:\dby\Documents\_dsh-persistent-rc1-runtime`，exit 0，668 个包；当时 D:\node 触发引擎警告 |
| RC1 包路径 | `D:\dby\Documents\_dsh-persistent-rc1-runtime\node_modules\@deepseek-ai\dsh` |
| 版本证据 | 该包 `package.json` 为 `0.4.0-rc.1`；`lib/bin.js --version` 输出 `0.4.0-rc.1` |
| 声明引擎 | `^24.22.3 || >=26.13.1` |
| 前期较广实测 | D:\node v24.15.0，超出声明范围，出现 npm 警告 |
| 满足引擎的重跑 | `ELECTRON_RUN_AS_NODE=1` 的 `E:\DSH\DeepSeek Harness.exe`，内置 Node v24.22.3，执行隔离 RC1 CLI Host；不是桌面 GUI，也不是共享 profile |
| 隔离 DSH_HOME | `D:\dby\Documents\_dsh-persistent-rc1-runtime\_home-probe` |
| 实测通道 | `127.0.0.1:3687` 的隔离 Host；Playwright 控制的真实无头 Edge；`127.0.0.1:8799` 本地 mock OpenAI 兼容端点 |
| 未动的桌面 | `E:\DSH\resources\app.asar\dsh`，`0.4.0-alpha.1`。未找到桌面 RC1 安装包，本次用的是官方 npm CLI 包。 |

原始 JSONL 请求、临时 mock/profile 配置及隔离运行时位于仓库外的一次性验收目录，不随仓库发布；仓库只提交截图、报告、测试和文档。mock 不是真实模型服务，没有付费调用。

## alpha.1 → RC1 的 API 与加载差异

对比读取了实际安装包源码和声明，而非仅依赖 changelog。核心结论是 RC1 没有移除本插件依赖的服务。

| 契约 | RC1 实际情况 | 影响 |
| --- | --- | --- |
| `ctx.goals` 的 create/edit/pause/resume/block/get/disarm 与 Goal 字段 | 方法、phase、revision、blockedReason、activation 等仍可用。删除的是 `agentLoop.create`，本插件不调用它。 | 梳理、创建、暂停/恢复、原生续轮与完成路径仍成立。 |
| `ctx.llm.prepareCall(config, signal, configure)` | 签名与有效行为保持；相关改动为 image/content 类型映射。 | Goal 分析器与真实流式调用正常。 |
| `ctx.systemPrompt.section` / `getSectionOrder` | 接口保持；RC1 的 agent 调度在组装现场提供 agent。 | 策略与目标上下文仍注入；实测轮次提示含 `persistent_rest` 策略。 |
| `ctx.tools.register`、工具契约与输出渲染 | 插件使用的独立 Host 定义仍兼容。 | `persistent_rest`、`persistent_status` 已真实暴露并执行。 |
| `ctx.commands.register` | 注册契约未变。 | 无需迁移。 |
| legacy prefix `ctx.webServer.register` | 仍支持 `kind: 'prefix'`、`path`、`handler(req,res,peer?)` 并返回 disposer。 | `/persistent-mode/api` GET/POST 无需修改。 |
| `ctx.agents` / `ctx.agentTeams.setEnabled` | AgentRegistry、setEnabled 仍在；Team 的 defaultEnabled 改为 volatile getter。 | 查找 agent 与团队开关仍兼容。 |
| Client 加载 | boot graph 拆了模块，但排队/激活加载器仍接受 `window.__ModuleLoader__.load({ id, factory })`。 | 不改加载器即可挂载。 |
| 输入区 model slot/选择器 | 真实会话输入区显示我们自己的 `.dsh-pw-root` / `.dsh-pw-chip`，选择面板正常打开。 | slot props 与原生模型/强度集成仍可用，不必改外观或运行时代码。 |
| 依赖 | cordis、cosmokit、timers 升级（如 cordis 4.2.2-alpha.3→4.3.0、cosmokit 1.10.2-alpha.3→1.11.0、timers 1.3.2-alpha.3→1.4.0）。 | 真实导入、Host、client 路径未出现不兼容。 |

一个看似异常的现象是既有有意行为：Persistent 开启时把推理强度切到其他档，会先自动退出 Persistent，再交由原生 DSH 选择强度。它在 RC1 之前的 `src/pw_component.js` `commitChoice` 中已存在；本次保留，不能把它当作 RC1 缺陷。

## v0.8.0 修改内容

- `package.json`：版本 `0.8.0`；新增可选脚本 `test:rc1` → `node smoke.rc1.mjs`。没有新增运行时依赖。
- `smoke.rc1.mjs`：21 项断言，直接动态导入真实安装的 RC1 包，检查版本、服务方法、原生客户端选择器标记以及我们插件的 Host/Client 加载标记。不下载 DSH，不取代 CI 的离线替身测试。
- `README.md`、`docs/README.zh.md`：更新版本、安装标签、精确验收范围、环境边界及可选检查方法，保留历史记录。
- `docs/rc1-resting-0.8.0.png`：来自满足引擎的 Node v24.22.3 隔离 RC1 实测。截图里是本地 mock 路由、真实原生目标与打开等待状态的插件面板。
- **`index.js`、`client.js`、`src/`、权限声明、网络目的地、费用/同意提示和许可均未改。** 三组既有离线 smoke 与可重建构建仍是发布门槛。

## 验证命令与结果

在仓库根目录运行（下文 node 指 `D:\node\node.exe`，git 指 `D:\Git\cmd\git.exe`）：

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

结果：既有 GOAL SMOKE OK（9 组）、HOST SMOKE OK（39 组）、CLIENT SMOKE OK；可控重建后 `client.js` 对 v0.7.0 基线仍字节一致；语法检查通过；`npm run test:rc1` 输出 `RC1 CONTRACT SMOKE OK — @deepseek-ai/dsh 0.4.0-rc.1, 21 contracts checked`。同一合约 smoke 用 `ELECTRON_RUN_AS_NODE=1` 和声明范围内的 Node v24.22.3 也通过。

GitHub Actions 现有工作流继续做离线构建、diff、语法和测试，不自动下载 RC1。实际机器可设 `DSH_RC1_ROOT` 指向前缀或其中的 `node_modules/@deepseek-ai/dsh` 后运行 `npm run test:rc1`。

## 隔离运行时验收

### 满足引擎的 Node v24.22.3 重跑（权威 RC1 流程）

用官方 RC1 CLI 包、隔离前缀、独立 DSH_HOME、仅该一次性 profile 内的 mock 路由启动；使用真实无头 Edge 操作。

1. 输入框出现我们的 `Mock RC1 / Low` 芯片（`.dsh-pw-root`），非仿冒的原生标签。打开后可见插件面板、原生强度档位、Agent Teams 开关与 `启用 Persistent 模式`。
2. 点击启用后按钮显示 `关闭 Persistent 模式`/pressed，芯片为 `Mock RC1 / Persistent`，插件页脚显示 `等待目标`。
3. 经真实输入框提交 `[MOCK_REST] 请验证 RC1 定时唤醒。`。Host 真正调用了我们的工具，在会话 `session-a1f1b8cd-f9d3-4f8f-9c0f-2f6ddca33981` 创建原生目标 `goal-8e1fbaca-fb8c-4d95-8d24-5cc69b13bd51`。mock 在后续每轮故意调用 `persistent_rest`，参数 `wakeAfterSeconds: 6`，无需人工点击即可验证定时器。
4. 已认证浏览器请求 `GET /persistent-mode/api/status?sessionId=...` 返回 HTTP 200、`ok:true`、`enabled:true`、`phase:"resting"`、`goalPhase:"active"`、`activation:"disarmed"`、`roundsStarted:10`、`lastError:null`，以及活动 rest 记录 `rest-6e8200f9-63cc-4884-8d74-f55280397f3d`，`wakeAt-startedAt=6000` 毫秒。原生会话已显示休息提醒之后的自动续轮；稍后截图显示 12 轮及带倒计时和原因的面板。
5. 此受支持运行时归档样本含 18 条新模型请求，能看到原生第 1、2、3、4 轮的 `<goal_round>` 以及插件 `persistent_rest` 的工具结果提醒。原始样本位于仓库外 `D:\dby\Documents\_dsh-persistent-rc1-runtime\evidence\rest-timer-probe-electron-node.jsonl`，旁边有状态快照。原生 agent 的重复调用提醒是 mock 故意每轮发同一工具调用所致，不是插件故障。
6. 无会话时手动 `/persistent-mode/api/status` 返回 HTTP 400 `{ "ok": false, "error": "sessionId must be a non-empty string" }`，属于预期参数校验；该空白页里插件芯片已挂载。

> 截图的回复是 `MOCK_REPLY`，路由标记为 `Mock RC1`。它证明真实 DSH Host/Client 的插件接线，不代表生产模型、费用或真实供应商。

### 可用 D:\node v24.15.0 上的更广探针

这些是在受支持引擎重跑之前的补充验证，不能代替上面的严格环境证明：

- 经 UI 启用 Persistent 正常产生 `/persistent-mode/api/toggle` POST；空白页插件正常挂载。
- 验证了原生推理强度选择和 Agent Teams 开关：开启团队返回 HTTP 200（`/api/agentTeams/setEnabled`），触发器显示 Team；调整强度由原生接口成功处理。Persistent 开启时切换强度的自动退出规则见上，是原有设计。
- 普通纯文本回复探针（不会调用完成工具）证明原生目标持续运行有上限：真实 Goal 分析器、原生目标创建、自动续轮，真实工具列表含 `persistent_status` 和 `persistent_rest`。归档到 70 条 mock 请求、界面 67 轮时我主动停止；状态记录中的目标为 `goal-972ce308-89fd-454d-a808-5c9b97bc9947`。这证明 API 集成，不表示真实模型一定会完成某个目标。之后 mock 改为通过 `persistent_rest` 解除激活进入等待。
- 定时器样本记录 35 条新 mock 请求、16 次原生续轮与多个间隔 6000 毫秒的 rest 记录；核心行为随后在受支持运行时重验。

原始补充日志与状态在 `D:\dby\Documents\_dsh-persistent-rc1-runtime\evidence`，仅作仓库外可复查证据。已停止隔离 Host、mock 和自建浏览器会话；没有重启共享桌面，也不声称桌面运行实例已加载本代码。

## 运行环境与边界

- **Node 引擎：** 较广的前期探针用 v24.15.0，低于 RC1 声明的 `^24.22.3 || >=26.13.1`，npm 有 `EBADENGINE`。之后 Electron-as-Node v24.22.3 独立确认了插件挂载/启用、原生目标创建续轮和定时 `persistent_rest` 唤醒。Team/强度开关只在旧 Node 探针和安装包合约测试中检查。Electron-as-Node 仍是 npm CLI Host，不是安装或运行桌面 RC1。
- **没有上游回归可修：** 这是验证支持范围的更新，不存在已复现的 RC1 故障或针对它的源码修复。新增 smoke 用来持续检查后续环境漂移，不夸大旧版测试覆盖。
- **平台与供应商：** 只实测 Windows；模型是本地确定性的 OpenAI 兼容 mock，没有真实模型、凭据、外部 API、计费或真实团队后端。截图是 mock 证据，不是生产外观验收。
- **桌面与共享 profile：** 共享桌面仍是 alpha.1，未升级、未重启；没有向活动用户 profile 安装。真实运行实例的刷新/重启升级是用户的部署步骤。
- **未验证范围：** 不声称付费供应商、长时间运行或非 Windows 的广泛保证。既有三套离线测试使用替身；新合约 smoke 验证真实导出形状，隔离 Host/浏览器验收验证接线，均不是数学意义上的保证。

## 发布引用

版本 **v0.8.0**；源码 `https://github.com/KingDariaDu/dsh-persistent-mode`；发布标签/公开 Release `v0.8.0`。安装说明见 [README.md](../README.md) 与 [docs/README.zh.md](README.zh.md)。