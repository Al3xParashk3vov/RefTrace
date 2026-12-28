import { describe, expect, it } from 'vitest'
import type { GraphSnapshot } from '../core/scenario'
import { cards, categories, filterCards } from '../ui/recovery'
import { branches } from './branches'
import { createRegistry, scenarios } from './registry'

describe('scenario registry', () => {
  const first = branches.steps[0]
  const second = { ...branches, id: 'another', number: 2 }

  it('lists nine unique scenarios in curriculum order', () => {
    expect(scenarios.map(s => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(new Set(scenarios.map(s => s.id)).size).toBe(9)
    for (const { steps } of scenarios.slice(1)) {
      expect(steps.length).toBeGreaterThanOrEqual(5)
      expect(steps.length).toBeLessThanOrEqual(7)
      expect(steps.slice(0, -1).some(step => step.predict)).toBe(true)
    }
  })

  it.each(scenarios)('resolves every graph reference and answer in $id', scenario => {
    for (const { snapshot, predict } of scenario.steps) {
      const { commits, branches, tags, head, reflog, stash } = snapshot
      const ids = new Set(commits.map(c => c.id))
      const current = head.mode === 'branch' ? branches[head.ref] : head.commitId
      const targets = [
        current, ...Object.values(branches), ...Object.values(tags),
        ...commits.flatMap(c => c.parents), ...[...reflog, ...stash].map(entry => entry.commitId),
      ]
      for (const target of targets) expect(ids).toContain(target)
      expect(reflog[0]?.commitId).toBe(current)
      if (predict) {
        expect(Number.isInteger(predict.correctIndex)).toBe(true)
        expect(predict.options[predict.correctIndex]).toBeDefined()
      }
    }
  })

  it('loads the verified fixture and sorts registered scenarios by number', () => {
    expect(scenarios[0]).toBe(branches)
    expect(createRegistry([second, branches])).toEqual([branches, second])
  })

  it('rejects empty registries, invalid metadata and duplicate identifiers', () => {
    expect(() => createRegistry([])).toThrow(/Empty/)
    expect(() => createRegistry([{ ...branches, number: 0 }])).toThrow(/metadata/)
    expect(() => createRegistry([branches, { ...second, id: branches.id }])).toThrow(/Duplicate/)
    expect(() => createRegistry([branches, { ...second, number: 1 }])).toThrow(/Duplicate/)
  })

  it('validates the initial state, later commands and prediction answers', () => {
    expect(() => createRegistry([{ ...branches, steps: [{ ...first, command: 'git status' }] }]))
      .toThrow(/initial/)
    expect(() => createRegistry([{ ...branches, steps: [first, first] }])).toThrow(/command/)
    const predict = { ...first.predict!, correctIndex: first.predict!.options.length }
    expect(() => createRegistry([{ ...branches, steps: [{ ...first, predict }] }])).toThrow(/prediction/)
  })

  it('checks graph consistency in every scenario and step', () => {
    function validate(changes: Partial<GraphSnapshot>) {
      const snapshot = { ...first.snapshot, ...changes }
      createRegistry([branches, { ...second, steps: [first, { ...first, command: 'git status', snapshot }] }])
    }
    const root = first.snapshot.commits[0]!
    expect(() => validate({ branches: { main: 'c9' } })).toThrow(/Unknown commit/)
    expect(() => validate({ tags: { release: 'c9' } })).toThrow(/Unknown commit/)
    expect(() => validate({ reflog: [{ ref: 'HEAD', commitId: 'c9', message: 'missing' }] })).toThrow(/Unknown commit/)
    expect(() => validate({ head: { mode: 'branch', ref: 'missing' } })).toThrow(/HEAD/)
    expect(() => validate({ head: { mode: 'detached', commitId: 'c9' } })).toThrow(/Unknown commit/)
    expect(() => validate({ commits: [root, root] })).toThrow(/Duplicate/)
    expect(() => validate({ commits: [{ ...root, parents: ['c1'] }] })).toThrow(/cycle/)
    expect(() => validate({ commits: [{ ...root, parents: ['c9'] }] })).toThrow(/Unknown commit/)
  })
})

describe('recovery map', () => {
  it('accepts empty searches and offers guides for every category', () => {
    expect(cards.length).toBeGreaterThanOrEqual(12)
    expect(filterCards('  ', 'All')).toEqual(cards)
    for (const category of categories) expect(filterCards('', category).length).toBeGreaterThan(0)
  })

  it('matches commands, situations and explanations across case and whitespace', () => {
    expect(filterCards('  --SOFT   staged ', 'Undo')).toHaveLength(1)
    expect(filterCards('detached HEAD', 'Branching')[0]?.title).toBe('Detached HEAD rescue')
    expect(filterCards('detached HEAD', 'Undo')).toEqual([])
    expect(filterCards('no such guide', 'All')).toEqual([])
  })

  it('includes version notes across topics and keeps the preview distinct', () => {
    for (const term of ['@{p}', 'ignore-revs', '--follow=merges', '90 days', 'merge --continue', 'history squash', '--ref-storage-format=']) {
      expect(filterCards(term, 'Git 2.98+').length).toBeGreaterThan(0)
    }
    expect(filterCards('3.0', 'Git 2.98+').map(card => card.title)).toEqual(['Git 3.0 Preview'])
  })
})
