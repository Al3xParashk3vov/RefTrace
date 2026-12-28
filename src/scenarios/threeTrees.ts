import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [{ id: 'c1', parents: [], message: 'Start', reachable: true }],
  branches: { main: 'c1' },
  head: { mode: 'branch', ref: 'main' },
  tags: {},
  index: [],
  workingTree: [{ path: 'README.md', status: 'modified', content: 'staged\none\ntwo\nthree\nfour\nfive\nsix\nseven\neight\ndraft\n' }],
  stash: [],
  reflog: [{ ref: 'HEAD', commitId: 'c1', message: 'commit (initial): Start' }],
}
const partial: GraphSnapshot = {
  ...initial,
  index: [{ path: 'README.md', status: 'modified', content: 'staged\none\ntwo\nthree\nfour\nfive\nsix\nseven\neight\nend\n' }],
}
const committed: GraphSnapshot = {
  ...initial,
  commits: [...initial.commits, { id: 'c2', parents: ['c1'], message: 'Update opening', reachable: true }],
  branches: { main: 'c2' },
  reflog: [{ ref: 'HEAD', commitId: 'c2', message: 'commit: Update opening' }, ...initial.reflog],
}

export const threeTrees: Scenario = {
  id: 'three-trees',
  number: 2,
  title: 'Three trees in action',
  summary: 'Stage one hunk of README.md and see exactly which lines make it into the commit.',
  difficulty: 'beginner',
  steps: [
    {
      command: null,
      output: ['$ git status --short', ' M README.md'],
      explanation: 'HEAD and the index agree. In the working tree you edited the first and last lines. Only the opening is ready.',
      snapshot: initial,
      predict: {
        question: 'If you stage just the first hunk, where will README.md appear?',
        options: ['Only in the index', 'In both change lists', 'Only in the working tree'],
        correctIndex: 1,
        explanation: 'The first edit differs from HEAD in the index. The last edit still differs from the index on disk.',
      },
    },
    {
      command: 'git add -p README.md',
      output: [
        '@@ -1,4 +1,4 @@', '-original', '+staged', '…', '(1/2) Stage this hunk [y,n,…]? y',
        '@@ -7,4 +7,4 @@ five', '…', '-end', '+draft', '(2/2) Stage this hunk [y,n,…]? n',
      ],
      explanation: 'Answer y for the opening and n for the ending. The index now holds a version of the file that differs from both HEAD and the working tree.',
      snapshot: partial,
    },
    {
      command: 'git status --short',
      output: ['MM README.md'],
      explanation: 'Read MM left to right. The first M marks a staged change and the second marks an unstaged change.',
      snapshot: partial,
    },
    {
      command: 'git diff --cached -U0 | tail -3',
      output: ['@@ -1 +1 @@', '-original', '+staged'],
      explanation: 'The cached diff compares HEAD with the index. Line 1 is the entire patch ready to commit.',
      snapshot: partial,
    },
    {
      command: 'git diff -U0 | tail -3',
      output: ['@@ -10 +10 @@ eight', '-end', '+draft'],
      explanation: 'Plain git diff compares the index with the working tree. Only line 10 remains unstaged.',
      snapshot: partial,
      predict: {
        question: 'What will the last line say after a plain commit?',
        options: ['“end” in HEAD and “draft” on disk', '“draft” in both', '“end” in both'],
        correctIndex: 0,
        explanation: 'Git commits the index and leaves the unstaged edit on disk.',
      },
    },
    {
      command: 'git commit -m "Update opening"',
      output: ['[main c2] Update opening', ' 1 file changed, 1 insertion(+), 1 deletion(-)'],
      explanation: 'main advances to c2. HEAD now matches the index, so the staged change disappears from the list.',
      snapshot: committed,
    },
    {
      command: 'git status --short',
      output: [' M README.md'],
      explanation: 'The blank first column confirms there is nothing staged. The last line is still yours to finish.',
      snapshot: committed,
    },
  ],
}
