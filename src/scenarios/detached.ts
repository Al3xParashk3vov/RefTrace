import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
  ],
  branches: { main: 'c1' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [{ path: 'notes.md', status: 'untracked', content: 'new\n' }],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const detachedHead: GraphSnapshot = {
  ...initial,
  head: { mode: 'detached', commitId: 'c1' },
  reflog: [
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from main to main' },
    ...initial.reflog,
  ],
}
const staged: GraphSnapshot = {
  ...detachedHead,
  index: [{ path: 'notes.md', status: 'added', content: 'new\n' }],
  workingTree: [],
}
const experiment: GraphSnapshot = {
  ...staged,
  commits: [...staged.commits, { id: 'c2', parents: ['c1'], message: 'Detached work', reachable: true }],
  head: { mode: 'detached', commitId: 'c2' },
  index: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Detached work' },
    ...staged.reflog,
  ],
}
const rescued: GraphSnapshot = {
  ...experiment,
  branches: { main: 'c1', rescue: 'c2' },
  head: { mode: 'branch', ref: 'rescue' },
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'checkout: moving from c2 to rescue' },
    ...experiment.reflog,
  ],
}

export const detached: Scenario = {
  id: 'detached',
  number: 6,
  title: 'Detached HEAD rescue',
  summary: 'Commit an experiment away from main, then give it a permanent branch name.',
  difficulty: 'beginner',
  minGitVersion: '2.23',
  steps: [
    {
      command: null,
      output: ['$ git status --short --branch', '## main', '?? notes.md'],
      explanation: 'You are on main with an untracked notes.md. Detach at the current tip to try an experiment.',
      snapshot: initial,
    },
    {
      command: 'git switch --detach main',
      output: ['HEAD is now at c1 Start'],
      explanation: 'HEAD points directly to c1. main also points there, but HEAD no longer follows it.',
      snapshot: detachedHead,
    },
    {
      command: 'git add notes.md',
      output: [],
      explanation: 'The notes are staged. Committing works normally while detached.',
      snapshot: staged,
      predict: {
        question: 'Which pointers will advance when you commit?',
        options: ['Both HEAD and main', 'Only HEAD', 'Neither, Git will refuse'],
        correctIndex: 1,
        explanation: 'With no branch checked out, Git updates HEAD directly.',
      },
    },
    {
      command: 'git commit -m "Detached work"',
      output: [
        '[detached HEAD c2] Detached work',
        ' 1 file changed, 1 insertion(+)',
        ' create mode 100644 notes.md',
      ],
      explanation: 'HEAD reaches c2. No branch contains it yet. Switching away now would leave the commit without a branch name.',
      snapshot: experiment,
    },
    {
      command: 'git branch --contains HEAD',
      output: ['* (HEAD detached from refs/heads/main)'],
      explanation: 'The starred line describes the detached checkout. There is no named branch in this list.',
      snapshot: experiment,
      predict: {
        question: 'What will git switch -c rescue do here?',
        options: ['Copy c2 to a new commit', 'Point rescue at c1', 'Point rescue at c2 and attach HEAD'],
        correctIndex: 2,
        explanation: 'A new branch starts at the current commit unless you give another starting point.',
      },
    },
    {
      command: 'git switch -c rescue',
      output: ["Switched to a new branch 'rescue'"],
      explanation: 'rescue now keeps c2 reachable even when you switch away. main still points to c1.',
      snapshot: rescued,
    },
  ],
}
