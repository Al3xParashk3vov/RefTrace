import type { CommitId, GraphSnapshot, Scenario } from '../core/scenario'

// Git 2.98.0 transcript with object names mapped to scenario-local IDs.
const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start project', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Add guide', reachable: true },
  ],
  branches: { main: 'c2' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [{ path: 'notes.md', status: 'untracked' }],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Add guide' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start project' },
  ],
}

function log(previous: GraphSnapshot, commitId: CommitId, message: string) {
  return [{ ref: 'HEAD', commitId, message }, ...previous.reflog]
}

const feature: GraphSnapshot = {
  ...initial,
  branches: { main: 'c2', feature: 'c2' },
  head: { mode: 'branch', ref: 'feature' },
  reflog: log(initial, 'c2', 'checkout: moving from main to feature'),
}
const staged: GraphSnapshot = {
  ...feature,
  index: [{ path: 'notes.md', status: 'added' }],
  workingTree: [],
}
const committed: GraphSnapshot = {
  ...staged,
  commits: [...staged.commits, { id: 'c3', parents: ['c2'], message: 'Add notes', reachable: true }],
  branches: { main: 'c2', feature: 'c3' },
  index: [],
  reflog: log(staged, 'c3', 'commit: Add notes'),
}
const main: GraphSnapshot = {
  ...committed,
  head: initial.head,
  reflog: log(committed, 'c2', 'checkout: moving from feature to main'),
}
const detached: GraphSnapshot = {
  ...main,
  head: { mode: 'detached', commitId: 'c3' },
  reflog: log(main, 'c3', 'checkout: moving from main to feature'),
}

export const branches: Scenario = {
  id: 'branches',
  number: 1,
  title: 'Branches and detached HEAD',
  summary: 'Follow HEAD as you stage a file, commit on a branch and switch between snapshots.',
  difficulty: 'beginner',
  minGitVersion: '2.23',
  steps: [
    {
      command: null,
      output: ['$ git status --short --branch', '## main', '?? notes.md'],
      explanation: 'You’re on main with two commits and a new file, notes.md. Create a branch to work on it separately.',
      snapshot: initial,
      predict: {
        question: 'Where will feature point after git switch -c feature?',
        options: ['At c1', 'At c2, alongside main', 'At a new commit'],
        correctIndex: 1,
        explanation: 'A new branch starts at the current commit. Creating it adds a name, not a commit.',
      },
    },
    {
      command: 'git switch -c feature',
      output: ["Switched to a new branch 'feature'"],
      explanation: 'Both branches point at c2. HEAD now follows feature. Your untracked file came along.',
      snapshot: feature,
    },
    {
      command: 'git add notes.md',
      output: [],
      explanation: 'The index now contains the new file for the next commit. Neither branch has moved.',
      snapshot: staged,
      predict: {
        question: 'Which branch moves when you commit?',
        options: ['Only feature', 'Only main', 'Both branches'],
        correctIndex: 0,
        explanation: 'A commit advances the branch that HEAD follows.',
      },
    },
    {
      command: 'git commit -m "Add notes"',
      output: ['[feature c3] Add notes', ' 1 file changed, 1 insertion(+)', ' create mode 100644 notes.md'],
      explanation: 'The staged snapshot becomes c3. The feature branch advances while main stays at c2.',
      snapshot: committed,
    },
    {
      command: 'git switch main',
      output: ["Switched to branch 'main'"],
      explanation: 'The working tree matches c2 again. Your notes are still safe on feature.',
      snapshot: main,
    },
    {
      command: 'git switch --detach feature',
      output: ['HEAD is now at c3 Add notes'],
      explanation: 'HEAD points directly at c3. A new commit here would leave feature behind.',
      snapshot: detached,
    },
    {
      command: 'git switch -c rescue',
      output: ["Switched to a new branch 'rescue'"],
      explanation: 'HEAD follows rescue. Your next commit will advance this branch while feature keeps its place.',
      snapshot: {
        ...detached,
        branches: { ...detached.branches, rescue: 'c3' },
        head: { mode: 'branch', ref: 'rescue' },
        reflog: log(detached, 'c3', 'checkout: moving from c3 to rescue'),
      },
    },
  ],
}
