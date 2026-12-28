const paths = {
  branch: 'M6 3v12m0 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6Zm0 0c0-6 12 0 12-6m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6Z',
  graph: 'M2 12h6m8 0h6M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15',
  terminal: 'm4 5 7 7-7 7m9 0h7',
  reset: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  search: 'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0Zm-2 5 6 6',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  check: 'm4 12 5 5L20 6',
  idea: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4',
  folder: 'M3 5h7l2 3h9v12H3Z',
  history: 'M3 5v6h6M3 11a9 9 0 1 1 2 7m7-11v5l3 2',
  conflict: 'M12 3 2 20h20ZM12 10v4m0 3v.1',
  down: 'm6 9 6 6 6-6',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}
