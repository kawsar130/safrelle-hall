// PostToolUse for Edit and Write: formats the edited file, then lints it. Exit code 2 sends the output to the agent.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { checkoutRoots, editedPath, formatTarget, gitTry, nearestFolder, toolEnv } from './lib.mjs'

/** @type {import('./lib.mjs').HookInput} */
const input = JSON.parse(readFileSync(0, 'utf8'))
const path = editedPath(input, process.cwd())
// The checkout the file is in, which is not always the one the agent is in.
const top = path && gitTry(nearestFolder(path), 'rev-parse', '--show-toplevel')?.trim()
// Only this project's checkouts: the tools are programs from a checkout's own node_modules, and a file
// edited in some other repository must not get that repository's programs run.
const root = top && checkoutRoots([process.env.CLAUDE_PROJECT_DIR]).includes(top) ? top : null
const file = root ? formatTarget(input, root) : null

if (file && existsSync(file)) {
  if (existsSync(join(root, 'node_modules'))) {
    // Each tool gets the project's own settings by name. Left to search, it would also load a settings file
    // found beside the edited file, and such a file can be a program.
    const named = (flag, name, none) => (existsSync(join(root, name)) ? [flag, join(root, name)] : none)
    const tools = [
      [
        'prettier',
        ...named('--config', '.prettierrc.json', ['--no-config']),
        ...named('--ignore-path', '.prettierignore', []),
        '--no-editorconfig',
        '--write',
        file,
      ],
    ]
    // Without its settings file the linter would search for one, so it is left out.
    const lintSettings = named('-c', '.oxlintrc.json', null)
    if (lintSettings && ['.ts', '.tsx', '.mjs'].includes(extname(file))) {
      tools.push(['oxlint', ...lintSettings, '--deny-warnings', file])
    }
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
