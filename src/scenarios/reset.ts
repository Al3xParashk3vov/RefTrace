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
  workingTree: [],
  stash: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c2', message: 'commit: Update' },
    { ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' },
  ],
}
const back = { ref: 'HEAD', commitId: 'c1', message: 'reset: moving to HEAD~1' } as const
const forward = { ref: 'HEAD', commitId: 'c2', message: 'reset: moving to ORIG_HEAD' } as const
const edit = { path: 'README.md', status: 'modified', content: 'edit\n' } as const
const soft: GraphSnapshot = {
  ...initial,
  commits: initial.commits.map(c => ({ ...c, reachable: c.id === 'c1' })),
  branches: { main: 'c1' },
  index: [edit],
  reflog: [back, ...initial.reflog],
}
const restored: GraphSnapshot = { ...initial, reflog: [forward, ...soft.reflog] }
const mixed: GraphSnapshot = {
  ...soft,
  index: [],
  workingTree: [edit],
  reflog: [back, ...restored.reflog],
}
const ready: GraphSnapshot = { ...initial, reflog: [forward, ...mixed.reflog] }

export const reset: Scenario = {
  id: 'reset',
  number: 3,
  title: 'Soft, mixed and hard reset',
  summary: 'Move main back one commit three ways. Track what survives in the index and on disk.',
  difficulty: 'intermediate',
  steps: [
    {
      command: null,
      output: ['$ git log --oneline', 'c2 Update', 'c1 Start'],
      explanation: 'README.md changed from “base” in c1 to “edit” in c2. HEAD, index and working tree all contain “edit”.',
      snapshot: initial,
      predict: {
        question: 'After a soft reset to c1, what would a plain commit record?',
        options: ['Nothing, the index is clean', 'The “edit” change again'],
        correctIndex: 1,
        explanation: 'A soft reset moves main while the index still holds the c2 version.',
      },
    },
    {
      command: 'git reset --soft HEAD~1',
      output: [],
      explanation: 'HEAD follows main to c1 (“base”). Index and disk keep “edit”, so it is staged. No branch reaches c2 now.',
      snapshot: soft,
    },
    {
      command: 'git reset --soft ORIG_HEAD',
      output: [],
      explanation: 'ORIG_HEAD recorded the tip before the reset. Returning to c2 makes all three versions match again.',
      snapshot: restored,
    },
    {
      command: 'git reset --mixed HEAD~1',
      output: ['Unstaged changes after reset:', 'M\tREADME.md'],
      explanation: 'Mixed is the default. main and the index go back to c1 (“base”). The working tree still says “edit”, now unstaged.',
      snapshot: mixed,
    },
    {
      command: 'git reset --mixed ORIG_HEAD',
      output: [],
      explanation: 'Return main and the index to c2. The file on disk already matches, so the working tree is clean.',
      snapshot: ready,
    },
    {
      command: 'echo uncommitted > README.md',
      output: [],
      explanation: 'One more edit puts “uncommitted” on disk. HEAD and the index still say “edit”.',
      snapshot: { ...ready, workingTree: [{ ...edit, content: 'uncommitted\n' }] },
      predict: {
        question: 'What can the reflog recover after the hard reset?',
        options: ['The committed “edit” only', 'Both “edit” and “uncommitted”', 'Neither version'],
        correctIndex: 0,
        explanation: 'The reflog remembers the previous commit. It never stored the unstaged text.',
      },
    },
    {
      command: 'git reset --hard HEAD~1',
      output: ['HEAD is now at c1 Start'],
      explanation: 'HEAD, index and tracked file now all say “base”. The unstaged text is gone. c2 is unreachable from main but still appears in the reflog.',
      snapshot: { ...soft, index: [], reflog: [back, ...ready.reflog] },
    },
  ],
}
