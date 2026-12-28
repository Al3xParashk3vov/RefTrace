import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Edit top', reachable: true, lane: 1 },
    { id: 'c3', parents: ['c1'], message: 'Edit bottom', reachable: true },
    { id: 'c4', parents: ['c3', 'c2'], message: 'Rename during merge', reachable: true },
    { id: 'c5', parents: ['c4'], message: 'Indent', reachable: true },
  ],
  branches: { main: 'c5', topic: 'c2', 'origin/main': 'c5' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c5', message: 'commit: Indent' },
    { ref: 'HEAD', commitId: 'c4', message: 'commit (merge): Rename during merge' },
    { ref: 'HEAD', commitId: 'c3', message: 'commit: Edit bottom' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from topic to main' },
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Edit top' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from main to topic' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const ignored: GraphSnapshot = {
  ...initial,
  workingTree: [{ path: '.git-blame-ignore-revs', status: 'untracked' }],
}

export const modernGit: Scenario = {
  id: 'modern-git',
  number: 9,
  title: 'Git 2.98 and a 3.0 preview',
  summary: 'Check the push target, trace a rename through a merge and look past formatting in blame.',
  difficulty: 'advanced',
  minGitVersion: '2.98.0',
  steps: [
    {
      command: null,
      output: ['$ git --version', 'git version 2.98.0'],
      explanation: 'On main, c4 renamed old.md to README.md while merging topic. c5 only changed indentation. This repository has a push destination configured.',
      snapshot: initial,
      predict: {
        question: 'Will looking up @{p} publish the local commits?',
        options: ['Yes, it pushes main', 'No, it resolves a local tracking ref'],
        correctIndex: 1,
        explanation: 'rev-parse looks up a name locally. It does not send commits or refresh the remote-tracking ref.',
      },
    },
    {
      command: 'git rev-parse --abbrev-ref @{p}',
      output: ['origin/main'],
      explanation: 'In Git 2.98, @{p} is short for @{push}. Here it resolves to origin/main. The push destination can differ from the upstream you pull from.',
      snapshot: initial,
    },
    {
      command: 'git log --follow=merges --oneline -- README.md',
      output: ['c5 Indent', 'c3 Edit bottom', 'c2 Edit top', 'c1 Start'],
      explanation: 'Git follows the rename across both merge parents. c3 edited the bottom and c2 edited the top. The simplified log can omit the merge itself.',
      snapshot: initial,
      predict: {
        question: 'Which commit will blame report for line 1 before you configure any exclusions?',
        options: ['c2, which wrote the words', 'c4, which renamed the file', 'c5, which indented the line'],
        correctIndex: 2,
        explanation: 'The whitespace edit changed the line. Git needs to know which formatting commits to ignore.',
      },
    },
    {
      command: 'git blame -L 1,1 --porcelain -- README.md | head -1',
      output: ['c5 1 1 1'],
      explanation: 'The first field identifies c5. This repository has no ignore file yet. Create one with the full object ID of the formatting commit.',
      snapshot: initial,
    },
    {
      command: 'git rev-parse HEAD > .git-blame-ignore-revs',
      output: [],
      explanation: 'Git 2.98 reads .git-blame-ignore-revs by default. Each listed ID tells blame to look past that revision. The file is untracked until you add it.',
      snapshot: ignored,
    },
    {
      command: 'git blame -L 1,1 --porcelain -- README.md | head -1',
      output: ['c2 1 1 1'],
      explanation: 'Blame now credits c2 for the first line. The formatting commit still exists and the file still has its indentation.',
      snapshot: ignored,
    },
    {
      command: 'git branch --show-current',
      output: ['main'],
      explanation: 'Git 3.0 preview — git init will default to main for new repositories unless configured otherwise. Existing branches keep their names. Use git init -b main to choose explicitly.',
      snapshot: ignored,
    },
  ],
}
