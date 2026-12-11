// Shows, on the page itself, what the RUM agent just recorded.
// Handy while presenting: click something, see the event appear here,
// then find the same event in Kibana.
import { useEffect, useState } from 'react'
import { apm } from './apm'

export default function CaptureLog() {
  const [rows, setRows] = useState([])

  useEffect(() => {
    const add = (row) =>
      setRows((old) => [{ ...row, key: Date.now() + Math.random() }, ...old].slice(0, 12))

    // Fires each time the agent finishes a transaction.
    apm.observe('transaction:end', (tr) => {
      add({
        kind: tr.type,
        name: tr.name,
        detail: `${Math.round(tr.duration())} ms, ${tr.spans.length} spans`,
      })
    })

    // Errors are captured by the agent on its own; this listener only
    // mirrors them into the on-page list.
    const onError = (e) =>
      add({ kind: 'error', name: e.message, detail: 'sent to Elastic as an error' })
    window.addEventListener('error', onError)
    return () => window.removeEventListener('error', onError)
  }, [])

  return (
    <aside className="log" aria-live="polite">
      <h2>Recorded by the RUM agent</h2>
      {rows.length === 0 ? (
        <p className="muted">Nothing yet. Load products or change page.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Type</th><th>Name</th><th>Detail</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.kind === 'error' ? 'is-error' : ''}>
                <td>{r.kind}</td>
                <td>{r.name}</td>
                <td>{r.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </aside>
  )
}
