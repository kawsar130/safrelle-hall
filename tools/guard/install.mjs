// Installs the guard in the git folder, outside the tracked tree: a checked-out branch can then
// neither switch the hooks off nor replace them.
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const marker = '# safrelle-guard'
const oldHooksPath = 'tools/git-hooks'
const modes = { 'pre-commit': 'staged', 'commit-msg': 'message', 'pre-push': 'push' }

const hook = (mode) => `#!/bin/sh
${marker}
g="$(git rev-parse --git-common-dir)/guard/scan.mjs"
if [ ! -f "$g" ]; then
  echo 'guard missing: run npm run guard:install' >&2
  exit 2
fi
if [ -f tools/guard/scan.mjs ] && ! cmp -s tools/guard/scan.mjs "$g"; then
  echo 'guard: the installed guard differs from the copy on this branch; if you trust this branch, run npm run guard:install' >&2
fi
exec node "$g" ${mode} "$@"
`

function hooksPath(cwd) {
  try {
    return execFileSync('git', ['config', '--get', 'core.hooksPath'], { cwd, encoding: 'utf8' }).replace(/\n$/, '')
  } catch (error) {
    if (error.status === 1) return null // not set
    throw error
  }
}

// A symbolic link counts as foreign: writing to it would change a file somewhere else.
function isForeign(path) {
  try {
    return !lstatSync(path).isFile() || !readFileSync(path, 'utf8').includes(marker)
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

/** Throws, having changed nothing, when other hooks or another hooks path are in the way. */
export function install(cwd) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  const common = git('rev-parse', '--path-format=absolute', '--git-common-dir')
  const hooks = join(common, 'hooks')

  const configured = hooksPath(cwd)
  if (configured !== null && configured !== oldHooksPath) {
    throw new Error('core.hooksPath is set, so git would ignore the guard; unset it, then install again')
  }
  const foreign = Object.keys(modes).filter((name) => isForeign(join(hooks, name)))
  if (foreign.length > 0) {
    throw new Error(`hooks the guard did not write are in the way, move them first: ${foreign.join(', ')}`)
  }

  if (configured === oldHooksPath) git('config', '--unset', 'core.hooksPath')
  mkdirSync(join(common, 'guard'), { recursive: true })
  copyFileSync(fileURLToPath(new URL('./scan.mjs', import.meta.url)), join(common, 'guard', 'scan.mjs'))
  mkdirSync(hooks, { recursive: true })
  for (const [name, mode] of Object.entries(modes)) {
    writeFileSync(join(hooks, name), hook(mode))
    chmodSync(join(hooks, name), 0o755)
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    install(process.cwd())
    console.log('guard: installed')
  } catch (error) {
    console.error(`guard: not installed. ${error.message}`)
    process.exitCode = 1
  }
}
