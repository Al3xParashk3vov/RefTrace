import { describe, expect, it } from 'vitest'
import type { GraphSnapshot } from '../core/scenario'
import { cards, categories, filterCards } from '../ui/recovery'
import { branches } from './branches'
import { createRegistry, scenarios } from './registry'

describe('scenario registry', () => {
  const first = branches.steps[0]
  const second = { ...branches, id: 'another', number: 2 }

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
