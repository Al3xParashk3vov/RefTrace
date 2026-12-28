import type { GraphSnapshot, Scenario } from '../core/scenario'

const initial: GraphSnapshot = {
  commits: [
    { id: 'c1', parents: [], message: 'Start', reachable: true },
    { id: 'c2', parents: ['c1'], message: 'Topic', reachable: true, lane: 1 },
    { id: 'c3', parents: ['c1'], message: 'Main', reachable: true },
  ],
  branches: { main: 'c3', topic: 'c2' },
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
const conflict: GraphSnapshot = {
  ...initial,
  index: [{ path: 'README.md', status: 'conflicted' }],
  workingTree: [{
    path: 'README.md', status: 'conflicted',
    content: '<<<<<<< HEAD\ntopic\n=======\nmain\n>>>>>>> main\n',
  }],
}
const staged: GraphSnapshot = {
  ...initial,
  index: [{ path: 'README.md', status: 'modified', content: 'resolved\n' }],
}
const merged: GraphSnapshot = {
  ...staged,
  commits: [...staged.commits, { id: 'c4', parents: ['c2', 'c3'], message: "Merge branch 'main' into topic", reachable: true, lane: 1 }],
  branches: { main: 'c3', topic: 'c4' },
  index: [],
  reflog: [
    { ref: 'HEAD', commitId: 'c4', message: "commit (merge): Merge branch 'main' into topic" },
    ...staged.reflog,
  ],
}

export const conflicts: Scenario = {
  id: 'conflicts',
  number: 5,
  title: 'Merge conflicts and continuation',
  summary: 'Recreate a conflict, stage a resolution and finish the merge with Git 2.98.',
  difficulty: 'intermediate',
  minGitVersion: '2.98.0',
  steps: [
    {
      command: null,
      output: ['$ git log --oneline --all --topo-order', 'c3 Main', 'c2 Topic', 'c1 Start'],
      explanation: 'Both branches replaced the same line of README.md. The base says “base”, topic says “topic” and main says “main”.',
      snapshot: initial,
      predict: {
        question: 'Where will HEAD point if the merge stops for a conflict?',
        options: ['At c2 on topic', 'At c3 on main', 'At a new merge commit'],
        correctIndex: 0,
        explanation: 'Git keeps HEAD on the current tip and records the incoming tip in MERGE_HEAD until you finish.',
      },
    },
    {
      command: 'git merge main',
      output: [
        'Auto-merging README.md',
        'CONFLICT (content): Merge conflict in README.md',
        'Automatic merge failed; fix conflicts and then commit the result.',
      ],
      explanation: 'The index holds three versions of README.md. Stage 1 is the base, stage 2 is ours (topic) and stage 3 is theirs (main). Git writes markers into the working file.',
      snapshot: conflict,
    },
    {
      command: 'echo draft > README.md',
      output: [],
      explanation: 'The first attempt erased the markers. The index is still unmerged, so you can recreate the conflict if you are willing to discard this draft.',
      snapshot: { ...conflict, workingTree: [{ path: 'README.md', status: 'conflicted', content: 'draft\n' }] },
    },
    {
      command: 'git checkout -m -- README.md && cat README.md',
      output: ['<<<<<<< HEAD', 'topic', '=======', 'main', '>>>>>>> main'],
      explanation: 'Git 2.98 restores the original HEAD and main labels here. Replace the whole marked section with the agreed text, then stage the file.',
      snapshot: conflict,
      predict: {
        question: 'What will git add do during this merge?',
        options: ['Create the merge commit', 'Record one resolved version in the index', 'Make main the current branch'],
        correctIndex: 1,
        explanation: 'Staging replaces the unmerged entries. The merge still needs a commit.',
      },
    },
    {
      command: 'echo resolved > README.md && git add -- README.md',
      output: [],
      explanation: 'The index now contains “resolved”. The working file matches it. Check the merge state before continuing.',
      snapshot: staged,
    },
    {
      command: 'git status',
      output: [
        'On branch topic',
        'All conflicts fixed but you are still merging.',
        '  (use "git merge --continue" to conclude the merge)',
        '',
        'Changes to be committed:',
        '\tmodified:   README.md',
      ],
      explanation: 'Git 2.98 suggests git merge --continue once all conflicts are staged. Review the staged result and accept the merge message in the editor.',
      snapshot: staged,
    },
    {
      command: 'git merge --continue',
      output: ["[topic c4] Merge branch 'main' into topic"],
      explanation: 'The resolution is in c4. Its first parent is topic’s old tip c2 and its second is main’s c3. Both change lists are clean.',
      snapshot: merged,
    },
  ],
}
