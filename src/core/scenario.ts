// Stable scenario-local labels (c1, c2, ...) double as display names.
export type CommitId = `c${bigint}`

export interface Commit {
  readonly id: CommitId
  readonly shortHash?: string
  readonly parents: readonly CommitId[]
  readonly message: string
  readonly reachable: boolean
  readonly lane?: number
  readonly branchHint?: string
}

export type Head =
  | { readonly mode: 'branch'; readonly ref: string }
  | { readonly mode: 'detached'; readonly commitId: CommitId }

type FileStatus = 'unchanged' | 'added' | 'modified' | 'deleted' | 'renamed' | 'conflicted'

export interface FileState<Status extends string = FileStatus> {
  readonly path: string
  readonly status: Status
  readonly content?: string
}

export interface StashEntry {
  readonly commitId: CommitId
  readonly message: string
}

export interface ReflogEntry {
  readonly ref: string
  readonly commitId: CommitId
  readonly message: string
}

export interface GraphSnapshot {
  readonly commits: readonly Commit[]
  readonly branches: Readonly<Record<string, CommitId>>
  readonly tags: Readonly<Record<string, CommitId>>
  readonly head: Head
  readonly index: readonly FileState[]
  readonly workingTree: readonly FileState<FileStatus | 'untracked'>[]
  // Both lists are newest first.
  readonly stash: readonly StashEntry[]
  readonly reflog: readonly ReflogEntry[]
}

export interface Prediction {
  readonly question: string
  readonly options: readonly [string, string, ...string[]]
  readonly correctIndex: number
  readonly explanation: string
}

export interface Step {
  readonly command: string | null // null denotes the initial state
  readonly output: readonly string[]
  readonly explanation: string
  readonly snapshot: GraphSnapshot
  readonly predict?: Prediction
}

export interface Scenario {
  readonly id: string
  readonly number: number
  readonly title: string
  readonly difficulty: 'beginner' | 'intermediate' | 'advanced'
  readonly summary: string
  readonly minGitVersion?: `${number}.${number}` | `${number}.${number}.${number}`
  readonly tags?: readonly string[]
  readonly steps: readonly [Step, ...Step[]]
}
