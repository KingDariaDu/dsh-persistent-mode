/** DSH 0.4.0-rc.1 contract smoke: verify the real installed services our Host and Client rely on. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const requested = process.env.DSH_RC1_ROOT
if (!requested) {
  console.error('Set DSH_RC1_ROOT to the isolated npm prefix containing node_modules/@deepseek-ai/dsh, or to that dsh package directory.')
  process.exit(2)
}
const input = resolve(requested)
let packages = null
if (existsSync(join(input, 'node_modules', '@deepseek-ai', 'dsh', 'package.json'))) packages = join(input, 'node_modules', '@deepseek-ai')
else if (basename(input) === '@deepseek-ai' && existsSync(join(input, 'dsh', 'package.json'))) packages = input
else if (basename(input) === 'dsh' && basename(dirname(input)) === '@deepseek-ai' && existsSync(join(input, 'package.json'))) packages = dirname(input)
assert.ok(packages, 'DSH_RC1_ROOT must contain an installed @deepseek-ai/dsh package')
const manifest = (name) => JSON.parse(readFileSync(join(packages, name, 'package.json'), 'utf8'))
const version = manifest('dsh').version
assert.equal(version, '0.4.0-rc.1', 'this smoke pins the verified DSH 0.4.0-rc.1 package set')
for (const name of ['dsh-goal', 'dsh-agent', 'dsh-agent-loop', 'dsh-agent-team', 'dsh-llm', 'dsh-system-prompt', 'dsh-tools', 'dsh-commands', 'dsh-host-webserver', 'dsh-client-modules', 'dsh-client-ui-model-selection']) {
  assert.equal(manifest(name).version, version, name + ' must come from the same RC1 install')
}
let checks = 0
const method = (type, name, label = type.name) => { assert.equal(typeof type?.prototype?.[name], 'function', label + '.' + name); checks += 1 }
const load = async (name) => import(pathToFileURL(join(packages, name, 'lib', 'index.js')).href)
const goal = await load('dsh-goal')
for (const name of ['get', 'disarm', 'create', 'edit', 'pause', 'resume', 'block']) method(goal.GoalService, name)
const llm = await load('dsh-llm')
method(llm.LlmRuntime, 'prepareCall')
const tools = await load('dsh-tools')
method(tools.ToolsService, 'register')
const prompt = await load('dsh-system-prompt')
method(prompt.SystemPrompt, 'section')
method(prompt.SystemPrompt, 'getSectionOrder')
const web = await load('dsh-host-webserver')
method(web.WebServer, 'register')
const commands = await load('dsh-commands')
method(commands.default, 'register')
const agents = await load('dsh-agent')
method(agents.AgentRegistry, 'get')
method(agents.AgentRegistry, 'create')
const teams = await load('dsh-agent-team')
method(teams.TeamService, 'setEnabled')
const modules = await load('dsh-client-modules')
assert.equal(typeof modules.ClientModuleRegistry, 'function', 'RC1 client module registry is exported')
checks += 1
const nativeClient = readFileSync(join(packages, 'dsh-client-ui-model-selection', 'lib', 'client.js'), 'utf8')
for (const marker of ['conversation.input.model', 'modelDirectories']) {
  assert.ok(nativeClient.includes(marker), 'RC1 native model selector keeps ' + marker)
  checks += 1
}
const plugin = await import('./index.js')
assert.deepEqual(plugin.inject, ['agents', 'goals', 'llm', 'systemPrompt', 'tools', 'webServer', 'commands'])
const client = readFileSync(new URL('./client.js', import.meta.url), 'utf8')
assert.ok(client.includes("id: 'dsh-persistent-mode'") && client.includes("window.__ModuleLoader__.load({"))
checks += 2
console.log('RC1 CONTRACT SMOKE OK — @deepseek-ai/dsh ' + version + ', ' + checks + ' contracts checked')