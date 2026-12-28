import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { log } from 'node:console'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { env as host } from 'node:process'
import { test } from 'node:test'
import { URL } from 'node:url'

// Allowlist the environment so inherited GIT_DIR, GIT_INDEX_FILE, XDG config,
// signing settings and hooks cannot redirect commands into another repository.
const env = { PATH: host.PATH, LC_ALL: 'C', GIT_CONFIG_NOSYSTEM: '1', GIT_EDITOR: 'true' }
const version = execFileSync('git', ['--version'], { env, encoding: 'utf8' }).trim()
const detected = /^git version (\d+\.\d+\.\d+)/.exec(version)?.[1]
assert.ok(detected, `Cannot parse Git version from ${version}`)
const [major, minor] = detected.split('.').map(Number)
export const requires298 = {
  skip: major > 2 || (major === 2 && minor >= 98)
    ? false : `requires Git >= 2.98.0 (detected ${detected})`,
}
log(`${version} — Git 2.98.0 checks ${requires298.skip ? 'skipped' : 'enabled'}`)

export function repoTest(name, verify, options = {}) {
  test(name, options, async t => {
    const home = mkdtempSync(join(tmpdir(), 'reftrace-'))
    let cwd
    try {
      cwd = mkdtempSync(new URL('../tmp-', import.meta.url))
      const config = { ...env, HOME: home }
      function run(args, expected = 0) {
        const { status, stdout, stderr, error } = spawnSync('git', ['-c', 'init.defaultBranch=main', ...args],
          { cwd, env: config, encoding: 'utf8' })
        if (error) throw error
        assert.equal(status, expected, `git ${args.join(' ')}\n${stdout}${stderr}`)
        return { stdout: stdout.trimEnd(), stderr: stderr.trimEnd() }
      }
      const git = (...args) => run(args).stdout
      const rev = ref => git('rev-parse', '--verify', ref)
      const parents = ref => git('show', '-s', '--format=%P', ref).split(' ').filter(Boolean)
      const write = (path, text) => writeFileSync(join(cwd, path), text + '\n')
      const read = path => readFileSync(join(cwd, path), 'utf8')
      function commit(path, text, message, date) {
        write(path, text)
        git('add', '--', path)
        if (date) config.GIT_COMMITTER_DATE = date
        git('commit', '-m', message)
        delete config.GIT_COMMITTER_DATE
        return rev('HEAD')
      }

      git('init')
      git('config', 'user.name', 'RefTrace')
      git('config', 'user.email', 'verify@example.invalid')
      await verify({ git, run, rev, parents, write, read, commit }, t)
    } finally {
      rmSync(home, { recursive: true, force: true })
      if (cwd) rmSync(cwd, { recursive: true, force: true })
    }
  })
}
