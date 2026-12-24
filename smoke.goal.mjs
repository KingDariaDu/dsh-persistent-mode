/** Offline tests for deterministic fallback and model-analysis parsing. No model or network is used. */
import assert from 'node:assert/strict'
import { analyzeGoalRequest, clarifyGoalRequest, isClarifiedGoalObjective, parseClarifiedGoalOutput, renderClarifiedGoal } from './index.js'

let checks = 0
function check(label, fn) {
  fn()
  checks += 1
  console.log('  ok ' + label)
}

const HEADINGS = ['目标：', '明确约束：', '验收标准：', '待确认：', '原始请求（范围与意图以此为准）：']
const SCOPE = '\n原始请求（范围与意图以此为准）：\n'
function assertObjective(objective, normalizedSource) {
  assert.ok(objective.startsWith('目标：'))
  assert.ok(isClarifiedGoalObjective(objective))
  let cursor = -1
  for (const heading of HEADINGS) {
    const at = objective.indexOf(heading)
    assert.ok(at > cursor, 'heading exists in order: ' + heading)
    cursor = at
  }
  assert.ok(objective.endsWith(SCOPE + normalizedSource), 'normalized request is the verbatim scope authority at the tail')
  assert.equal(objective.slice(0, -SCOPE.length - normalizedSource.length), objective.split(SCOPE)[0], 'only one scope-authority section')
}

check('empty input produces no goal objective', () => {
  for (const empty of [undefined, null, '', '   \r\n\t ', '\u200B\uFEFF']) assert.equal(clarifyGoalRequest(empty), '')
  assert.deepEqual(analyzeGoalRequest('  '), { source: '', core: '', constraints: [], ambiguities: [] })
})

check('Chinese greeting, polite wrapper, and thanks are removed from the goal but kept in the original', () => {
  const request = '你好，能不能帮我给设置页添加导出按钮？必须保留现有导入功能，且不要修改 client.js。谢谢！'
  const analysis = analyzeGoalRequest(request)
  assert.equal(analysis.source, request)
  assert.equal(analysis.core, '给设置页添加导出按钮？必须保留现有导入功能，且不要修改 client.js')
  assert.deepEqual(analysis.constraints, ['必须保留现有导入功能', '不要修改 client.js'])
  assert.deepEqual(analysis.ambiguities, [])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  assert.ok(objective.includes('目标：给设置页添加导出按钮？必须保留现有导入功能，且不要修改 client.js\n'))
  const policy = objective.split(SCOPE)[0]
  assert.ok(policy.includes('明确约束：\n- 必须保留现有导入功能\n- 不要修改 client.js\n验收标准：\n'))
  assert.ok(!policy.includes('你好'))
  assert.ok(!policy.includes('能不能帮我'))
  assert.ok(!policy.includes('谢谢'))
  assert.ok(!policy.includes('无额外明确约束'))
  assert.ok(!policy.includes('未选定选项'))
  assert.ok(!policy.includes('验收口径未量化'))
  assert.ok(objective.includes(request), 'original wording is retained word for word')
})

check('vague acceptance wording stays open under 待确认 instead of becoming a guessed requirement', () => {
  const request = '能不能帮我做一个好看的页面？风格要干净简洁，你决定就好，不要动 client.js。'
  const analysis = analyzeGoalRequest(request)
  assert.equal(analysis.core, '做一个好看的页面？风格要干净简洁，你决定就好，不要动 client.js')
  assert.deepEqual(analysis.constraints, ['不要动 client.js'])
  assert.deepEqual(analysis.ambiguities.map((item) => item.kind), ['vague', 'vague'])
  assert.deepEqual(analysis.ambiguities.map((item) => item.text), ['做一个好看的页面？', '风格要干净简洁'])
  assert.deepEqual(analysis.ambiguities.map((item) => item.label), ['验收口径未量化或依赖主观判断', '验收口径未量化或依赖主观判断'])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  const policy = objective.split(SCOPE)[0]
  assert.ok(policy.includes('待确认：\n- 验收口径未量化或依赖主观判断：做一个好看的页面？\n- 验收口径未量化或依赖主观判断：风格要干净简洁\n'))
  assert.ok(policy.includes('- 「待确认」中的未决点已获用户确认，或未被擅自决定并明确标为未决。'))
  assert.ok(!policy.includes('React'))
  assert.ok(!policy.includes('Vue'))
  assert.ok(!policy.includes('像素'))
  assert.ok(!policy.includes('阈值'))
  assert.ok(objective.includes('你决定就好'), 'delegated style choice remains in scope authority and goal text')
})

check('an undecided choice is listed, not silently resolved', () => {
  const request = '用 React 还是 Vue 实现这个页面，先别猜。'
  const analysis = analyzeGoalRequest(request)
  assert.deepEqual(analysis.constraints, [])
  assert.deepEqual(analysis.ambiguities, [{ kind: 'choice', label: '未选定选项', text: '用 React 还是 Vue 实现这个页面' }])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  const policy = objective.split(SCOPE)[0]
  assert.ok(policy.includes('待确认：\n- 未选定选项：用 React 还是 Vue 实现这个页面\n'))
  assert.ok(policy.includes('- 「待确认」中的未决点已获用户确认，或未被擅自决定并明确标为未决。'))
  assert.ok(!policy.includes('已选择'))
  assert.ok(!policy.includes('选用 React'))
  assert.ok(!policy.includes('选用 Vue'))
})

check('a choice the user explicitly delegated is not reported as an open question', () => {
  const request = '用 React 还是 Vue 都可以，实现一个导出按钮。'
  const analysis = analyzeGoalRequest(request)
  assert.deepEqual(analysis.ambiguities, [])
  assert.deepEqual(analysis.constraints, [])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  assert.ok(objective.startsWith('目标：用 React 还是 Vue 都可以，实现一个导出按钮\n明确约束：\n- 无额外明确约束；不得增加原始请求未提出的功能、范围或要求。\n'))
  assert.ok(!objective.includes('未选定选项'))
  assert.ok(!objective.includes('待确认：\n- 未选定选项'))
})

check('English framing and trailing courtesy are removed while explicit constraints and vague words are handled', () => {
  const request = 'Hi, could you please refactor index.js? Do not touch client.js. It should be reasonably fast and clean, with tests. Thanks!'
  const analysis = analyzeGoalRequest(request)
  assert.equal(analysis.source, request)
  assert.equal(analysis.core, 'refactor index.js? Do not touch client.js. It should be reasonably fast and clean, with tests')
  assert.deepEqual(analysis.constraints, ['Do not touch client.js'])
  assert.deepEqual(analysis.ambiguities, [{ kind: 'vague', label: '验收口径未量化或依赖主观判断', text: 'It should be reasonably fast and clean' }])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  const policy = objective.split(SCOPE)[0]
  assert.ok(policy.includes('明确约束：\n- Do not touch client.js\n验收标准：\n'))
  assert.ok(policy.includes('- 验收口径未量化或依赖主观判断：It should be reasonably fast and clean\n'))
  assert.ok(policy.includes('- 「待确认」中的未决点已获用户确认，或未被擅自决定并明确标为未决。'))
  assert.ok(!policy.includes('Hi, could you please'))
  assert.ok(!policy.includes('Thanks!'))
  assert.ok(!policy.includes('with tests, with tests'), 'request wording is not duplicated or invented')
})

check('a negative instruction and a parenthetical constraint are preserved without treating a polite question as a limit', () => {
  const request = '先不要动代码，列出三个方案，尽量简洁。'
  const analysis = analyzeGoalRequest(request)
  assert.deepEqual(analysis.constraints, ['先不要动代码'])
  assert.deepEqual(analysis.ambiguities, [{ kind: 'vague', label: '验收口径未量化或依赖主观判断', text: '尽量简洁' }])
  const objective = clarifyGoalRequest(request)
  assertObjective(objective, request)
  assert.ok(objective.includes('目标：先不要动代码，列出三个方案，尽量简洁\n'))
  assert.ok(objective.includes('- 先不要动代码\n'))
  assert.ok(objective.includes('- 验收口径未量化或依赖主观判断：尽量简洁\n'))
  const nested = analyzeGoalRequest('请不要改 client.js，实现导出（必须保留导入, 兼容旧格式）。')
  assert.deepEqual(nested.constraints, ['请不要改 client.js', '实现导出（必须保留导入, 兼容旧格式）'])
  assert.ok(nested.core.startsWith('请不要改 client.js，实现导出（必须保留导入, 兼容旧格式）'), 'outcome text stays intact and commas inside parentheses do not split the clause')
  const permission = analyzeGoalRequest('能不能帮我写一个演示。')
  assert.equal(permission.core, '写一个演示', 'permission wording carries no objective')
  assert.deepEqual(permission.constraints, [], 'a polite permission question is not a constraint')
})

check('CRLF, surrounding whitespace, blank lines and zero-width characters are normalized; the request stays verbatim after normalization', () => {
  const messy = '  Build the widget\r\n\r\n\r\n\r\nand verify it  '
  const normalizedSource = 'Build the widget\n\nand verify it'
  const analysis = analyzeGoalRequest(messy)
  assert.equal(analysis.source, normalizedSource)
  assert.equal(analysis.core, normalizedSource)
  assert.deepEqual(analysis.constraints, [])
  assert.deepEqual(analysis.ambiguities, [])
  const objective = clarifyGoalRequest(messy)
  assertObjective(objective, normalizedSource)
  assert.ok(objective.includes('明确约束：\n- 无额外明确约束；不得增加原始请求未提出的功能、范围或要求。\n验收标准：\n'))
  assert.ok(objective.includes('\n待确认：\n- 原文未明确、但会影响范围、关键设计或验收的其它细节：先向用户确认，不得擅自猜测；不影响这些的次要细节可保守处理并说明理由。\n'))
  assert.ok(!objective.includes('\r'))
  assert.ok(!objective.includes('\u200B'))
  assert.equal(clarifyGoalRequest('Build\u200B the widget'), clarifyGoalRequest('Build the widget'))
  assert.equal(clarifyGoalRequest(objective), objective)
})

check('clarification is synchronous, repeatable, and idempotent for structured objectives', () => {
  const request = '请帮我重构页面并添加自动化测试。谢谢！'
  const first = clarifyGoalRequest(request)
  const second = clarifyGoalRequest(request)
  assert.equal(first, second)
  assert.equal(clarifyGoalRequest(first), first)
  assert.deepEqual(analyzeGoalRequest(request), analyzeGoalRequest(request), 'the deterministic analysis does not call a model or change between calls')
  assert.ok(!first.includes('目标：目标：'))
  assert.ok(isClarifiedGoalObjective(first))
  assert.equal(isClarifiedGoalObjective(request), false)
  const alreadyStructured = '目标：迁移导出接口\n明确约束：\n- 保持导入 API 兼容\n验收标准：\n- 旧测试通过\n待确认：\n- 新字段命名待确认\n原始请求（范围与意图以此为准）：\n迁移导出接口，保留导入兼容'
  assert.equal(clarifyGoalRequest(alreadyStructured), alreadyStructured, 'model-authored structured objectives are not double-wrapped')
})


check('model analysis accepts fenced/commentary JSON, normalizes lists, and renders only the clear objective', () => {
  const ticks = String.fromCharCode(96).repeat(3)
  const payload = {
    goal: '  重构导出接口\n并保留导入兼容  ',
    constraints: ['- 不修改 client.js', '不修改 client.js', '  '],
    acceptanceCriteria: ['1. 旧导入测试通过', '新导出测试通过', '运行时导出成功', '文档已更新', '第五条被截断'],
    uncertainties: '新参数名称是否需要兼容旧调用方？',
  }
  const parsed = parseClarifiedGoalOutput('分析如下：\n' + ticks + 'json\n' + JSON.stringify(payload) + '\n' + ticks + '\n以上。')
  assert.deepEqual(parsed, {
    target: '重构导出接口 并保留导入兼容',
    constraints: ['不修改 client.js'],
    acceptance: ['旧导入测试通过', '新导出测试通过', '运行时导出成功', '文档已更新'],
    pending: ['新参数名称是否需要兼容旧调用方？'],
  })
  const objective = renderClarifiedGoal(parsed)
  assert.ok(isClarifiedGoalObjective(objective))
  assert.match(objective, /^目标：重构导出接口 并保留导入兼容\n明确约束：\n- 不修改 client\.js\n验收标准：\n/)
  assert.ok(objective.includes('- 待确认：') === false)
  assert.ok(objective.includes('\n待确认：\n- 新参数名称是否需要兼容旧调用方？'))
  assert.equal((objective.match(/新导出测试通过/g) || []).length, 1, 'analysis is rendered once, not double-wrapped')
  assert.equal(renderClarifiedGoal(parseClarifiedGoalOutput(objective)), '', 'already rendered prose is not accepted as model JSON')
  assert.ok(!objective.includes('分析如下'), 'commentary around the JSON is not copied into the objective')
})

check('invalid or incomplete model output is rejected instead of guessing missing criteria', () => {
  for (const bad of [undefined, null, '', 'not json', '[]', '{}', '{"target":"做一个页面"}', '{"target":"   ","acceptance":["能打开"]}', '{"target":"做一个页面","acceptance":[]}', '{"target":"做一个页面","acceptance":["   "]}', '{"target":"x".repeat(801),"acceptance":["能打开"]}', '{"target":"做一个页面","acceptance":["太长的标准".repeat(200)]}']) {
    assert.equal(parseClarifiedGoalOutput(bad), null, 'rejects: ' + String(bad).slice(0, 50))
  }
  assert.equal(renderClarifiedGoal(null), '')
  assert.equal(renderClarifiedGoal({ target: '', acceptance: ['x'] }), '')
  assert.equal(renderClarifiedGoal({ target: 'x', acceptance: [] }), '')
})

check('rendered fallback labels never invent constraints or resolve genuine open questions', () => {
  const objective = renderClarifiedGoal({ target: '实现导出按钮', constraints: [], acceptance: ['导出文件内容正确'], pending: ['导出格式选择 CSV 还是 JSON？'] })
  assert.equal(objective, '目标：实现导出按钮\n明确约束：\n- 无额外明确约束；不得增加原始请求未提出的功能、范围或要求。\n验收标准：\n- 导出文件内容正确\n待确认：\n- 导出格式选择 CSV 还是 JSON？')
  const noPending = renderClarifiedGoal({ target: '解释排序算法', constraints: [], acceptance: ['说明关键假设和复杂度'] })
  assert.ok(noPending.includes('\n待确认：\n- 无已知未决点；'))
  assert.ok(!noPending.includes('原始请求（范围与意图以此为准）：'))
  assert.equal(isClarifiedGoalObjective(noPending), true)
})

console.log('GOAL SMOKE OK (' + checks + ' groups)')
