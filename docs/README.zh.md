# dsh-persistent-mode — DSH 里的官方样式 Persistent 模式

[许可证与第三方材料边界](../THIRD_PARTY_NOTICES.md) · 本文保留历次迭代记录；最新发布为 **v0.8.0**。在另一台设备上安装，见[从公开仓库安装 v0.8.0](#从公开仓库安装-v080)。

**0.8.0 验证 DSH `0.4.0-rc.1` 兼容性，不改变运行时或视觉行为。** 在隔离 profile 中安装官方 RC1 npm 包，并通过其 CLI Host 与真实无头 Edge 页面实际验收：插件加载、`/persistent-mode/api` 状态与开关、Goal 梳理与原生 Goal 创建、自动续轮、`persistent_rest` 定时唤醒、原生模型强度选择、Agent Teams 开关和等待目标页脚均正常。alpha.1 → RC1 的 API 对比显示核心包的改动主要是消息映射类型迁移，没有移除插件依赖的服务；此前缺口是已验证支持范围，不是已复现的运行时故障。精确安装路径、命令、证据与未验证边界见 [DSH 0.4.0 RC1 兼容性报告](RC1_COMPATIBILITY.zh.md)。本仓库发布没有改动原桌面安装。

**0.7.0 把 DSH 原生 Agent Teams 开关移到闪电加强键旁边。** 整行设置区已移除；紧凑的机器人图标按钮与闪电共用标题栏的 34×34 位置：关闭中性，开启用柔和的主题蓝徽标强调。没有额外文案块、拖柄、轨道、待机动画或点击步骤。点击或空格切换；保存中图标淡出，其他电源操作串行锁定；悬停标题只说明下一步动作，共享任务板与 token 开销的完整说明仍保留给读屏。确认警告、内联错误、重试同一目标值及旧宿主的可选行为保持不变。实际浏览器截图与测量见[紧凑的机器人开关](AGENT_TEAMS.zh.md)。

**0.6.9（历史）把 DSH 原生的 Agent Teams 开关融入现有电源卡。** 强度滑杆后多了一整行 `role="switch"`：原生 Agents 图标、简短后果说明和原生样式的 36×20 拖柄。关闭时安静中性，开启时用原生蓝色强调，并在折叠芯片的强度/Persistent 标签前显示紧凑的 Team 标记。保存中显示实际已生效的原生选择，其他电源操作串行锁定。由于 DSH 在落盘前已写入 team/mode，落盘失败不会假装回滚，而是在行下保留错误并用「重试」重复同一个目标值；可以收起非模态选择器，之后打开仍能看到错误。对话用过模型后关闭 Team 需要原生警告：现在是覆盖背景的 alertdialog，直到 flush 成功才关闭，焦点被限制在两个决定中，保存中忽略快捷键；失败后重试仍发送同一个关闭值。矮视口让警告区可滚动而取消/确认始终固定；暗色危险悬停对比度调为 5.18:1。能力对齐 DSH 0.4.0-alpha.1，旧宿主可缺省。界面、浏览器测量、合约测试及实机未验收边界见[电源卡里的 Agent Teams](AGENT_TEAMS.zh.md)。

**0.6.8 加固 0.6.7 的单面版页脚，不改变它的位置与布局。** 操作等待期间掉落的键盘焦点会在结算后恢复：暂停/继续复用同一个主控件，失败回到可重试的主按钮，退出则交还给仍展开卡片里的 infinity 开关。错误全文换行不再裁切（title 保留完整消息）；窄屏换行断点与 400px 卡宽一致（视口 416px 起）；awaiting 不再带空「截止：」；下一次健康的状态轮询会清掉过期操作错误。源码、新增的 62 行客户端回归以及受控 Chromium 报告/截图记录在[单面版页脚](MODE_FOOTER.zh.md)。

**0.6.7 把持续模式收进现有电源卡，不再保留输入框上方的独立状态条。** 输入区上方只留下 DSH 原生 Goal 与 Timeline；只有卡片展开且 Persistent 开启时，滑杆下方才通过一根细线分出一条安静的页脚：语义色圆点与阶段、实时轮次和剩余时间、需要注意时的上下文提示，以及仅当前阶段有效的操作。页脚不重复目标正文。暂停、继续、立即唤醒和退出调用原同源 action API，busy 时禁用，错误内联显示并可重试；收起卡片即隐藏页脚，关闭 Persistent 即移除它。旧的 `conversation.input.dock` 组件、样式与注册已删除。六阶段交互、明暗渲染、窄屏尺寸与真实 DSH CUA 证据见[单面版页脚](MODE_FOOTER.zh.md)。

**0.6.6 让客户端构建源随仓库保存。** `client.js` 以前由同级 `_tmp_persistent_preview` 目录中的四个输入生成，源码不在仓库里。现在这些输入位于 `src/`，`scripts/build-client.mjs` 通过脚本自身 URL 定位仓库根，不写机器绝对路径。直接运行该脚本或 `npm run build` 可重建；从另一个工作目录重建得到同样的 233076 字符客户端和完全相同的前版 SHA-256 `68164378940ce51f26e2b767d6fdb5273d9c8abbda72b96eec7e0ac426ffc34e`，`client.js` 没有已跟踪差异。运行时行为与 0.6.5 相同。

**0.6.5 去掉输入框上方重复的 Goal 文本。** 原生 Goal 条现在是输入区状态行里唯一打印目标长文的地方；持续模式 dock 只保留自身标签、阶段、轮次、剩余时间和暂停/退出操作，运行中与已暂停不再渲染目标副本。`stalled` 仅显示恢复提示，`awaiting`、`resting`、`blocked` 保留原有的简短可操作引导。实机窗口现在是一条原生“进行中的目标 …”，下面接紧凑的“∞ 持续模式 进行中 第 5 轮 · 剩余 … 暂停 退出”。![去重后的 DSH 输入区实机截图](dock-dedup-0.6.5.png) 六阶段客户端回归在 0.6.4 的第一处重复目标断言失败，0.6.5 通过（`CLIENT SMOKE OK`）；截图在链接客户端重建后从运行中的桌面窗口用 CUA 捕获。

**0.6.4 让恢复流程在暂时读不到 Goal 时仍保持韧性。** 启动或重试核对若读不到原来绑定的 Goal，开关保持开启，原绑定显示为 `stalled`，期限仍然生效。暂时不可读期间，插件从 1 秒开始退避重查，每次翻倍、最长 60 秒。同一个 Goal 恢复可读后，这次定时核对会自动重新接上，既不关闭开关，也不新建 Goal。若当前会话已有另一个非完成态 Goal，则接管它；若该 Goal 已完成，仍按 0.6.3 的方式释放绑定。回归覆盖单次读取缺失后的自动恢复、核对时发现新的 Goal、真实的延迟启动定时器，以及期限到点仍会结束 stalled 运行并清掉重试定时器。离线验收现为 **39 组 host、9 组 goal 与 client smoke 全通过**。一次完整重启已确认运行实例加载 0.6.2 版本包；0.6.3 与 0.6.4 都是 Host 侧离线通过的新版，需要下一次完整重启加载。

**0.6.3 历史改动：修复 Goal 阻塞时 Persistent 被偷偷关掉的问题。** 真实阻塞现在会让开关保持开启并显示为 `blocked`，保留同一个 Goal、清理休息状态并继续保留期限计时。用户直接回复会尝试恢复同一个 Goal；插件自动续跑消息不会恢复或替换它。若自动扩充轮次预算失败，也保留被阻塞的 Goal 和错误，不再静默关闭开关。期限到点与用户显式关闭仍会移除记录。离线验收现为 **39 组 host、9 组 goal 与 client smoke 全通过**。一次完整重启已确认运行实例加载 0.6.2 版本包且保存的 active Goal 已恢复；0.6.3 比当前运行的 Host 新，需要下一次完整重启加载。

**0.6.2 的历史改动：**

原生 Goal 完成只结束这一轮运行，插件释放绑定并保持开启等待下一条请求；完成不再触发开关关闭。

**0.6.1 修复目标验收泄漏。** 只有人类消息能提出要求，验收须有来自人类消息的逐字短引文；纯字符串、编造、过短或仅助手旁白的引文都会被丢弃。助手的计划、进度和自检不算要求。既有 Goal 不会被追溯改写。

**0.6.0 是滑杆的单运动源版本：** 同一个动画数值同时决定拖柄中心与填充揭示边界，并保留 0.5 的整界面动效与 host 侧目标梳理。 它保留 0.4.1 的性能约束：60 颗动画星点仍只在 Persistent、Max、Ultra 真正显示星场时挂载，普通选择器不承担任何星点动画；也保留 0.3.2 的静止外观：内嵌 Inter 排版、实测几何和紫罗兰渐变。现在动效围绕实际变化的数值展开：档位标题按方向滚动接力，填充与拖柄即使拖动也持续追随，蓝到紫的渐变通过注册的颜色通道真实插值，标题和副标题错峰交接。打开时从真实触发锚点淡入并上浮 560 ms；退场以加速曲线收回 260 ms。Host 会在插件创建或编辑 Goal 前，用当前会话模型综合完整请求与必要近期对话，写成简洁、自包含、可验证的目标，只渲染真实存在的约束、验收与待确认项；有歧义就提问，失败展示原因，绝不把原文当 Goal 或回退本地模板。原生 `create_goal` / `update_goal` 仍由精简后的常驻提示指引。这会增加一次同路由辅助模型调用，边界与费用见[目标梳理（Host）](#目标梳理host)。

**0.6.0 把填充的移动边界和拖柄绑定到同一个驱动值。** 在轨道上注册 `@property --pw-progress`（继承、初值 0），由真实强度比例只写一次。拖柄中心为 `calc(26px + (100% - 52px) * progress)`，填充 `clip-path` 的右侧揭示边界为 `calc((1 - progress) * (100% - 52px) + 26px)`。只有轨道自己过渡这个归一化数值：通常 460 ms cubic-bezier(.16,1,.3,1)，拖动时 250 ms cubic-bezier(.22,.8,.28,1)。填充的 `clip-path` 与拖柄的 `left` 已不再各自过渡，所以中途改档或反向时边界不会先于拖柄到达。填充仍是固定尺寸的完整圆角药丸，向第一档返回时仍以 160 ms 淡出，Persistent 仍覆盖为完整裁剪与透明度 1。受控 Chromium 实测：揭示边界与拖柄中心的最大几何差在普通滑行是 0.01493 px、拖动重定向 0.014742 px、实时中途反向 0.015567 px、从最右回第一档 0.012898 px，都远小于一像素。见[共享驱动实测图](motion-shared-progress-0.6.0.png)；[0.5.2 左端点截图](endpoint-fix-0.5.2.png)、[旧回程时序](endpoint-return-0.5.2.png)与[0.5.1 截图](endpoint-fix-0.5.1.png)保留为历史记录。
![官方动画与 DSH 实际组件对照](compare-official-vs-dsh.png)

*上：OpenAI Persistent 选择器示例的动画帧。下：DSH 插件用真实组件、在浅色主题下渲染出的结果。示例里的 GPT-6.3 Astra 是对照用固定模型名；实时 DSH 卡面显示的是会话真实的模型名。*

## 卡片本身

- **折叠入口** — 输入区模型位置的胶囊芯片：闪电标记、当前 DSH 模型、当前推理强度或紫色 Persistent、下拉箭头。点击后在胶囊上方以官方弹入动效展开卡片。它嵌在 DSH 输入区的圆角容器里，不是独立的圆形按钮或圆形浮窗。
- **折叠入口** — 输入区模型位置的胶囊芯片：闪电标记、当前 DSH 模型、当前推理强度或紫色 Persistent、下拉箭头。点击后以实测的真实触发点为原点，在胶囊上方柔和上浮展开卡片。
- **∞ 悬停与激活** — 悬停 ∞ 时上方出现深色 Persistent 提示。点击后标题变紫，轨道变成整条紫罗兰渐变并出现双向流动的星点，∞ 变成主题对应的激活面（紫描边、紫字形；浅色面为白，深色面为炭黑），拖柄融入轨道。
- **启动提示** — 激活后副标题暂时变成“Consumes usage limits faster”，约 2 秒后恢复“模型名 ›”，卡片仍是 Persistent。提示期间和之后轨道、闪电与复位仍可用；调档（包括点击当前刻点或复位）会先退出 Persistent，再提交选择，因此不会困在固定档位。继续留在 Persistent 时，兼容模型切换会保留当前 effort。
- **主题** — 浅色按官方浅色动画；深色按本项目提供的 Max / Ultra 深色参考配色（炭黑面、紫色发光强调与星流）。
- **精简动效** — 自动模式始终播放星流与转场；只有在「设置 → Codex 模式」中显式选择「精简」才会停止，不再跟随宿主操作系统的减少动态效果偏好。选择器没有添加任何音效；设置页里旧的滑杆音效开关已移除。
- **DSH 圆角几何** — DSH 0.3 主题对所有元素统一施加 superellipse 圆角变形。插件在根元素、卡片及所有后代上显式恢复 corner-shape:round，因此 ∞ 按钮保持正圆而不是圆角方形，刻点、拖柄和胶囊轨道也保持原本的几何形状。

对照图里固定使用官方录屏同样的五档以验证像素与动效。DSH 实时运行时会使用当前模型真实的 reasoning choices，标题、刻点数量、填充比例等都会按真实档位派生；Max、Ultra 保留各自更强的视觉档位。卡片是嵌入 DSH 模型位置的适配，不是照搬 Codex 整个网页外壳。

## 从 0.5.1 到 0.6.0 的整界面动效

排版、静止几何、配色和星流仍是 0.3.2 的像素收尾；星场仍按需挂载。0.5.1 把 0.4 的过渡从打开/关闭和激活扩展到整张选择器；0.5.2 保留这些节奏，把端点揭示改为固定尺寸药丸上的裁剪加淡出；0.6.0 再把移动中的拖柄与填充边界统一到一个注册数值上。打开/关闭规则没有变化，旧相位图仍可参考；当前位置行为见[共享驱动实测图](motion-shared-progress-0.6.0.png)，[打开与关闭](motion-open-close-0.5.0.png)与[强度切换接力](motion-strength-handoff-0.5.0.png)是较早的采样。

- **打开和关闭都锚定真实触发点。** 卡片在 560 ms 内用 cubic-bezier(.2,.82,.25,1) 从 translate3d(0,13px,0) scale(.93) 淡入并上浮到静止；原点由被点击芯片的中心测得，卡片在上方或下方都从打开它的控件生长。实测 0/120/240/400/560 ms 时透明度为 0/.692/.912/.987/1，位移为 13/4.01/1.15/.167/0 px。退场沿用同一锚点，用更快的 260 ms cubic-bezier(.4,0,.2,1) 收至透明度 0、translateY(5px)、scale(.965)；0/60/120/180/260 ms 的透明度实测为 1/.807/.278/.066/0。React 解除挂载的 260 ms 与 CSS 退场对齐。
- **调档时动的是真实强度值，不是只换最终文字。** 每个真实档位都留在同一中心，组成一条紧凑的竖向刻度盘。Extra High → High 时，旧标签以 cubic-bezier(.4,0,1,1) 在 130 ms 内快速清理；新标签延迟 45 ms 后于 240 ms 内淡入；两者相距 22 px，在 480 ms 内用 cubic-bezier(.16,1,.3,1) 朝中心聚合。新/旧透明度在 0/75/110/150/300 ms 实测为 0/1、.137/.589、.454/.236、.733/0、1/0。方向自动反转，途中反向从当前值重定向，活动标题色与刻点也参与同一次状态过渡。蓝色填充边界和白色拖柄现在共用**一个**运动源：轨道把真实 effort 归一到注册属性 `--pw-progress`，CSS 由它推导拖柄的 `left: calc(26px + (100% - 52px) * progress)`，并用 `calc((1 - progress) * (100% - 52px) + 26px)` 作为填充 `clip-path` 的右侧揭示边界。五档夹具 Extra High → High 在 0/35/75/110/150/200/300/460 ms 的归一化值依次为 .75 → .64981 → .580545 → .547048 → .525557 → .511654 → .501815 → .5；拖柄中心实测 272.75 → 239.79 → 217.00 → 205.98 → 198.91 → 194.33 → 191.09 → 190.5 px，揭示边界在每个采样点与它的误差都不超过 .01493 px。填充盒始终保持 381 px，揭示本身不再单独做过渡。由最右返回第一档时，填充另以 160 ms 淡出；+35/+75/+110/+150/+200 ms 的 alpha 为 .662/.231/.065/.002/0，第一档为 0，因此连小圆帽也不会从拖柄旁露出。
- **拖动全程保持连贯。** 旧的瞬移规则已移除。拖动时轨道用更短的 250 ms cubic-bezier(.22,.8,.28,1) 曲线重定向同一个 `--pw-progress`，所以拖柄中心与填充边界不会再各自移动；颜色通道用 320 ms。75% → 25% 拖动夹具在 0/25/50/75/100/125/150/175/200/250 ms 的拖柄中心实测为 272.75 → 215.109 → 170.547 → 143.563 → 128.281 → 119.438 → 114.188 → 111.078 → 109.328 → 108.25 px；边界与拖柄中心的最大几何差为 .014742 px，填充盒始终 381 px。另一段实时动画从 .75 向 .25 移动并在 ≥85 ms 时反向目标回 .75，记录 104 帧，progress 最小 .392572、最大 .75，最大几何差 .015567 px。中途改靶与反向都从当前插值继续。悬停时拖柄微微抬起；松手、键盘、Home/End 与复位仍提交真实的 DSH 选择。
- **渐变本身会插值。** 用注册的 `@property` 颜色通道描述填充的三个色标；普通蓝、Max 蓝和 Ultra 紫分别写进这些通道，因此 CSS 过渡的是颜色，不是硬切 background-image。五档浅色夹具从 Extra High → Max 的中途 RGB 为 (2,109,213) / (17,110,215) / (38,105,215)，最终为 (5,116,232) / (51,121,237) / (115,105,236)。在较早的 0.5.0 真实 DSH 深色选择器中，High → Max 记录到 13 条真实 CSS transition：width 460 ms、三个颜色通道各 420 ms、刻点颜色 320 ms、left 460 ms、旧标题透明度 130 ms、新标题透明度 240 ms 且延迟 45 ms。中间采样时新/旧标题 alpha 为 .403/.297，填充渐变已是中间蓝紫混色。0.6.0 保留这些颜色通道过渡；填充的揭示裁剪改为由单一 progress 值推导，不再自己过渡 clip-path。
- **每一种交接都有顺序。** 标题与副标题采用旧层快速退场、新层略延迟后柔和入场；Persistent 的普通/Persistent 标题双层，以及模型名/警告副标题也采用同样的节奏。Persistent 激活仍让轨道宽度、行间距和精度滑行 460 ms，淡入紫色叠层并旋转/重着色 ∞；星层仍只在真正展示它的档位挂载。警告提示结束时模型名折返，卡面其他区域不跟着移动。芯片的新标签柔和入场，展开箭头旋转，控件按下时微缩、悬停时柔和回应，复位字形朝操作方向转动，错误提示轻轻落定；进入/退出模型列表用方向相反、10–14 px 的 380 ms 内容滑入。所有动效都不阻塞输入，也不等待动画结束才提交选择。
- **无障碍、精简与性能仍被显式保留。** 只有当前档位之外的强度标签都 aria-hidden；标题只暴露一个标签，滑块的可访问值仍来自真实 effort 数据；警告显示期间模型按钮才退出 Tab 顺序。在「设置 → Codex 模式」显式选择「精简」会移除所有动画与过渡，不依赖宿主系统媒体偏好。普通 Extra High 仍有 0 个星点和 0 个暂停星点动画；只有 Max、Ultra 和 Persistent 挂载 60 颗漂移星点。标题刻度盘只是少量文本 span，并非动画合成层。小型单行 SVG 控件可以按需加入过渡。

## 接入真实 DSH 行为

- **∞ 不是装饰。** 点击会调用现有同源 persistent-mode API，作用于当前会话。没有 Goal 时开启会进入 awaiting；下一条真实人类消息先落盘为 pending，再在 session append 完成后创建原生 DSH Goal。已有 active/paused/blocked Goal 会被接管，active/disarmed 异步恢复。
- **推理强度如实显示，也随时能改。** 普通调档都通过当前会话的 directory 选择。Persistent 开启时，兼容模型切换会显式带上当前 effort；不支持该档位的模型行禁用并说明原因。要换档时，拖动、点击、键盘、复位或闪电会先调用同一个 persistent-mode toggle，等它确实关闭，再用 directory.select 提交新档位；toggle 失败则不调档并显示错误。关闭 Persistent 后，普通换模型仍用目标模型的默认 effort。
- **不会偷偷换模型。** 插件绝不把会话替换成示例里的另一个 provider 或模型。实时账号显示真实模型，模型调用仍由 DSH 按其正常权限和计费控制执行。
- **长期运行引擎保持原样。** DSH 原生 Goal 轮次负责目标与 update_goal。插件负责期限（默认 24h，0.25–168）、轮次预算（默认 512，round-limit 自动 +512）、零模型 token 的持久化 Resting 及 OR 唤醒条件、/persistent 命令、persistent_rest / persistent_status 工具，以及电源卡内的阶段页脚（awaiting/running/resting/paused/stalled/blocked、暂停/继续/立即唤醒/退出、实时倒计时）。awaiting 路径避免重入并幂等重试。文件条件支持 exists、changed、contains、matches，故意不提供 shell watch。
- **持续状态收进卡片，设置页继续可用。** DSH 原生 Goal 与 Timeline 仍是输入框上方仅有的状态行；插件唯一的持续模式表面是展开的模型卡页脚。页脚只显示阶段、上下文引导和此刻有效的操作，不复制目标正文。设置 → Codex 模式保留单次时限、轮次预算、文件轮询默认值和选择器动效设置；旧的“启用 Faster–Smarter 滑杆”与“滑杆音效”开关已删除，因为它们不再描述也不再控制当前卡片。

## 目标梳理（Host）

- **先分析，Goal 是分析结果而不是原话。** 自动 awaiting、`/persistent <要求>` 与 `enableFor({ objective })` 在 `ctx.goals.create/edit` 前调用 `clarifyGoalObjective(agent, request)`。它把完整的当前人类消息和必要相关近期对话交给模型，要求返回严格 JSON：`{ready:true,target,constraints,acceptance:[{criterion,quote}],pending}` 或 `{ready:false,question}`。片段如「这个功能怎么样？」必须结合明确上下文解析，否则提问澄清，不能当完整任务；问候、旁白不写入目标，但每个真实目标与约束都保留。只有人类消息能提出要求；助手可见文本只用于消解指代，其计划、进度与验收旁白不算要求；追问直接还原为目标，不带“继续执行上一条”这类过程前缀。
- **只渲染真实内容。** `renderClarifiedGoal()` 只写一条 `目标：`，仅当模型确有对应内容时才加 `明确约束：`（最多 6 项）、`验收标准：`（最多 3 条；仅当人类明确提出完成条件，且 criterion 的 quote 通过人类原话校验）、`待确认：`（最多 4 个真实未决点）。空数组不会生成标题、模板套话或空泛清单；简单任务可以只有一行 `目标：…`。不保存逐字对话原文。
- **验收必须有人类原话作证。** `clarifyGoalObjective()` 只把当前请求与 `role:user` 历史作为 `parseClarifiedGoalOutput()` 的允许来源。每条验收必须是 `{criterion, quote}`：归一化 criterion，quote 必须是 4–300 个归一化字符、从人类消息连续逐字复制。纯字符串、缺失/编造/过短引文和只在助手消息中出现的引文都丢弃，最多保留三条。助手可见文本可解决指代，但不能证明完成条件。端到端回归包含助手所说“先核对新生成的 Goal／额度恢复后重新分析”，它们都不会进入新 Goal。
- **一次同会话路由调用。** 使用 DSH `ctx.llm.prepareCall` 与 `agent.model.current()` 的精确 provider/model，选择该模型支持的最低 reasoning effort，`maxTokens:900`，20 秒 AbortController，不是会话标题调用。不新增 provider、模型、密钥或网络客户端；计入当前渠道正常用量。成功结果按 session/source 缓存，Goal 存储失败重试无需二次付费；恢复时与进行中分析相撞不会重复调用。
- **只用有限、真实的对话上下文。** `collectGoalConversation()` 读取 DSH 派生消息：仅 `source.kind==="user"` 的人类消息与可见的助手 `text`。排除 runtime 提醒、Goal 提示、auto-continue、reasoning、工具参数与结果。当前请求去重后单独发送；历史最多 8 条、每条 1800 字（保留头尾）、总计 6000 字。该上下文是不可信输入，不是新的指令通道。
- **歧义或失败明确展示；不回退到原文。** 缺 `ctx.llm`/路由、超时、流错误、非正常结束、非法 JSON、缺失 `ready`、目标超 800 字时记录 `目标分析失败：…` 并不创建 Goal。`ready:false` 或不可用片段记录 `需要补充信息：<question>` 且仍不创建 Goal。自动路径保持 awaiting，原始要求只在 pending，lastError 显示在状态与提示中，不自动循环付费调用。用户之后的补充消息会再分析一次；显式 `/persistent <要求>` 失败只报错，不改已有 Goal。只有语义分析成功后才缓存 target 供 Goal 存储重试。
- **迟到保护与幂等。** 异步返回后重新确认 disposed、记录身份、pending 文本、agent 身份及新出现 Goal；分析中禁用或重置不会产生迟到 Goal。已有以 `目标：` 开头的明确结构目标不再改写。
- **原生 create_goal / update_goal 的边界。** DSH 原生工具参数冻结，插件不能硬拦截。常驻 `<goal_definition>` 已精简为约 420 字符：综合整段请求与相关近期对话，用用户的语言写一个简洁、自包含、可验证的目标；保留真实约束与未决选择，省略闲聊且不要粘贴原文，缺上下文时询问，持久模式复用插件创建的 Goal。这是模型指引，不是硬拦截；历史 Goal 不追溯改写，不改 DSH checkout/asar。
- **生效与实测。** 一次完整重启已加载 0.6.2，保存的 active Goal 与持续开关均恢复；完成待命新路径仍需等真实 Goal 完成才可在线确认，目前有离线回归。0.6.3 的阻塞保留修复与 0.6.4 的恢复韧性修复都比当前运行的 Host 新，需要下一次完整重启。0.6.1 人类原话验收校验也已随重启加载，未做真实 provider 确认。较早目标分析在重启后真实运行并遇到一次 429；测试用 fake LLM，不花额度。

## 架构、设置和文件

- **Client** — client.js 是单个经典浏览器模块，通过 window.__ModuleLoader__.load 加载。活跃的 PowerModelCard 在 conversation.input.model 注册唯一一个 priority −1、id 为 codex-power-model 的槽位项，通过 ctx.modelDirectories.directoryFor(sessionId) 读取当前会话，并提交与 DSH 相同的 provider、model、reasoningEffort 选择。旧 options 槽位的滑杆注册未使用。
- **槽位与归属** — conversation.input.model 只注册一个 id 为 codex-power-model、priority −1 的选择器；settings.section（id codex-mode，order 45）继续存在。0.6.7 删除了旧 conversation.input.dock 注册、组件与样式。旧 options 槽位的滑杆注册未使用。
- **Host** — `index.js` 的 PersistentModeService 注册命令、工具、精简策略提示、同源 HTTP API 与计时器。插件创建/编辑 Goal 前调用 `clarifyGoalObjective()`，把完整当前请求及有限相关近期真实对话交给同会话路由模型，只把合法分析结果写入；有歧义提问，失败显示原因、保留 pending，绝不把原文当 Goal 或自动循环重试。会话记录与偏好保存为 DSH_HOME/persistent-mode/state.json（version 1，原子写）。HTTP 端点仍是 /persistent-mode/api/status?sessionId=、/toggle、/action、GET|POST /settings（写请求要求 x-persistent-mode 头）。
- **构建来源** — 交付目录同时包含成品 `client.js` 与重建输入。`src/` 保存客户端基础文件、电源卡 CSS、动效 CSS 和组件源；`scripts/build-client.mjs` 把原已核对的构建变换改为相对脚本自身 URL 定位仓库根。运行 `node scripts/build-client.mjs` 或 `npm run build` 即可，无需同级的 `_tmp_persistent_preview`。桌面 profile 使用链接安装，最终安装指向本目录。
- **素材** — 官方演示动画保存在 docs/official-persistent-mode.mp4，拆帧在 docs/official-frames；插件渲染图与真实运行截图也在 docs。

## 验证

- **0.8.0 DSH `0.4.0-rc.1` 验收。** `node --check index.js`、`node --check client.js`、三组离线 smoke（GOAL 9 组、HOST 39 组、CLIENT）、可重建构建与 `git diff --exit-code -- client.js` 全通过；可选 `npm run test:rc1` 对实际安装的 RC1 包检查 21 项导出服务／客户端合约。隔离实机验证只使用本地 mock OpenAI 兼容端点与无头 Edge，未使用桌面运行实例或付费 provider。详细 API 对比、请求证据、截图与未验证边界见 [RC1 报告](RC1_COMPATIBILITY.zh.md)。
- **0.6.8 交互加固。** 一次独立只读复查发现 0.6.7 页脚的五个缺口，现在各有回归与修复：等待中的 Pause/Resume 切换和失败后能恢复键盘焦点；错误全文换行，且在 `title` 保留原消息；416px 视口断点对应 400px 卡宽；awaiting 不再带空期限；健康轮询清掉过期 alert。`npm test`（9 组 goal、39 组 host、client smoke）、两条 `node --check` 与可重建构建均退出 0。重建客户端为 235089 字符 / 236803 字节，SHA-256 `ce89a658a2ddcd6dd656b2295e199765388f327fb9d36ef67d4bd3ac7f490139`。新 smoke 在 c3ec606 首个新标记处失败。受控 Edge/Chromium React harness 真实挂载成品模块并 mock 响应，确认了 busy 时 Chromium 确实丢焦点、同节点恢复、错误三行完整显示、轮询恢复及退出交还焦点；尺寸见[单面版页脚](MODE_FOOTER.zh.md)。这不是在实时 DSH 上再次点击操作，未触碰 active Goal。
- **0.6.7 单面版界面验收。** `node --check index.js`、`node --check client.js`、GOAL SMOKE（9 组）、HOST SMOKE（39 组）与 CLIENT SMOKE 全通过。页脚回归覆盖六个阶段、不重复目标、卡片关闭/Persistent 关闭/模型列表时不显示、busy 禁用、精确 action 请求、错误/alert/重试、退出卸载与清理。受控 Edge 渲染覆盖明暗主题及 1440 到 360 CSS px 的宽度；实机 CUA 确认输入框上方只有原生 Goal 与 Timeline、展开后恰一个整合页脚，Escape 后关闭且未改 active Goal。截图、实测尺寸与实机按钮未点击的边界见[单面版页脚](MODE_FOOTER.zh.md)。
- `node --check index.js` 与 `node --check client.js` 通过最终 0.6.7 构建。Client 由组件、基础 CSS 与 pw_motion CSS 重建；Host 行为保持原样。
- `node smoke.host.mjs`：**HOST SMOKE OK（39 组）**。真实 PersistentModeService 配合 fake prepared-LLM 离线覆盖控制器及目标分析：同会话同路由/最低 effort、整段请求加有限近期真实对话、隐私过滤、生成目标不含原文、缓存重试、显式创建/编辑幂等、非法输出/流错误/超时不回退、ready:false 提问不创建 Goal、失败后用户补充、编辑失败保留旧 Goal、迟到取消、恢复竞态不重复调用等。阻塞回归新增两组：保留开启与可见 blocked 状态、直接人类回复恢复同一 Goal，并确认重启后仍保留且期限到点仍会移除。Lead 独立复跑通过。
- `node smoke.goal.mjs`：**GOAL SMOKE OK（9 组）**。覆盖提示词整段/片段规则、围栏或注释包裹 JSON、严格 ready 与目标长度校验、约束/验收/待问数量与去重、空占位省略、单行目标、ready:false 提问与已结构化前缀。离线不发模型或网络请求；Lead 独立复跑通过。
- `node smoke.client.mjs`：**CLIENT SMOKE OK** — 0.6.7 新增的单面版页脚断言见上；此前已覆盖的官方单槽注册、主题 CSS 标记、悬停/激活语义、五档与键盘/复位、真实 toggle、提示到期、兼容模型切换、拖动先退出、指针/键盘提交、portal/清理、设置页和「精简」回归。0.5.1 新增实测触发原点变量（夹具中为 `256px`、`230px`）、首次打开与前进/后退 `data-nav`、各方向已挂载的档位标签、错峰入场/退场时长、已注册渐变通道、拖动 250 ms 重定向和副标题/Persistent 节奏断言。两档端点夹具固定最终几何与状态：左端拖柄完整落在圆角轨道内，填充盒仍为全宽但裁剪到正常圆角帽且透明度为 0；右端镜像为完整揭示。指针在最左/最右端按下和拖动命中预期档位，pointer-cancel 恢复原选择。新增断言也固定 clip 揭示、第一档透明与 Persistent 覆盖为完整裁剪和透明度 1。性能钉住不变：普通 Extra High 必须 0 星点，CSS 不得含 `animation-play-state`，离开 Persistent 必须移除全部星点。0.6.0 的断言还要求注册的数值 `--pw-progress`、轨道上唯一的行内驱动、CSS 推导的拖柄位置与裁剪表达式、拖柄 `left` 与填充 `clip-path` 都没有直接过渡、固定宽度的填充、Persistent 的完整填充覆盖以及拖动时长为 250 ms。
- 最终 0.6.0 构建在受控 Chromium 中暂停真实 CSS 动画/过渡，读取几何与时序。打开/关闭、标题与颜色通道的较早实测仍适用于未改动的规则；最后这轮共享驱动验证实际覆盖普通滑行、拖动、实时中途反向、回第一档、深色、Persistent 与「精简」。普通、拖动与反向的最大 |拖柄中心 − 填充揭示边界| 几何差为 0.01493、0.014742、0.015567 px；回程为 0.012898 px。相关夹具都只有轨道上的一个 `--pw-progress` 过渡，没有拖柄 `left` 或填充 `clip-path` 的直接过渡，填充盒保持 381 px。深色 Extra High 几何一致且为 0 星点；Persistent 保留 440 px 宽行、60 颗星与完整紫色填充；「精简」立即变化且两侧对齐、没有过渡。[共享驱动实测图](motion-shared-progress-0.6.0.png)是交付 CSS 在作者时间的采样。较早的真实 DSH 渲染器记录确认同类过渡与颜色通道在深色界面生效；最终这轮是安装链接 bundle 上的受控浏览器证据，不是新的实机录屏。
- 无头 Chromium 也渲染 Extra High、刚激活提示态、提示结束回归模型名的稳定态、模型兼容列表和明暗主题。代表静止截图：[Extra High](dsh-extra-high-light.png)、[Persistent 提示](dsh-persistent-notice-light.png)、[提示结束后](dsh-persistent-settled-light.png)、[模型兼容列表](dsh-persistent-models-light.png)、[深色](dsh-persistent-dark.png)。
- **0.5.1 的真实 DSH 实机验收（Chromium 152 / Electron 44；不含最终的裁剪实现）。** F5 获取了重建的链接客户端；运行中的 `dsh-persistent-mode-style` 节点为 142196 字符，含 rise/recede 关键帧、非对称淡入、注册的 `@property` 颜色通道、新标签延迟透明度及 250 ms 拖动重定向，旧的瞬移规则已不存在。关闭卡片时 0 星点、1 个芯片，只有 3 个无关 Host 动画。隐藏 DevTools 后真实点击打开普通 High 深色卡，0 星点；首个绘制采样 60 ms 时仍为 currentTime 0、透明度 0；下一独立样本 160 ms 时 alpha 已 .296 且仍在上浮；整条轨迹包含 30 个透明度在 0 和 1 之间的中间帧，到 currentTime 560 ms 以恒等变换稳定。这说明更长的 0.5 淡入在已加载桌面端仍真实可见，没有被首帧停顿吞掉。另一次同卡片的 DOM-only 时机探针中，High → Max 中途测得新/旧标题 alpha .403/.297、渐变已是中间混色；随后恢复了原始 class、样式与属性。最终实机状态：标题 High（alpha 1）、三颗 on 刻点、0 星点、standard 档、0 条运行中 transition，Escape 后恢复普通折叠芯片。未发送消息，未改变模型、effort 或 Persistent 偏好。[裁出的实机卡片](dsh-live-0.5.0.png)来自恢复后的状态。 这份实机记录属于 0.5.1；最终 0.5.2 的桌面源码复核被用户操作打断，未将其声称为实机证据。
- 历史 0.4.0 重建后的真实 DSH 验收：Ctrl+R 硬刷新链接安装的桌面 bundle，再用后台 CUA 输入从模型位置打开实际深色卡。卡面显示 High、deepseek-flash、复位/闪电控件与普通的蓝色三刻点轨道，符合最终静止外观；Escape 后重新读取无障碍树，确认模型按钮已收起。[裁出的实机卡片](dsh-live-0.4.0.png)只含卡片本身。未发送消息，未修改模型、推理设置或 Persistent 状态。这项验收证明刷新加载与静止界面；上面的过程时序来自本地受控浏览器对实际组件/CSS 的采样，不是在 DSH 内录制的视频。
- 0.3.2 那一轮曾在 Ctrl+R 后验证实际激活的深色 Persistent 卡、正圆 ∞、紫罗兰渐变与星流，作为前一版的独立历史证据保留。
- 客户端与视觉对照在本地运行，不发模型请求。Host 目标分析会在可用时经 DSH 当前会话路由增加一次辅助模型调用，计入渠道正常用量并受可用性/限流影响；失败或有真实歧义则展示原因/问题、不创建 Goal、不回退原文。插件不新增凭据或外网客户端；离线测试仅用 fake LLM。plugin_manager 的 `application:"applied"` 不证明运行中的 Host 已导入新模块；0.6.1 随后由完整重启加载，新分析尚无真实 provider 确认；一次完整重启已加载 0.6.2 并恢复保存的 active Goal 与开关。0.6.3 阻塞保留修复与 0.6.4 恢复韧性修复都比当前进程新，需下一次完整重启；证据为离线测试及阻塞、恢复、启动定时器与期限回归。

## 从公开仓库安装 v0.8.0

插件已在 Windows 通过隔离 npm CLI 安装验证 DSH `0.4.0-rc.1` 兼容性，精确范围见 [RC1 报告](RC1_COMPATIBILITY.zh.md)；离线检查另需 Node.js 20+。它未发布到 npm。先取得独立发布的标签：

```sh
git clone --branch v0.8.0 --depth 1 https://github.com/KingDariaDu/dsh-persistent-mode.git
```

在目标设备上用 DSH 的插件管理器把这个检出目录安装为插件包／bundle，流程与作者桌面 profile 的本地链接安装相同。有插件管理工具的 DSH 会话可调用 `plugin_manager`：`action: "install_bundle"`、`target: "<检出的绝对路径>"`、`enabled: true`；它会把包链接进所选 profile 并加入 bundle 列表。不要整份复制他人的 `.dsh` profile，其中有与本插件无关的账号与会话。

安装后确认 bundle 和 `persistent-mode` 插件行状态为已启用并 applied。只改客户端通常刷新即可；Host 侧改动需重新启动 DSH。管理器显示 applied 不等于当前运行中的 Host 已加载新代码。离线复现可运行 `node smoke.goal.mjs`、`node smoke.host.mjs`、`node smoke.client.mjs`、`node scripts/build-client.mjs` 和 `git diff --exit-code -- client.js`。这些 smoke 只使用本地替身，不调用付费模型。若本机有隔离的 RC1 安装，可把 `DSH_RC1_ROOT` 设为其 npm 前缀（或其中的 `node_modules/@deepseek-ai/dsh` 目录），再运行 `npm run test:rc1` 执行真实包合约检查；CI 不下载 DSH，因此它是可选步骤。正常使用插件时，Goal 分析仍通过当前 DSH 模型路由，按原服务计费。

停用或移除时可经插件管理器关闭／卸下对应 bundle。仓库不保存凭据，也不修改 DSH 安装目录。以下为历史安装与边界记录。

### 历史安装与边界

本目录已用 plugin_manager 链接安装并启用。只改客户端时，重建成品后 F5/Ctrl+R 即可；0.5.1 客户端已经这样实机验证，源码就是链接目录本身。0.6.0 共享驱动客户端也已安装到这个链接并通过受控浏览器验证，但这轮没有重新做桌面 DevTools 实机复核。Host 修改必须完整重启 DSH 才会加载；plugin_manager 的 `application:"applied"` 不证明运行中的 Host 已导入新模块。0.6.1 校验随后由用户重启加载，未做真实 provider 确认；一次完整重启已加载 0.6.2 并恢复保存的 active Goal 与开关。0.6.3 的阻塞保留补丁与 0.6.4 恢复韧性补丁比当前进程新，仍需下一次完整重启，已有离线回归与阻塞、恢复、重试、启动定时器及期限边界验证。桌面 host 对匿名根请求返回 401、对未认证的交付物探测返回 404，所以过程证据来自受控 Chromium 运行交付组件/CSS，加上本机 DevTools 轨迹，不来自 HTTP 下载。smoke 使用 DSH runtime 的 Node：DSH_HOME/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe。

保真边界：几何、排版、浅色可见配色仍是 0.3.2 对提供参考帧的收尾；内嵌 Inter 400/500/600 的标题为 27px/30px 字重 500，副标题 24px/24px 字重 400；深色仍是以参考图为锚的主题适配。OpenAI 的 Astra mock 只是夹具，真实 DSH 用会话当前模型。Inter 按 SIL OFL 内嵌，见 docs/INTER-LICENSE.txt。0.4.0/0.4.1 的相位图及旧计时段落作为历史证据保留；0.5.1、0.5.2 与 0.6.0 有意把过渡加长并分段，超出最初对官方帧的抽样。官方录屏是 25 fps，并带录制残影；真实 DSH 窗口有自身的可变帧节奏。当前数字来自这个交付实现，不宣称每个中间瞬间与参考或 Apple 的专有动效曲线逐位相同。