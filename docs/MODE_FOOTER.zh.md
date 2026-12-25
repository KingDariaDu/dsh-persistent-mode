# 把持续模式收进现有卡片：单面版页脚（0.6.7）

0.6.7 删除输入框上方的独立持续模式条。现在每个视觉表面只负责一件事：DSH 原生 Goal 负责目标正文，DSH Timeline 负责任务进度，现有模型卡负责 Persistent 开关、实时状态与操作。

| 表面 | 唯一职责 |
| --- | --- |
| 原生 Goal 条 | 目标正文及其原生操作 |
| Timeline | DSH 任务进度，保持原样 |
| 折叠的模型芯片 | 继续显示当前模型与 Persistent 状态 |
| 展开的模型卡与页脚 | 阶段、实时轮次/期限元数据、当前阶段提示、此刻有效的操作 |

选择器收起时，输入框上方只剩 DSH 原有的两行，没有插件的额外界面：

![实机关闭卡片：原生 Goal、Timeline 和仍显示 Persistent 的模型芯片，没有独立状态条](mode-footer-live-closed.png)

此时展开模型卡，熟悉的滑杆下方才出现一条安静的页脚：

![实机展开的 DSH 模型卡，持续模式状态与操作整合在底部](mode-footer-live-open.png)

两张图都是在真实 DSH 桌面窗口、原生 Goal 进行中时用 CUA 截取后裁出的；系统叠加层在左上方，不在这两张裁图里。信息层级刻意压在电源控件之下：一根细分隔线、语义色圆点与阶段、等宽数字的元数据，右侧最多两个胶囊控件。

## 状态与操作

页脚只在 Persistent 已开启、卡片已展开且仍处于主电源视图时存在。折叠芯片与模型列表都不显示它。它不在可见文字中重复目标，也不把目标放进根节点的提示；根节点 title 只有截止时间，以及 Resting 时的唤醒条件。

| 阶段 | 圆点/阶段颜色（浅色 → 深色） | 辅助说明 | 操作 |
| --- | --- | --- | --- |
| `active` 进行中 | `#1b7b52` → `#72d6a3` | 第 N 轮 · 剩余时间 | 暂停、退出 |
| `paused` 已暂停 | `#9a5a08` → `#f0bd6d` | 第 N 轮 · 剩余时间 | 继续、退出 |
| `awaiting` 等待目标 | `#9a5a08` → `#f0bd6d` | 发送下一条消息，作为持续目标 | 退出 |
| `resting` 等待唤醒 | `#2765b5` → `#8dbcff` | 等待原因/唤醒条件 · 剩余时间 | 立即唤醒、退出 |
| `stalled` 需要恢复 | `#b43748` → `#ff9099` | 自动续跑未就绪，点击「继续」恢复 | 继续、退出 |
| `blocked` 已阻断 | `#b43748` → `#ff9099` | 目标已阻断，点击「继续」重新启动 | 继续、退出 |

暂停/继续/唤醒是淡中性填充的主要药丸，放在最前；退出是更轻的幽灵按钮。颜色只表示阶段，不新增呼吸或循环动画；悬停、聚焦、按下反馈沿用按钮规则，并在用户选「精简」时移除过渡。

操作发出后，store 的 busy 状态立即禁用两个按钮，阻止重复点击。成功后页脚保持挂载并显示返回的新阶段；退出将 enabled 置为 false，因此收起页脚但保留展开的卡片。操作被拒绝时保留原阶段，以内联 `操作失败：…`（role="alert"）显示原因，按钮恢复可用以便重试。页脚只调用原同源 `/persistent-mode/api/action`，传会话 id 与 `pause`、`resume`、`wake` 或 `stop`，没有另建动作通道。

## 排版、尺寸与无障碍

- **安静层级：** 顶部细分隔线在浅色为主题墨色 11%，深色为白色 11%。阶段 13px/20px、字重 600；元数据 12px 等宽数字；辅助说明 12px/17px，超长省略并保留 title；按钮 12px/18px、高 30px、水平内边距 11px。根节点上间距 20px、线后上内边距 13px、两列间隔 16px。
- **适配已有卡面：** 屏幕宽度充足时，active/paused 的整卡为 512×260 CSS px；有说明或错误为 512×270。页脚固定 464px 宽，普通 44px 高，有辅助说明 54px。明暗主题尺寸一致；元数据、提示和错误在桌面宽度无溢出。
- **窄屏自然换行：** 卡宽不超过 400px 时，状态文案占满第一行，操作右对齐落到第二行。360px 下页脚宽 296px：active 高 74px、blocked 高 94px，无水平溢出，说明未被裁切。480px 仍保持单行（页脚 416px；文案 298px + 按钮 102px）。
- **可访问语义：** 根节点为 `role="group"`，名称为「持续模式」；圆点装饰性 `aria-hidden`；阶段与元数据是活文本。每个操作都是原生 `type="button"`，可见文字与 title、aria-label 一致；错误用 alert。卡片的 Escape 关闭与卸载清理保持原样。

## 视觉记录

![浅色主题：进行中](mode-footer-active-light.png)

![深色主题：进行中](mode-footer-active-dark.png)

![深色主题：等待目标](mode-footer-awaiting-dark.png)

![浅色主题：等待唤醒及原因](mode-footer-resting-light.png)

![浅色主题：操作错误内联显示](mode-footer-error-light.png)

这些是用交付的组件与 CSS 在受控 Edge/Chromium 中渲染出的真实画面：1440×1000 视口、2× DPR，等待打开动效在 1350ms 稳定后截取。模型名是 smoke 夹具，不代表真实账号；实机位置以上面两张 DSH 桌面裁图为准。

## 实现与验收

- `src/pw_component.js` 新增 `PowerPersistentFooter`；`PowerModelCard` 只在最终电源视图旁挂载它。`src/pw.css` 负责页脚几何、主题色与窄屏断点；`src/pw_motion.css` 只加按钮按压与悬停过渡。`src/client.v0.2.0.backup.js` 已删除旧 DockButton/PersistentDock 和 `conversation.input.dock` 注册，独立 dock 的声明与样式已不在成品 `client.js` 中。
- `scripts/build-client.mjs` 的电源卡截取终点改到 `settings.section`（旧注册移除后原终点不存在）。成品 `client.js` 为 232911 字符、234625 字节（SHA-256 `137faa6a7fd86dbc976aa828ba84e48c412e158567d2812f97a1924f2fad28f1`），只来自仓库内输入。
- 离线验收：`node --check index.js`、`node --check client.js`、`node smoke.goal.mjs`（9 组）、`node smoke.host.mjs`（39 组）、`node smoke.client.mjs` 全部通过。客户端回归断言旧 dock 源码/CSS 与槽位注册消失；关闭卡片、Persistent 关闭和模型列表视图均无页脚。六阶段分别验证唯一 group、本地化阶段、元数据、提示、截止时间、文字与 title 无目标副本、圆点语义、按钮文字/顺序/主按钮强调。另行验证 busy 禁用、精确 action 请求与阶段变化、退出卸载、错误 alert 与重试、卸载清理。
- 实机验收：运行中的桌面窗口先显示输入框上方只剩原生 Goal 与 Timeline，模型芯片仍为 Persistent；展开卡片后，无障碍树恰有一个具截止说明的「持续模式」group，显示进行中、第 13 轮与剩余时间，并且恰好一个暂停、一个退出按钮。Escape 后模型芯片 expanded=false，原生 Goal 仍 active，持续偏好未动。真实按钮未在实机点击，因为会改变正在运行的工程 Goal；动作行为由离线 store 合约及 DOM 交互烟雾测试覆盖。
- 未登录的网页探测只得到页面 401、猜测资源路径 404，因此不声明独立核对过运行中 bundle 的哈希。已在已运行的桌面窗口看到新界面，与重建后的链接文件一致；旧设计仅作为[修改前对照](dock-before-2x.png)保留。
