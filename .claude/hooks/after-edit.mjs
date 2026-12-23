// PostToolUse for Edit and Write: formats the edited file, then lints it. Exit code 2 sends the output to the agent.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { formatTarget, toolEnv } from './lib.mjs'

/** @type {import('./lib.mjs').HookInput} */
const input = JSON.parse(readFileSync(0, 'utf8'))
const root = execFileSync('git', ['-C', input.cwd, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const file = formatTarget(input, root)

if (file && existsSync(file)) {
  if (existsSync(join(root, 'node_modules'))) {
    const tools = [['prettier', '--write', file]]
    if (['.ts', '.tsx', '.mjs'].includes(extname(file))) tools.push(['oxlint', '--deny-warnings', file])
    // Run from the root: Prettier and oxlint read their ignore and config files from there.
    for (const [tool, ...args] of tools) {
      const result = spawnSync(join(root, 'node_modules', '.bin', tool), args, {
        cwd: root,
        encoding: 'utf8',
        env: toolEnv(),
      })
      if (result.status !== 0) {
        console.error(`${tool} failed:\n${result.error?.message ?? result.stdout + result.stderr}`)
        process.exitCode = 2
      }
    }
  } else {
    console.log('after-edit: no node_modules here, so the file was not formatted or linted')
  }
}
