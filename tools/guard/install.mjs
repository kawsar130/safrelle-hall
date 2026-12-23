// Installs the guard in the git folder, outside the tracked tree: a checked-out branch can then
// neither switch the hooks off nor replace them.
import { execFileSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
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

/** Every value of core.hooksPath that git can see, with the scope that holds it. */
function hooksPaths(cwd) {
  try {
    const output = execFileSync('git', ['config', '--show-scope', '--get-all', 'core.hooksPath'], {
      cwd,
      encoding: 'utf8',
    })
    return output
      .split('\n')
      .filter(Boolean)
      .map((row) => {
        const [scope, value] = row.split('\t')
        return { scope, value }
      })
  } catch (error) {
    if (error.status === 1) return [] // not set
    throw error
  }
}

function refuseHooksPath(values) {
  const scopes = [...new Set(values.map(({ scope }) => scope))].join(', ')
  throw new Error(
    `core.hooksPath is set (${scopes} config), so git would ignore the guard; unset it, then install again`,
  )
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

/**
 * Throws, having changed nothing, when other hooks or another hooks path are in the way.
 * With `ifMissing`, writes only the files that are not there, so an installed guard is never replaced.
 */
export function install(cwd, { ifMissing = false } = {}) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim()
  // Only from the top of its own checkout. From a folder inside some other repository, git would find
  // that repository, and the hooks would land in a place that has nothing to do with this project.
  const top = realpathSync(git('rev-parse', '--show-toplevel'))
  if (top !== realpathSync(cwd)) {
    throw new Error(`this folder is not the top of a git checkout (git found ${top}), so nothing was installed`)
  }
  const common = git('rev-parse', '--path-format=absolute', '--git-common-dir')
  const hooks = join(common, 'hooks')

  const configured = hooksPaths(cwd)
  if (configured.some(({ scope, value }) => scope !== 'local' || value !== oldHooksPath)) refuseHooksPath(configured)
  const foreign = Object.keys(modes).filter((name) => isForeign(join(hooks, name)))
  if (foreign.length > 0) {
    throw new Error(`hooks the guard did not write are in the way, move them first: ${foreign.join(', ')}`)
  }

  if (configured.length > 0) {
    git('config', '--unset-all', 'core.hooksPath')
    const left = hooksPaths(cwd) // an included file can still set it
    if (left.length > 0) refuseHooksPath(left)
  }
  const wanted = (path) => !ifMissing || !existsSync(path)
  const scan = join(common, 'guard', 'scan.mjs')
  mkdirSync(join(common, 'guard'), { recursive: true })
  if (wanted(scan)) copyFileSync(fileURLToPath(new URL('./scan.mjs', import.meta.url)), scan)
  mkdirSync(hooks, { recursive: true })
  for (const [name, mode] of Object.entries(modes)) {
    const path = join(hooks, name)
    if (!wanted(path)) continue
    writeFileSync(path, hook(mode))
    chmodSync(path, 0o755)
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // `prepare` passes --if-missing: it must not fail `npm ci`, nor replace what is installed.
  const ifMissing = process.argv.includes('--if-missing')
  try {
    install(process.cwd(), { ifMissing })
    if (!ifMissing) console.log('guard: installed')
  } catch (error) {
    // A failed git command spreads its message over several lines.
    console.error(`guard: not installed. ${error.message.trim().replace(/\s*\n\s*/g, ' ')}`)
    if (!ifMissing) process.exitCode = 1
  }
}
