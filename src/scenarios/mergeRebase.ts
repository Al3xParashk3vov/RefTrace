import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Topic', reachable: true, lane: 1 },
    { id: 'c3', parents: ['c1'], message: 'Main', reachable: true },
  ],
  branches: { main: 'c3', replay: 'c2', topic: 'c2' },
  head: { mode: 'branch', ref: 'topic' },
  tags: {},
  index: [],
  workingTree: [],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'checkout: moving from main to topic' },
    { ref: 'HEAD', commitId: 'c3', message: 'commit: Main' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from topic to main' },
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Topic' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from main to topic' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const merged: GraphSnapshot = {
  ...initial,
  commits: [...initial.commits, { id: 'c4', parents: ['c2', 'c3'], message: 'Merge main', reachable: true, lane: 1 }],
  branches: { main: 'c3', replay: 'c2', topic: 'c4' },
  reflog: [
    { ref: 'HEAD', commitId: 'c4', message: "merge main: Merge made by the 'ort' strategy." },
    ...initial.reflog,
  ],
}
const replay: GraphSnapshot = {
  ...merged,
  head: { mode: 'branch', ref: 'replay' },
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'checkout: moving from topic to replay' },
    ...merged.reflog,
  ],
}
const rebased: GraphSnapshot = {
  ...replay,
  commits: [...replay.commits, { id: 'c5', parents: ['c3'], message: 'Topic', reachable: true }],
  branches: { main: 'c3', replay: 'c5', topic: 'c4' },
  reflog: [
    { ref: 'HEAD', commitId: 'c5', message: 'rebase (finish): returning to refs/heads/replay' },
    { ref: 'HEAD', commitId: 'c5', message: 'rebase (pick): Topic' },
    { ref: 'HEAD', commitId: 'c3', message: 'rebase (start): checkout main' },
    ...replay.reflog,
  ],
}

export const mergeRebase: Scenario = {
  id: 'merge-rebase',
  number: 4,
  title: 'Merge vs rebase',
  summary: 'Integrate main twice from the same starting point and compare the two histories.',
  difficulty: 'intermediate',
  minGitVersion: '2.34',
  steps: [
    {
      command: null,
      output: ['$ git log --oneline --all --topo-order', 'c3 Main', 'c2 Topic', 'c1 Start'],
      explanation: 'topic and replay both point to c2, which added topic.md. Meanwhile main added main.md in c3. Start on topic.',
      snapshot: initial,
      predict: {
        question: 'Can merging main here just move topic to c3?',
        options: ['Yes, c3 came later', 'No, each tip has a unique commit'],
        correctIndex: 1,
        explanation: 'A fast-forward requires the old tip to be an ancestor of the new one. These tips diverged at c1.',
      },
    },
    {
      command: 'git merge main -m "Merge main"',
      output: [
        "Merge made by the 'ort' strategy.",
        ' main.md | 1 +',
        ' 1 file changed, 1 insertion(+)',
        ' create mode 100644 main.md',
      ],
      explanation: 'The merge keeps both lines of work. c4 has two parents in order, c2 from topic and c3 from main. replay still points to c2.',
      snapshot: merged,
    },
    {
      command: 'git switch replay',
      output: ["Switched to branch 'replay'"],
      explanation: 'Switch to the untouched copy of the topic branch. The files are back at c2, before main.md was added.',
      snapshot: replay,
      predict: {
        question: 'What happens to c2 when you rebase replay onto main?',
        options: ['Git edits its parent in place', 'Git creates a new commit on c3', 'Git moves main to c2'],
        correctIndex: 1,
        explanation: 'A commit’s identity includes its parents. The replay needs a new ID, and the merge still reaches the original c2.',
      },
    },
    {
      command: 'git rebase -q main',
      output: [],
      explanation: 'Git replays the change from c2 as c5. Follow replay back through c3 to c1. Each commit on that path has at most one parent.',
      snapshot: rebased,
    },
    {
      command: 'git diff --stat topic replay',
      output: [],
      explanation: 'An empty diff means identical files. Keep shared branches stable by merging. Rebasing published commits changes their IDs and can force teammates to reconcile work based on the old history.',
      snapshot: rebased,
    },
  ],
}
