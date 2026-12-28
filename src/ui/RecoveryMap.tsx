import { useState } from 'react'
import { categories, filterCards, type Category } from './recovery'
import { Icon } from './Icon'

const icons = {
  Undo: 'reset', Branching: 'branch', Conflicts: 'conflict', History: 'history', 'Git 2.98+': 'terminal',
} as const

function Command({ value }: { value: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Copied')
    } catch {
      setStatus('Select the command to copy manually')
    }
  }
  return <div className="command">
    <code>{value}</code>
    <button aria-label={`Copy ${value}`} title="Copy command" onClick={copy} onBlur={() => setStatus('')}>
      <Icon name={status === 'Copied' ? 'check' : 'copy'} />
    </button>
    {status && <small role="status">{status}</small>}
  </div>
}

export function RecoveryMap() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('All')
  const results = filterCards(query, category)

  return <>
    <div className="intro">
      <div>
        <h1>Command &amp; Recovery Map</h1>
        <p>Find your situation, check the assumptions and copy one command at a time.</p>
      </div>
      <label className="search"><Icon name="search" />
        <input type="search" aria-label="Search situations and commands" placeholder="Search situations or commands…"
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
    </div>
    <div className="filters" role="group" aria-label="Filter by category">
      {categories.map(name => <button key={name} aria-pressed={name === category}
        onClick={() => setCategory(name)}>{name}</button>)}
      <small role="status">{results.length} {results.length === 1 ? 'guide' : 'guides'}</small>
    </div>
    {!results.length && <section className="empty panel">
      <Icon name="search" />
      <h2>No matching guides</h2>
      <p>Try a shorter search or choose another category.</p>
      <button className="primary" onClick={() => { setCategory('All'); setQuery('') }}>Clear filters</button>
    </section>}
    <div className="cards">
      {results.map(card => <article className="panel" key={card.title}>
        <span className={`badge ${icons[card.category]}`}>
          <Icon name={icons[card.category]} />{card.category}
        </span>
        {card.minGitVersion && <small>Requires Git {card.minGitVersion}+</small>}
        <h2>{card.title}</h2>
        <p>{card.situation}</p>
        {card.commands.map(command => <Command key={command} value={command} />)}
        <p>{card.model}</p>
        {card.update && <div className="update"><b>Git 2.98.0</b> {card.update}</div>}
      </article>)}
    </div>
  </>
}
