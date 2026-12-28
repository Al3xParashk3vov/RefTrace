import assert from 'node:assert/strict'
import { branches } from '../../src/scenarios/branches.ts'
import { repoTest, requires298 } from './repo.mjs'

repoTest('01 • branches and detached HEAD match every scenario step', ({ git, run, rev, write, commit }) => {
  const ids = new Map()
  function remember(id, hash) {
    ids.set(hash, id)
    ids.set(git('rev-parse', '--short', hash), id)
  }
  remember('c1', commit('README.md', 'Project', 'Start project'))
  remember('c2', commit('guide.md', 'Guide', 'Add guide'))
  write('notes.md', 'Notes')
  const normalize = text => text.replace(/\b[0-9a-f]{4,}\b/g, hash => ids.get(hash) ?? hash)
  const commands = [
    ['status', '--short', '--branch'],
    ['switch', '-c', 'feature'],
    ['add', 'notes.md'],
    ['commit', '-m', 'Add notes'],
    ['switch', 'main'],
    ['switch', '--detach', 'feature'],
    ['switch', '-c', 'rescue'],
  ]
  assert.equal(commands.length, branches.steps.length)
  branches.steps.forEach(({ command, output, snapshot }, i) => {
    const args = commands[i]
    if (command) assert.equal(command.replaceAll('"', ''), 'git ' + args.join(' '))
    const { stdout, stderr } = run(args)
    if (args[0] === 'commit') remember('c3', rev('HEAD'))
    const prompt = command === null ? '$ git ' + args.join(' ') + '\n' : ''
    assert.equal(prompt + normalize(stdout || stderr), output.join('\n'), args.join(' '))

    const { commits, branches: refs, head, index, workingTree, reflog } = snapshot
    assert.equal(normalize(git('log', '--all', '--reverse', '--format=%H %P %s')),
      commits.map(c => `${c.id} ${c.parents.join(' ')} ${c.message}`).join('\n'))
    assert.equal(normalize(git('for-each-ref', '--format=%(refname:short) %(objectname)')),
      Object.entries(refs).map(([name, id]) => `${name} ${id}`).sort().join('\n'))
    if (head.mode === 'branch') {
      assert.equal(git('symbolic-ref', 'HEAD'), 'refs/heads/' + head.ref)
      assert.equal(normalize(rev('HEAD')), refs[head.ref])
    } else {
      run(['symbolic-ref', '-q', 'HEAD'], 1)
      assert.equal(normalize(rev('HEAD')), head.commitId)
    }
    const codes = { added: 'A ', untracked: '??' }
    assert.equal(git('status', '--porcelain'), [...index, ...workingTree]
      .map(file => codes[file.status] + ' ' + file.path).join('\n'))
    assert.equal(normalize(git('reflog', '--format=%H %gs', 'HEAD')),
      reflog.map(entry => entry.commitId + ' ' + entry.message).join('\n'))
  })
})

repoTest('staging separates HEAD, index and working tree', ({ git, commit, write, read }) => {
  commit('README.md', 'original', 'Start')
  write('README.md', 'staged')
  git('add', 'README.md')
  write('README.md', 'edited again')
  assert.equal(git('status', '--porcelain'), 'MM README.md')
  assert.equal(git('show', 'HEAD:README.md'), 'original')
  assert.equal(git('show', ':README.md'), 'staged')
  git('restore', '--staged', '--', 'README.md')
  assert.equal(git('show', ':README.md'), 'original')
  assert.equal(read('README.md'), 'edited again\n')
  assert.equal(git('status', '--porcelain'), ' M README.md')
})

repoTest('stash -u parks tracked and untracked files and apply keeps the stash', ({ git, rev, commit, write, read }) => {
  const base = commit('README.md', 'original', 'Start')
  write('README.md', 'edited')
  write('notes.md', 'new')
  git('stash', 'push', '-u', '-m', 'Work in progress')
  const stash = rev('refs/stash')
  assert.equal(rev('stash@{0}^1'), base)
  assert.equal(git('show', 'stash@{0}^3:notes.md'), 'new')
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(read('README.md'), 'original\n')
  git('stash', 'apply')
  assert.equal(git('status', '--porcelain'), ' M README.md\n?? notes.md')
  assert.equal(read('README.md'), 'edited\n')
  assert.equal(read('notes.md'), 'new\n')
  assert.equal(rev('stash@{0}'), stash)
  assert.equal(rev('HEAD'), base)
})

repoTest('moving a misplaced commit to feature and fast-forwarding main creates no join', ({ git, commit, rev, parents }) => {
  const base = commit('README.md', 'base', 'Start')
  const tip = commit('notes.md', 'notes', 'Add notes')
  git('switch', '-c', 'feature')
  git('branch', '-f', 'main', 'HEAD~1')
  assert.equal(rev('main'), base)
  assert.equal(rev('feature'), tip)
  git('switch', 'main')
  git('merge', '--ff-only', 'feature')
  assert.equal(rev('main'), tip)
  assert.deepEqual(parents('main'), [base])
})

repoTest('merge preserves both tips while rebase replays the topic on main', ({ git, commit, rev, parents }) => {
  const base = commit('README.md', 'base', 'Start')
  git('switch', '-c', 'topic')
  const topic = commit('topic.md', 'topic', 'Topic')
  git('branch', 'replay')
  git('switch', 'main')
  const main = commit('main.md', 'main', 'Main')
  git('switch', 'topic')
  git('merge', 'main')
  assert.deepEqual(parents('topic'), [topic, main])
  assert.equal(git('merge-base', topic, main), base)
  git('switch', 'replay')
  git('rebase', 'main')
  assert.deepEqual(parents('replay'), [main])
  assert.notEqual(rev('replay'), topic)
  assert.equal(rev('replay^{tree}'), rev('topic^{tree}'))
  assert.equal(rev('main'), main)
  assert.equal(git('status', '--porcelain'), '')
})

function diverge({ git, commit }) {
  commit('README.md', 'base', 'Start')
  git('switch', '-c', 'topic')
  const topic = commit('README.md', 'topic', 'Topic')
  git('switch', 'main')
  const main = commit('README.md', 'main', 'Main')
  git('switch', 'topic')
  return { topic, main }
}

repoTest('05 • resolve and continue a conflicted merge', async (repo, t) => {
  const { git, run, rev, parents, write } = repo
  const { topic, main } = diverge(repo)
  run(['merge', 'main'], 1)
  assert.equal(rev('MERGE_HEAD'), main)
  assert.equal(git('status', '--porcelain'), 'UU README.md')
  assert.equal(git('show', ':1:README.md'), 'base')
  assert.equal(git('show', ':2:README.md'), 'topic')
  assert.equal(git('show', ':3:README.md'), 'main')
  write('README.md', 'resolved')
  git('add', '--', 'README.md')
  assert.equal(git('status', '--porcelain'), 'M  README.md')
  await t.test('05 • status suggests git merge --continue', requires298, () => {
    assert.match(git('status'), /git merge --continue/)
  })
  git('merge', '--continue')
  assert.deepEqual(parents('HEAD'), [topic, main])
  assert.equal(git('show', 'HEAD:README.md'), 'resolved')
  assert.equal(git('status', '--porcelain'), '')
})

repoTest('rebase --abort restores the topic and --continue commits the resolution', repo => {
  const { git, run, rev, parents, write, read } = repo
  const { topic, main } = diverge(repo)
  run(['rebase', 'main'], 1)
  assert.equal(git('status', '--porcelain'), 'UU README.md')
  git('rebase', '--abort')
  assert.equal(rev('HEAD'), topic)
  assert.equal(read('README.md'), 'topic\n')
  run(['rebase', 'main'], 1)
  write('README.md', 'resolved')
  git('add', '--', 'README.md')
  git('rebase', '--continue')
  assert.equal(git('symbolic-ref', 'HEAD'), 'refs/heads/topic')
  assert.deepEqual(parents('topic'), [main])
  assert.equal(git('show', 'topic:README.md'), 'resolved')
  assert.equal(git('status', '--porcelain'), '')
})

repoTest('a detached commit leaves main unchanged and switch -c pins it', ({ git, run, rev, commit }) => {
  const main = commit('README.md', 'base', 'Start')
  git('switch', '--detach', 'main')
  const tip = commit('notes.md', 'new', 'Detached work')
  run(['symbolic-ref', '-q', 'HEAD'], 1)
  assert.equal(rev('main'), main)
  assert.equal(git('for-each-ref', '--contains', tip, 'refs/heads'), '')
  git('switch', '-c', 'rescue')
  assert.equal(rev('rescue'), tip)
  assert.equal(git('symbolic-ref', 'HEAD'), 'refs/heads/rescue')
})

for (const [mode, status, index, worktree] of [
  ['--soft', 'M  README.md', 'edit', 'edit'],
  ['--mixed', ' M README.md', 'base', 'edit'],
  ['--hard', '', 'base', 'base'],
]) {
  repoTest(`reset ${mode} and reflog rescue`, ({ git, rev, commit, read, write }) => {
    const base = commit('README.md', 'base', 'Start')
    const tip = commit('README.md', 'edit', 'Update')
    if (mode === '--hard') write('README.md', 'uncommitted')
    git('reset', mode, 'HEAD~1')
    assert.equal(rev('main'), base)
    assert.equal(git('status', '--porcelain'), status)
    assert.equal(git('show', ':README.md'), index)
    assert.equal(read('README.md'), worktree + '\n')
    assert.equal(git('rev-list', '--all'), base)
    assert.equal(rev('HEAD@{1}'), tip)
    git('branch', 'rescue', 'HEAD@{1}')
    assert.equal(rev('rescue'), tip)
    assert.equal(git('show', 'rescue:README.md'), 'edit')
  })
}

repoTest('cherry-pick copies one change and revert adds an inverse commit', ({ git, commit, parents, rev }) => {
  commit('README.md', 'base', 'Start')
  git('switch', '-c', 'topic')
  commit('private.md', 'other', 'Unrelated')
  const source = commit('notes.md', 'notes', 'Add notes')
  git('switch', 'main')
  const main = commit('main.md', 'main', 'Main')
  git('cherry-pick', source)
  const picked = rev('main')
  assert.notEqual(picked, source)
  assert.deepEqual(parents(picked), [main])
  assert.equal(git('diff', '--name-only', main, picked), 'notes.md')
  assert.equal(rev('main:notes.md'), rev('topic:notes.md'))
  git('revert', '--no-edit', 'HEAD')
  assert.deepEqual(parents('main'), [picked])
  assert.equal(rev('main^{tree}'), rev(main + '^{tree}'))
  assert.equal(rev('topic'), source)
  assert.equal(git('status', '--porcelain'), '')
})

repoTest('09 • @{p} resolves the push target', ({ git, commit }) => {
  commit('README.md', 'base', 'Start')
  git('remote', 'add', 'origin', '.')
  git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  git('branch', '--set-upstream-to=origin/main')
  assert.equal(git('rev-parse', '--abbrev-ref', '@{push}'), 'origin/main')
  assert.equal(git('rev-parse', '--abbrev-ref', '@{p}'), 'origin/main')
}, requires298)

repoTest('09 • log --follow=merges traces a rename against both parents', ({ git, commit }) => {
  const lines = 'one\ntwo\nthree\nfour\nfive\nsix\nseven\neight'
  const root = commit('old.md', lines, 'Start')
  git('switch', '-c', 'topic')
  const topic = commit('old.md', lines.replace('one', 'first'), 'Edit top')
  git('switch', 'main')
  const main = commit('old.md', lines.replace('eight', 'last'), 'Edit bottom')
  git('merge', '--no-commit', 'topic')
  git('mv', 'old.md', 'README.md')
  git('commit', '-m', 'Rename during merge')
  const history = git('log', '--follow=merges', '--format=%H', '--', 'README.md').split('\n')
  for (const id of [root, topic, main]) assert.ok(history.includes(id), `missing ${id}`)
}, requires298)

repoTest('09 • blame reads .git-blame-ignore-revs by default', ({ git, commit, write }) => {
  const original = commit('README.md', 'A line of text', 'Start')
  const format = commit('README.md', '    A line of text', 'Indent')
  const blame = () => git('blame', '--porcelain', '--', 'README.md').split(' ')[0]
  assert.equal(blame(), format)
  write('.git-blame-ignore-revs', format)
  assert.equal(blame(), original)
}, requires298)

repoTest('09 • history squash --dry-run preserves the three commits', ({ git, commit, rev }) => {
  const base = commit('README.md', 'base', 'Start')
  for (const edit of ['one', 'two', 'three']) commit('README.md', edit, edit)
  const tip = rev('main')
  git('history', 'squash', '--dry-run', '--no-edit', '--update-refs=head', 'HEAD~3..HEAD')
  assert.equal(rev('HEAD'), tip)
  assert.equal(rev('main~3'), base)
  assert.equal(git('status', '--porcelain'), '')
}, requires298)

repoTest('09 • init --ref-storage-format selects reftable independently of object format', ({ git }) => {
  git('init', '--ref-storage-format=reftable', 'demo')
  assert.equal(git('-C', 'demo', 'rev-parse', '--show-ref-format'), 'reftable')
  assert.equal(git('-C', 'demo', 'rev-parse', '--show-object-format'), git('rev-parse', '--show-object-format'))
}, requires298)

repoTest('09 • default reflog expiry is 90 days reachable and 30 days unreachable', ({ git, commit }) => {
  const aged = days => commit('README.md', String(days), `${days} days ago`,
    new Date(Date.now() - days * 86400000).toISOString())
  aged(91)
  const reachable = aged(89)
  aged(31)
  const unreachable = aged(29)
  git('reset', '--hard', reachable)
  git('reflog', 'expire', '--all')
  assert.deepEqual(git('reflog', 'show', '--format=%H', 'HEAD').split('\n'),
    [reachable, unreachable, reachable])
}, requires298)
