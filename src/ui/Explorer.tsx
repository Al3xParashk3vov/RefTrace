import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { GraphSnapshot, Prediction, Scenario } from '../core/scenario'
import { scenarios } from '../scenarios/registry'
import { Icon } from './Icon'

function Graph({ snapshot }: { snapshot: GraphSnapshot }) {
  const { commits, branches, tags, head } = snapshot
  const current = head.mode === 'branch' ? branches[head.ref] : head.commitId
  const canvas = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const viewport = canvas.current!
    const node = viewport.querySelector<HTMLElement>('.current')
    if (node) viewport.scrollLeft = node.offsetLeft - viewport.clientWidth / 2
  }, [current, commits.length])
  const positions = new Map(commits.map(({ id, lane }, i) => [id, {
    x: `${(i + 0.5) * 100 / commits.length}%`, y: 120 + (lane ?? 0) * 170,
  }]))
  const height = Math.max(120, ...[...positions.values()].map(point => point.y)) + 95
  return <section className="panel">
    <h2><Icon name="graph" />Commit graph <small>{commits.length} commits</small></h2>
    <div className="canvas" ref={canvas} tabIndex={0} role="region" aria-label="Commit graph, scroll horizontally">
      <div className="graph" style={{ minWidth: commits.length * 140, maxWidth: commits.length * 200, height }}>
        <svg width="100%" height="100%" aria-hidden="true">
          {commits.map(({ id, parents }) => parents.map(parent => {
            const from = positions.get(parent)!
            const to = positions.get(id)!
            return <line key={id + parent} x1={from.x} x2={to.x} y1={from.y} y2={to.y} />
          }))}
        </svg>
        {commits.map(({ id, message, parents, reachable }) => {
          const { x, y } = positions.get(id)!
          return <div key={id} className={id === current ? 'node current' : reachable ? 'node' : 'node unreachable'} style={{ left: x, top: y }}>
            <div className="refs" style={{ width: 140 }}>
              {!reachable && <small>unreachable</small>}
              {current === id && <b>HEAD{head.mode === 'branch' ? ` → ${head.ref}` : ' detached'}</b>}
              {Object.entries(branches).map(([name, tip]) => tip === id &&
                !(head.mode === 'branch' && head.ref === name) && <span key={name}>{name}</span>)}
              {Object.entries(tags).map(([name, tip]) => tip === id && <span key={name}>tag: {name}</span>)}
            </div>
            <strong title={`Parents: ${parents.join(', ') || 'none'}`}>{id}</strong>
            <span className="sr-only">Parents: {parents.join(', ') || 'none'}</span>
            <div className="message" style={{ width: 132 }}>{message}</div>
          </div>
        })}
      </div>
    </div>
  </section>
}

function Quiz({ prediction }: { prediction: Prediction }) {
  const [answer, setAnswer] = useState<number>()
  const { question, options, correctIndex, explanation } = prediction
  return <section className="panel quiz" aria-labelledby="question">
    <h2><Icon name="idea" />Predict the next step</h2>
    <p id="question">{question}</p>
    {options.map((option, i) => <button key={i} aria-pressed={answer === i}
      className={answer === i ? i === correctIndex ? 'correct' : 'incorrect' : ''}
      onClick={() => setAnswer(i)}>{option}</button>)}
    <p role="status">{answer !== undefined && <span key={answer}>
      <strong>{answer === correctIndex ? 'Correct! ' : 'Try again. '}</strong>{explanation}
    </span>}</p>
  </section>
}

function Walkthrough({ scenario, active }: { scenario: Scenario, active: boolean }) {
  const { steps } = scenario
  const [index, setIndex] = useState(0)
  const [resetCount, setResetCount] = useState(0)
  const { snapshot, command, output, explanation, predict } = steps[index]!
  const next = steps[index + 1]
  const step = `Step ${index + 1} of ${steps.length}`

  useEffect(() => {
    if (!active) return
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable], .canvas, dialog, [role="dialog"], [aria-modal="true"], [popover]')) return
      if (event.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1))
      if (event.key === 'ArrowRight') setIndex(i => Math.min(steps.length - 1, i + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, steps])

  return <div className="workspace">
    <div className="stack">
      <Graph key={resetCount} snapshot={snapshot} />
      <section className="panel terminal">
        <h2><Icon name="terminal" />Terminal <small>Simulated</small></h2>
        <pre>{command && <><b>$</b> {command}{'\n'}</>}{output.join('\n')}</pre>
      </section>
      <section className="panel files">
        <h2><Icon name="folder" />Repository state</h2>
        {(['workingTree', 'index', 'stash', 'reflog'] as const).map((key, i) =>
          <details key={key} open={i < 2}>
            <summary>{['Working tree', 'Index', 'Stash', 'Reflog'][i]} ({snapshot[key].length})</summary>
            {snapshot[key].map((entry, j) => <code key={j}>{'path' in entry
              ? `${entry.status}  ${entry.path}` : `${entry.commitId}  ${entry.message}`}</code>)}
          </details>)}
      </section>
    </div>
    <div className="stack">
      <section className="panel step">
        <div className="row">
          <strong>{step}</strong>
          <button onClick={() => { setIndex(0); setResetCount(n => n + 1) }}><Icon name="reset" />Reset</button>
        </div>
        <progress value={index + 1} max={steps.length} aria-label="Scenario progress" />
        <p role="status"><span className="sr-only">{step}. </span>{explanation}</p>
        {next && <><div className="label">Next command</div><code>{next.command}</code></>}
        <div className="controls">
          <button disabled={!index} onClick={() => setIndex(index - 1)}><Icon name="back" />Back</button>
          <button className="primary" disabled={!next} onClick={() => setIndex(index + 1)}>
            {next ? 'Next step' : 'Complete'}<Icon name={next ? 'next' : 'check'} />
          </button>
        </div>
        <small>Use ← and → to change steps or scroll the focused graph</small>
      </section>
      {predict && <Quiz key={`${resetCount}-${index}`} prediction={predict} />}
    </div>
  </div>
}

export function Explorer({ active }: { active: boolean }) {
  const [scenario, setScenario] = useState(scenarios[0]!)
  return <>
    <div className="intro">
      <div><h1>Graph Explorer</h1><p>{scenario.summary}</p></div>
      <label className="selector"><span className="label">Scenario</span>
        <select value={scenario.id} onChange={event => setScenario(scenarios[event.target.selectedIndex]!)}>
          {scenarios.map(item => <option key={item.id} value={item.id}>
            {String(item.number).padStart(2, '0')} · {item.title}
          </option>)}
        </select>
        <Icon name="down" />
      </label>
    </div>
    <Walkthrough key={scenario.id} scenario={scenario} active={active} />
  </>
}
