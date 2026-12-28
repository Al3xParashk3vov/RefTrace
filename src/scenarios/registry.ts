import type { CommitId, GraphSnapshot, Scenario } from '../core/scenario'
import { branches } from './branches'
import { threeTrees } from './threeTrees'
import { reset } from './reset'
import { mergeRebase } from './mergeRebase'
import { conflicts } from './conflicts'
import { detached } from './detached'
import { reflog } from './reflog'
import { cherryPick } from './cherryPick'
import { modernGit } from './modernGit'

function validateGraph({ commits, branches, tags, head, stash, reflog }: GraphSnapshot) {
  const graph = new Map(commits.map(commit => [commit.id, commit.parents]))
  if (graph.size !== commits.length) throw new Error('Duplicate commit ID')

  const visiting = new Set<CommitId>()
  const visited = new Set<CommitId>()
  function visit(id: CommitId) {
    if (visited.has(id)) return
    const parents = graph.get(id)
    if (!parents) throw new Error(`Unknown commit ${id}`)
    if (visiting.has(id)) throw new Error('Commit cycle')
    visiting.add(id)
    parents.forEach(visit)
    visiting.delete(id)
    visited.add(id)
  }
  graph.forEach((_, id) => visit(id))
  Object.values(branches).forEach(visit)
  Object.values(tags).forEach(visit)
  if (head.mode === 'detached') visit(head.commitId)
  else if (!Object.hasOwn(branches, head.ref)) throw new Error('Unknown HEAD branch')
  for (const entry of [...stash, ...reflog]) visit(entry.commitId)
}

export function createRegistry(entries: readonly Scenario[]): readonly Scenario[] {
  if (!entries.length) throw new Error('Empty scenario registry')
  const ids = new Set<string>()
  const numbers = new Set<number>()
  for (const scenario of entries) {
    const { id, number, title, steps } = scenario
    if (!id.trim() || !title.trim() || !Number.isSafeInteger(number) || number < 1) {
      throw new Error('Invalid scenario metadata')
    }
    if (ids.has(id) || numbers.has(number)) throw new Error('Duplicate scenario ID or number')
    ids.add(id)
    numbers.add(number)
    if (!steps.length || steps[0].command !== null) throw new Error(`${id}: missing initial step`)
    steps.forEach(({ command, predict, snapshot }, index) => {
      if (index && !command?.trim()) throw new Error(`${id}: missing command at step ${index}`)
      if (predict && (!Number.isInteger(predict.correctIndex) ||
        predict.correctIndex < 0 || predict.correctIndex >= predict.options.length)) {
        throw new Error(`${id}: invalid prediction at step ${index}`)
      }
      validateGraph(snapshot)
    })
  }
  return [...entries].sort((a, b) => a.number - b.number)
}

export const scenarios = createRegistry([
  branches, threeTrees, reset, mergeRebase, conflicts, detached, reflog, cherryPick, modernGit,
])
