/** Offline unit tests for the semantic goal-analysis JSON contract. No model or network is used. */
import assert from 'node:assert/strict'
import { GOAL_CLARIFIER_SYSTEM_PROMPT, isClarifiedGoalObjective, parseClarifiedGoalOutput, renderClarifiedGoal } from './index.js'

let checks = 0
function check(label, fn) {
  fn()
  checks += 1
  console.log('  ok ' + label)
}

check('the analysis contract requires whole-request semantics and genuine unknowns', () => {
  for (const phrase of ['entire current request', 'Never treat a fragment', 'Resolve it from the transcript only when unambiguous', 'ready:false', 'Return [] when there are none', 'never invent general rules', 'only human-authored messages can establish requirements', 'Assistant messages are fallible context', 'Most requests need none', 'verified against those texts', 'process narration, not user acceptance', 'do not prefix it with process narration', 'Do not include a verbatim transcript']) {
    assert.ok(GOAL_CLARIFIER_SYSTEM_PROMPT.includes(phrase), 'prompt covers: ' + phrase)
  }
  assert.ok(GOAL_CLARIFIER_SYSTEM_PROMPT.includes('Do not stop at the first sentence'))
  assert.doesNotMatch(GOAL_CLARIFIER_SYSTEM_PROMPT, /web_search|switch provider|call another model/i)
})

check('ready analysis accepts fenced/commentary JSON, cleans lists, caps extras, and retains real limits', () => {
  const ticks = String.fromCharCode(96).repeat(3)
  const payload = {
    ready: true,
    target: '  重构导出接口\n并保留导入兼容  ',
    constraints: ['- 不修改 client.js', '不修改 client.js', '  ', '保持旧导入 API 兼容'],
    acceptanceCriteria: [
      { criterion: '1. 旧导入测试通过', quote: '旧导入测试必须通过' },
      { criterion: '新导出测试通过', quote: '新导出也要有测试' },
      { criterion: '运行时导出成功', quote: '实际运行能导出' },
      { criterion: '文档已更新', quote: '文档也要更新' },
      { criterion: '第五条被截断', quote: '文档也要更新' },
    ],
    uncertainties: ['新参数名称是否需要兼容旧调用方？'],
  }
  const human = '请重构导出接口并保留导入兼容；旧导入测试必须通过，新导出也要有测试，实际运行能导出，文档也要更新。'
  const parsed = parseClarifiedGoalOutput('分析如下：\n' + ticks + 'json\n' + JSON.stringify(payload) + '\n' + ticks + '\n以上。', [human])
  assert.deepEqual(parsed, {
    ready: true,
    target: '重构导出接口 并保留导入兼容',
    constraints: ['不修改 client.js', '保持旧导入 API 兼容'],
    acceptance: ['旧导入测试通过', '新导出测试通过', '运行时导出成功'],
    pending: ['新参数名称是否需要兼容旧调用方？'],
  })
  const objective = renderClarifiedGoal(parsed)
  assert.ok(isClarifiedGoalObjective(objective))
  assert.match(objective, /^目标：重构导出接口 并保留导入兼容\n明确约束：\n- 不修改 client\.js\n- 保持旧导入 API 兼容\n验收标准：\n/)
  assert.ok(objective.includes('\n待确认：\n- 新参数名称是否需要兼容旧调用方？'))
  assert.equal((objective.match(/新导出测试通过/g) || []).length, 1, 'analysis is rendered once, not double-wrapped')
  assert.equal(renderClarifiedGoal(parseClarifiedGoalOutput(objective)), '', 'rendered prose is not accepted as model JSON')
  assert.ok(!objective.includes('分析如下'), 'commentary around the JSON is not copied into the objective')
})

check('a target with no extras stays a single goal line; no boilerplate or invented checklist', () => {
  const parts = { ready: true, target: '解释排序算法', constraints: [], acceptance: [], pending: [] }
  const objective = renderClarifiedGoal(parts)
  assert.equal(objective, '目标：解释排序算法')
  assert.equal(isClarifiedGoalObjective(objective), true)
  for (const boilerplate of ['明确约束：', '验收标准：', '待确认：', '无额外', '无已知未决', '不得猜测', '原始请求']) assert.ok(!objective.includes(boilerplate), boilerplate)
})

check('real constraints, evidence, and open choices are each rendered only when supplied', () => {
  const objective = renderClarifiedGoal({ target: '实现导出按钮', constraints: ['保留现有导入功能', '不要修改 client.js'], acceptance: ['点击按钮生成内容正确的导出文件'], pending: ['导出格式选择 CSV 还是 JSON？'] })
  assert.equal(objective, '目标：实现导出按钮\n明确约束：\n- 保留现有导入功能\n- 不要修改 client.js\n验收标准：\n- 点击按钮生成内容正确的导出文件\n待确认：\n- 导出格式选择 CSV 还是 JSON？')
  assert.equal(isClarifiedGoalObjective(objective), true)
})

check('assistant process narration and invented criteria cannot enter acceptance', () => {
  const human = ['继续刚才的新目标']
  const contaminated = {
    ready: true,
    target: '提升 DSH 的工程能力',
    constraints: ['不要冗长、繁重'],
    acceptance: [
      { criterion: '先核对系统本次实际生成的 Goal 是否完整且精简', quote: '先核对系统本次实际生成的 Goal' },
      { criterion: '额度恢复后重新触发目标分析并生成新 Goal', quote: '额度恢复后重新触发目标分析' },
      { criterion: '确认后再开始执行', quote: '确认后再开始执行' },
      { criterion: '产出的改动确实落地并可验证', quote: '产出的改动确实落地并可验证' },
      { criterion: '交付前所有测试必须通过', quote: '交付前跑通全部测试' },
      { criterion: '伪造引用', quote: '工程流程改动必须完美无缺' },
      '没有出处的字符串验收项',
    ],
    pending: [],
  }
  const parsed = parseClarifiedGoalOutput(JSON.stringify(contaminated), human)
  assert.deepEqual(parsed.acceptance, [], 'neither assistant-generated text nor unquoted or made-up human text can become acceptance')
  const explicit = parseClarifiedGoalOutput(JSON.stringify({ ready: true, target: '导出设置', acceptance: [{ criterion: '导出后可重新导入', quote: '导出必须能重新导入' }] }), ['请支持导出，导出必须能重新导入。'])
  assert.deepEqual(explicit.acceptance, ['导出后可重新导入'], 'a real, verbatim human condition is retained')
  assert.deepEqual(parseClarifiedGoalOutput(JSON.stringify({ ready: true, target: '导出设置', acceptance: ['导出必须能重新导入'] }), ['导出必须能重新导入']).acceptance, [], 'plain invented strings are never trusted')
  assert.deepEqual(parseClarifiedGoalOutput(JSON.stringify({ ready: true, target: '导出设置', acceptance: [{ criterion: '通过', quote: '导出' }] }), ['导出']).acceptance, [], 'trivial fragments are not evidence')
})

check('ready:false reports one clarification and never fabricates a Goal', () => {
  const parsed = parseClarifiedGoalOutput(JSON.stringify({ ready: false, question: '  要继续修哪一个问题？保留哪些现有行为？  ' }))
  assert.deepEqual(parsed, { ready: false, question: '要继续修哪一个问题？保留哪些现有行为？' })
  assert.equal(renderClarifiedGoal(parsed), '')
  assert.equal(isClarifiedGoalObjective(''), false)
  assert.equal(parseClarifiedGoalOutput(JSON.stringify({ ready: false })), null)
  assert.equal(parseClarifiedGoalOutput(JSON.stringify({ ready: false, question: 'x'.repeat(601) })), null)
})

check('invalid or incomplete analysis is rejected rather than guessed or echoed', () => {
  for (const bad of [undefined, null, '', 'not json', '[]', '{}', '{"target":"做一个页面"}', '{"ready":"true","target":"做一个页面"}', '{"ready":true,"target":"   "}', JSON.stringify({ ready: true, target: 'x'.repeat(801) })]) {
    assert.equal(parseClarifiedGoalOutput(bad), null, 'rejects: ' + String(bad).slice(0, 80))
  }
  assert.equal(renderClarifiedGoal(null), '')
  assert.equal(renderClarifiedGoal({ ready: true, target: '' }), '')
  assert.equal(renderClarifiedGoal({ ready: false, question: '需要补充什么？' }), '')
})

check('valid item count limits hold and invalid/overlong items are dropped, not truncated into invented facts', () => {
  const parts = { ready: true, target: '梳理需求', constraints: ['一','二','三','四','五','六','七'], acceptance: ['a','b','c','d','e'], pending: ['p','q','r','s','t'] }
  const objective = renderClarifiedGoal(parts)
  assert.deepEqual(objective.split('\n').filter(x => x.startsWith('- ')), ['- 一','- 二','- 三','- 四','- 五','- 六','- a','- b','- c','- d','- p','- q','- r','- s'])
  const long = 'y'.repeat(501)
  const filtered = renderClarifiedGoal({ ready: true, target: '梳理需求', constraints: ['保留真实限制', long], acceptance: [long, '运行测试通过'], pending: [long, '真实待确认？'] })
  assert.equal(filtered, '目标：梳理需求\n明确约束：\n- 保留真实限制\n验收标准：\n- 运行测试通过\n待确认：\n- 真实待确认？')
})

check('only the explicit analyzed target prefix counts as an already structured objective', () => {
  for (const raw of ['请帮我重构页面', 'Target: refactor', '目标不清', '结构化目标：x', '']) assert.equal(isClarifiedGoalObjective(raw), false)
  assert.equal(isClarifiedGoalObjective('  \n目标：重构页面，并保留导入 API 兼容'), true)
})

console.log('GOAL SMOKE OK (' + checks + ' groups)')
