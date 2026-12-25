# 把 Agent Teams 放进现有电源卡（0.6.9）

0.6.9 把 DSH 原生的 **开启智能体团队协作** 设置带进自定义电源选择器。它不是另开一套风格的设置弹窗，而是在熟悉的卡面里多一行。原生语义、说明和警告文案对齐当前安装的 DSH 0.4.0-alpha.1 Agent Teams 插件；旧宿主没有对应投影时不显示这一行。

![浅色主题：电源卡内开启智能体团队协作](agent-teams-light.png)

## 一个状态，一个负责人

- **折叠的模型芯片**仍显示模型与强度。Agent Teams 开启时，在强度/Persistent 标签前多出原生 Agents 线形图标与紧凑的 Team 标记，无障碍名称也追加已开启；关闭时不加任何 Team 字样或图标。
- **展开的电源卡**负责开关。整行是原生 button、role=switch、aria-checked，不是孤立的小滑块。左侧是柔和圆角底上的 Agents 图标，中间是标题与一行简短后果说明，右侧才是 36×20 的开关轨道和 16px 白色拖柄。整行都能点，也只有一个键盘焦点。
- 简短说明是 **共享任务板协作 · token 开销更高** / **Shared task board · higher token costs**。原生完整说明仍放在该行 title 与关闭警告中。
- **滑杆与 Persistent 页脚保持原位。** Persistent 开启时 Team 行位于滑杆和底部页脚之间；页面不再多出一条独立状态条，也不重复 Goal 目标。
- 子会话隐藏 Team，与原生一致。没有 agentTeam/modelSelection 投影或没有会话钩子的旧宿主不显示坏控件。远端能力通过可选注入取得，只转发原生 setEnabled。

| 状态 | 外观与行为 |
| --- | --- |
| 关闭 | 低对比的中性轻微底色，拖柄在左，视觉重点仍在原有电源卡。 |
| 开启 | 沿用原生强调色家族：浅色 #4176e6、深色 #7aaaff。底色、描边与图标轻轻着色，拖柄平移 16px。没有新增呼吸或循环动画。 |
| 保存中 | aria-busy 且 disabled，显示的是原生有效选择；强度、模型、闪电、复位、∞ 与持续模式操作在保存期间串行锁定，连点不会重复发请求。 |

![深色主题：Agent Teams 与 Persistent 同时开启](agent-teams-persistent-dark.png)

## 原生契约：先生效，再确认落盘

DSH 0.4.0-alpha.1 的 agent-team setEnabled 在目标值不同于当前值时先追加 team/mode，然后 await sessions.flush。选择在落盘前就已经生效，原生开关消费的是 agentTeam.enabled 投影。本卡片遵循同一事实：等待开启时已显示开，等待关闭时已显示关，不会伪造一个原生并没有的回滚。

对话中关闭但 modelSelection.lastUsed 不为 null 时需要一次警告，即使现在已经关闭也一样；开启不需要警告。没有记录过模型选择时直接调用原生 bridge。返回 ok:false 时原样保留 error.message；Promise reject 取 Error.message。外面只加本地化前缀：**无法确认智能体团队协作设置已保存，请重试：…** / **Could not confirm the agent teamwork setting was saved. Try again: …**。成功清掉错误和重试意图。

普通开启或直接关闭失败时，错误紧贴整行显示在下方（role=alert，全文也写进 title），允许任意位置换行，并有 **重试 / Retry**。重试发送的是**原来想保存的值**：开启失败仍重试 true，直接关闭失败仍重试 false，不会反过来改动已经生效的选择。未弹确认框时，请求期间可以收起卡片；若结果在收起后失败，再次打开卡片仍能看到错误和同一个重试动作。切换会话会清掉过期的本地错误；旧会话的迟到响应不会写进新会话。

## 关闭确认是真正的模态决定

![浅色主题：关闭警告](agent-teams-confirm-light.png)

对话使用过模型后关闭 Team，卡片正文变成 alertdialog。标题、解释与缓存/开销警告完整沿用原生中英文文案。默认焦点在较安全的「取消」，破坏性按钮视觉更明确。点卡片外、点触发器都不能绕过。打开期间有覆盖全视口的固定遮罩位于卡片之下；捕获阶段拦掉外部 pointer/mousedown、滚轮和无关全局快捷键。Tab/Shift+Tab 只在两个决定间循环，不落回页面。空闲时 Escape 取消；保存中两个按钮 disabled，重复确认无效，Tab 停在忙碌的 alertdialog 上，不会掉到背景。

确认框有独立的生命周期，不随投影卸载：原生关闭会立即把 enabled 变成 false，但弹窗仍留在保存中，直到 flush 成功。返回 ok:false 或 Promise 拒绝时，警告不关，错误显示在框内，两个按钮恢复，焦点回到「确认关闭」，再点仍发送同一个 false。只有成功、取消、或保存前按 Escape 才关闭。这修掉了最初把弹窗绑在 enabled 上的竞态：慢关闭会提前拆掉警告，失败后所谓重试反而重新开启 Team。

卡片高度有视口上限；标题、说明、警告与错误在中间滚动，操作行固定可见。320×280 的英文长错误弹窗高 263.92px，内容区可视高度 186px、实际可滚动内容 324px；滚到底能读完整错误，两枚按钮始终在屏内。另在明/暗、中/英、320×280、360×320、480×360、1440×1000 共 16 组组合验证。暗色危险按钮 hover 是 #c13d51 白字，实测对比度 5.18:1。

![深色窄视口：滚动到错误位置，底部决定仍固定可见](agent-teams-confirm-narrow-dark.png)

## 失败提示贴着开关，而不是消失的 toast

![浅色主题：开启已生效、落盘失败，下方保留同值重试](agent-teams-error-light.png)

## 实现与证据

- src/pw_component.js：图标、整行 switch、可选投影钩子、pending/错误/重试状态、焦点交接、确认框、视口遮罩与 portal。src/pw.css：两套主题变量、开关几何、警告/错误/危险按钮与矮视口布局。src/pw_motion.css 只加控件与拖柄过渡和一条柔和错误入场，原有显式「精简」设置仍会关闭它们。双语字典与其他 PowerModelCard 文案放在一起。src/client.v0.2.0.backup.js 可选注入 remote:agentTeams，并把窄接口 setEnabled 传入卡片槽；scripts/build-client.mjs 输出到成品。
- **重建：** node scripts/build-client.mjs → 261588 字符、263644 UTF-8 字节，SHA-256 7c61b5c2a58e6d8785fb4235d86b0973c52aca1e95e027cd2370e406a00720e5。index.js 与 client.js 均通过 node --check。构建输入只来自仓库。
- **回归：** npm test 覆盖 9 组 goal、39 组 host 与客户端 harness。Team 用例验证可选缺失、根会话与两种子会话信号、关闭/开启语义与触发器标记、连点合并、保存期间其他控件锁定、远端 payload、结果失败与抛异常、收起再打开的保留错误、直接关闭和确认关闭、投影先关但失败仍留在弹窗、重试原值、成功清除 alert、取消/Escape/外部点击行为、Tab 循环与忙碌回落、焦点恢复、portal 与遮罩存在。原滑杆、电源卡、页脚和单面版结构仍在同一测试里。
- **负向对照：** 新客户端回归在未修改的 0.6.8（e20435d）归档上，第一个新增前置检查就失败：没有注入 pwTeamSetEnabled；当前实现全过。这说明测试确实驱动了 0.6.8 没有的行为。
- **真实浏览器渲染：** 用独立 Edge/Chromium 引擎加载交付组件与 CSS，2× DPR。1440×1000 时卡宽 512px；关闭/开启高 269px，Team 行高 57px。同时开 Persistent 后整卡 333px，原页脚高 44px。普通确认框 242px，失败态 270px；开启落盘失败的内联错误让普通卡长到 295px，没有裁切文案。中英、明暗、480 到 320px 共 72 组布局扫描中所有卡片在视口内，标签与提示自然换行；自动溢出检查仅报告既有入场标题动画的 26px 滚动高与 24px 框高，不是静止状态下的截字。
- **测量原始记录：** 操作行、遮罩、差对比度与窄屏滚动数值见 [0.6.9 浏览器审计](agent-teams-browser-0.6.9.json)。
- **未声称已完成：** 这些是受控 Chromium 画面与合约级 React DOM 交互回归，不是已在真实进行中的 Goal 上点过实机按钮。核验时桌面宿主正在展示用户另一项任务，没有操作其控件或切换会话。最终实机外观与点击闭环应在刷新后的新选择器里复核；仅看到插件 enabled/installed 不等于当前渲染器已加载本次更新。
