import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Update', reachable: true },
  ],
  branches: { main: 'c2' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [{ path: 'README.md', status: 'modified', content: 'uncommitted\n' }],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Update' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const reset: GraphSnapshot = {
  ...initial,
  branches: { main: 'c1' },
  commits: initial.commits.map(c => ({ ...c, reachable: c.id === 'c1' })),
  workingTree: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c1', message: 'reset: moving to HEAD~1' },
    ...initial.reflog,
  ],
}
const pinned: GraphSnapshot = {
  ...reset,
  branches: { main: 'c1', rescue: 'c2' },
  commits: initial.commits,
}
const rescued: GraphSnapshot = {
  ...pinned,
  head: { mode: 'branch', ref: 'rescue' },
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'checkout: moving from main to rescue' },
    ...pinned.reflog,
  ],
}

export const reflog: Scenario = {
  id: 'reflog',
  number: 7,
  title: 'Reflog rescue after a hard reset',
  summary: 'Find the old tip in the local HEAD reflog and recover it without moving main again.',
  difficulty: 'intermediate',
  minGitVersion: '2.98.0',
  steps: [
    {
      command: null,
      output: ['$ git status --short --branch', '## main', ' M README.md'],
      explanation: 'c2 changed README.md from “base” to “edit”. An unstaged edit put “uncommitted” on disk. Watch what a hard reset discards.',
      snapshot: initial,
    },
    {
      command: 'git reset --hard HEAD~1',
      output: ['HEAD is now at c1 Start'],
      explanation: 'main now ends at c1. The index and working file both say “base”. No branch reaches c2, so look in the local HEAD reflog.',
      snapshot: reset,
      predict: {
        question: 'Which entry should you inspect for the previous tip?',
        options: ['HEAD@{0}, the reset destination', 'HEAD@{1}, HEAD’s position before the reset', 'HEAD~1, the parent of c1'],
        correctIndex: 1,
        explanation: 'Reflog numbers count local movements of HEAD. Parent steps follow the commit graph.',
      },
    },
    {
      command: 'git reflog --format="%h %gd %gs"',
      output: [
        'c1 HEAD@{0} reset: moving to HEAD~1',
        'c2 HEAD@{1} commit: Update',
        'c1 HEAD@{2} commit (initial): Start',
      ],
      explanation: 'Find the Update entry before the reset. Git 2.98 restored default reflog expiry to 90 days for reachable entries and 30 days for unreachable ones. Local settings can shorten that window.',
      snapshot: reset,
    },
    {
      command: 'git show HEAD@{1}:README.md',
      output: ['edit'],
      explanation: 'The old commit contains “edit”. The later unstaged text was never committed. Pin the verified tip now, before another HEAD movement changes the numbering.',
      snapshot: reset,
      predict: {
        question: 'Will creating rescue here change the file on disk?',
        options: ['No, it only adds a branch name', 'Yes, it checks out “edit”'],
        correctIndex: 0,
        explanation: 'git branch creates the ref and leaves HEAD, the index and the working tree alone.',
      },
    },
    {
      command: 'git branch rescue HEAD@{1}',
      output: [],
      explanation: 'rescue makes c2 reachable again. HEAD still follows main at c1, so README.md still says “base”.',
      snapshot: pinned,
    },
    {
      command: 'git switch rescue',
      output: ["Switched to branch 'rescue'"],
      explanation: 'Switching loads the rescued snapshot. README.md says “edit” again, and main remains at c1.',
      snapshot: rescued,
    },
  ],
}
