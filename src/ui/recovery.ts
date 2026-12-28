export const categories = ['All', 'Undo', 'Branching', 'Conflicts', 'History', 'Git 2.98+'] as const
export type Category = typeof categories[number]

interface RecoveryCard {
  title: string
  category: Exclude<Category, 'All'>
  situation: string
  commands: string[]
  model: string
  update?: string
  minGitVersion?: '2.98.0'
}

export const cards: readonly RecoveryCard[] = [
  {
    title: 'I committed to the wrong branch',
    category: 'Branching',
    situation: 'One unpublished commit on main belongs on a new branch. Start with a clean working tree.',
    commands: ['git switch -c feature', 'git branch -f main HEAD~1'],
    model: 'The new branch keeps the commit. Move main back one parent only after the switch succeeds.',
  },
  {
    title: 'Undo my last commit but keep the changes',
    category: 'Undo',
    situation: 'You want to redo a local commit that has a parent.',
    commands: ['git reset --soft HEAD~1'],
    model: 'The branch moves back. The index and working tree stay put, so the changes remain staged. Use --mixed to unstage them too.',
  },
  {
    title: 'Undo a pushed commit safely',
    category: 'Undo',
    situation: 'The latest commit on your shared branch introduced a bug. Start clean and check that it is a regular commit.',
    commands: ['git show HEAD', 'git revert HEAD', 'git push'],
    model: 'Revert adds an inverse commit. Review the result before pushing. Everyone keeps the same history.',
  },
  {
    title: 'Merge vs rebase',
    category: 'Branching',
    situation: 'Bring main into your current topic branch. Choose one command.',
    commands: ['git merge main', 'git rebase main'],
    model: 'Merge keeps existing commits and may add a join. Rebase replays your work on main with new IDs. Reserve it for private work.',
  },
  {
    title: 'Detached HEAD rescue',
    category: 'Branching',
    situation: 'You made commits while checked out at a specific commit and are still there.',
    commands: ['git switch -c rescue'],
    model: 'A new branch pins the tip before you leave. If you already switched away, find the tip in the HEAD reflog.',
  },
  {
    title: 'Lost a commit after reset --hard',
    category: 'Undo',
    situation: 'Find the pre-reset tip locally. Use HEAD@{1} only if it is the entry you verified.',
    commands: ['git reflog show HEAD', "git branch rescue 'HEAD@{1}'"],
    model: 'The reflog records past tips. A branch keeps the commit reachable. Uncommitted edits discarded by reset are outside this log.',
    update: 'Restored default reflog expiry of 90 days for reachable entries and 30 days for unreachable ones. Settings and cleanup can change this.',
  },
  {
    title: 'Resolve merge conflicts',
    category: 'Conflicts',
    situation: 'During a merge, edit each conflicted file, remove the markers and stage each resolution. Here the file is README.md.',
    commands: ['git status', 'git add -- README.md', 'git merge --continue'],
    model: 'The index holds the resolved version. Continue once all conflicts are staged. Use git merge --abort to abandon the merge.',
    update: 'After you stage all resolutions, git status suggests git merge --continue.',
  },
  {
    title: 'A rebase stopped on a conflict',
    category: 'Conflicts',
    situation: 'Resolve the current patch in README.md and stage it. Repeat for any other conflicted paths before continuing.',
    commands: ['git add -- README.md', 'git rebase --continue'],
    model: 'Rebase applies one commit at a time. More conflicts may follow. git rebase --abort returns to the starting branch state.',
  },
  {
    title: 'Stash vs commit',
    category: 'Branching',
    situation: 'You need a clean tree for a quick interruption. Run apply when you return.',
    commands: ['git stash push -u -m "Work in progress"', 'git stash apply'],
    model: 'A stash parks tracked changes and, with -u, untracked files locally. Apply keeps the stash as a backup. Commit on a branch for a durable milestone.',
  },
  {
    title: 'Who really wrote this line?',
    category: 'History',
    situation: 'Inspect the last change to line 42 of README.md, ignoring whitespace.',
    commands: ['git blame -w -L 42,42 -- README.md'],
    model: 'Blame attributes surviving lines to revisions. The last editor may differ from the original author.',
    update: 'Blame reads .git-blame-ignore-revs by default when present. List formatting commits there to skip them. Git does not detect them automatically.',
  },
  {
    title: 'See where my push goes',
    category: 'Branching',
    situation: 'Check the push target for the current branch before publishing.',
    commands: ["git rev-parse --abbrev-ref '@{push}'", 'git push --dry-run'],
    model: 'The push destination can differ from the pull upstream. The first command needs a matching remote-tracking ref. The dry run contacts the remote.',
    update: '@{p} is shorthand for @{push}, just as @{u} means @{upstream}.',
  },
  {
    title: 'Unstage a file without losing edits',
    category: 'Undo',
    situation: 'You staged README.md by mistake and already have a commit.',
    commands: ['git restore --staged -- README.md'],
    model: 'Git copies the HEAD version into the index. Your working copy keeps its edits.',
  },
  {
    title: 'Follow a rename through merges',
    category: 'History',
    situation: 'A file’s history seems to stop where two branches joined.',
    commands: ['git log --follow=merges -- README.md'],
    model: 'For a single path, opt into rename detection against each merge parent. It can cost more than plain --follow.',
    minGitVersion: '2.98.0',
  },
  {
    title: 'Preview a squash with git history',
    category: 'History',
    situation: 'Try the experimental squash command on three private commits with a common base at HEAD~3.',
    commands: ['git history squash --dry-run --no-edit --update-refs=head HEAD~3..HEAD'],
    model: 'The dry run previews folding the range into one commit. A real squash rewrites history and replays descendants.',
    minGitVersion: '2.98.0',
  },
  {
    title: 'Choose how Git stores refs',
    category: 'Git 2.98+',
    situation: 'Initialize a new demo repository with the reftable backend.',
    commands: ['git init --ref-storage-format=reftable demo'],
    model: 'Ref storage controls how Git records names like branches and tags. Object hashing is a separate choice. --ref-format is the older spelling.',
    minGitVersion: '2.98.0',
  },
  {
    title: 'Git 3.0 Preview',
    category: 'Git 2.98+',
    situation: 'Check your current Git version and repository object format. No release date is guaranteed.',
    commands: ['git --version', 'git rev-parse --show-object-format'],
    model: 'Planned defaults for new repositories include SHA-256, reftable and main. Existing SHA-1 repositories keep working. Building Git from source is expected to require Rust.',
  },
]

export function filterCards(query: string, category: Category) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return cards.filter(card => {
    const updated = card.update || card.minGitVersion
    if (category !== 'All' && category !== card.category && !(category === 'Git 2.98+' && updated)) {
      return false
    }
    const text = [card.title, card.category, card.situation, ...card.commands, card.model,
      card.update, updated && 'Git 2.98.0'].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  })
}
