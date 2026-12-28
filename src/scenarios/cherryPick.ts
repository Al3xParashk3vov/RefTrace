import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Unrelated', reachable: true, lane: 1 },
    { id: 'c3', parents: ['c2'], message: 'Add notes', reachable: true, lane: 1 },
    { id: 'c4', parents: ['c1'], message: 'Main', reachable: true },
  ],
  branches: { main: 'c4', topic: 'c3' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c4', message: 'commit: Main' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from topic to main' },
    { ref: 'HEAD', commitId: 'c3', message: 'commit: Add notes' },
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Unrelated' },
    { ref: 'HEAD', commitId: 'c1', message: 'checkout: moving from main to topic' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const picked: GraphSnapshot = {
  ...initial,
  commits: [...initial.commits, { id: 'c5', parents: ['c4'], message: 'Add notes', reachable: true }],
  branches: { main: 'c5', topic: 'c3' },
  reflog: [
    { ref: 'HEAD', commitId: 'c5', message: 'cherry-pick: Add notes' },
    ...initial.reflog,
  ],
}
const reverted: GraphSnapshot = {
  ...picked,
  commits: [...picked.commits, { id: 'c6', parents: ['c5'], message: 'Revert "Add notes"', reachable: true }],
  branches: { main: 'c6', topic: 'c3' },
  reflog: [
    { ref: 'HEAD', commitId: 'c6', message: 'revert: Revert "Add notes"' },
    ...picked.reflog,
  ],
}

export const cherryPick: Scenario = {
  id: 'cherry-pick',
  number: 8,
  title: 'Cherry-pick vs revert',
  summary: 'Bring one fix onto shared main, then undo it without rewriting published history.',
  difficulty: 'intermediate',
  steps: [
    {
      command: null,
      output: ['$ git log --oneline main..topic', 'c3 Add notes', 'c2 Unrelated'],
      explanation: 'topic added private.md in c2 and notes.md in c3. Shared main has its own change at c4. You only want the notes.',
      snapshot: initial,
      predict: {
        question: 'What will git cherry-pick topic bring to main?',
        options: ['Both files from topic', 'Only notes.md', 'A merge with two parents'],
        correctIndex: 1,
        explanation: 'topic names c3. Git applies the difference between c3 and its parent c2.',
      },
    },
    {
      command: 'git cherry-pick topic',
      output: [
        '[main c5] Add notes',
        ' Date: Tue Dec 1 10:00:00 2026 +0000',
        ' 1 file changed, 1 insertion(+)',
        ' create mode 100644 notes.md',
      ],
      explanation: 'c5 records the notes change on top of c4. Its parent differs from c3’s, and topic stays put.',
      snapshot: picked,
    },
    {
      command: 'git diff --name-only HEAD~1 HEAD',
      output: ['notes.md'],
      explanation: 'Only notes.md arrived. Suppose teammates already pulled c5 when you discover the notes were premature.',
      snapshot: picked,
      predict: {
        question: 'How will reverting HEAD affect their history?',
        options: ['c5 disappears from main', 'topic moves back to c2', 'A new commit undoes c5 on main'],
        correctIndex: 2,
        explanation: 'Revert applies an inverse change at the tip. Teammates can fast-forward from c5.',
      },
    },
    {
      command: 'git revert --no-edit HEAD',
      output: [
        '[main c6] Revert "Add notes"',
        ' Date: Tue Dec 1 10:00:00 2026 +0000',
        ' 1 file changed, 1 deletion(-)',
        ' delete mode 100644 notes.md',
      ],
      explanation: 'c6 deletes notes.md. The original pick is still its parent, and the source on topic is intact.',
      snapshot: reverted,
    },
    {
      command: 'git diff --stat HEAD~2 HEAD',
      output: [],
      explanation: 'The empty diff confirms c6 has the same files as c4. Both the pick and its reversal remain visible in history.',
      snapshot: reverted,
    },
  ],
}
