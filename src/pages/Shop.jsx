import { useState } from 'react'
import { apm } from '../apm'

const API = 'https://jsonplaceholder.typicode.com'

export default function Shop() {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('')

  // Fast API call. The click becomes a "user-interaction" transaction
  // and the fetch shows up as a span inside it.
  const loadProducts = async () => {
    setStatus('Loading products…')
    const res = await fetch(`${API}/posts?_limit=6`)
    setProducts(await res.json())
    setStatus('Products loaded')
  }

  // Slow API call: three requests one after another, so the transaction
  // in Kibana shows three spans in a row.
  const loadSlowly = async () => {
    setStatus('Loading slowly…')
    for (const id of [1, 2, 3]) {
      await fetch(`${API}/comments?postId=${id}`)
    }
    setStatus('Slow load finished')
  }

  // Failing API call: the span is recorded with status 404.
  const loadMissing = async () => {
    setStatus('Requesting a product that does not exist…')
    const res = await fetch(`${API}/posts/999999`)
    setStatus(`Server answered ${res.status}`)
  }

  // Custom transaction: time any piece of your own code.
  const runCustom = () => {
    const tr = apm.startTransaction('price-calculation', 'custom')
    const span = tr.startSpan('heavy-loop', 'app')
    let total = 0
    for (let i = 0; i < 30_000_000; i++) total += i % 7
    span.end()
    tr.end()
    setStatus(`Custom transaction finished (result ${total})`)
  }

  return (
    <section>
      <h1>Shop</h1>
      <p className="muted">Each button produces a different kind of RUM event.</p>

      <div className="actions">
        <button onClick={loadProducts}>Load products</button>
        <button onClick={loadSlowly}>Load slowly</button>
        <button onClick={loadMissing}>Request missing product</button>
        <button onClick={runCustom}>Run price calculation</button>
      </div>

      <p className="status" role="status">{status}</p>

      <ul className="products">
        {products.map((p) => (
          <li key={p.id}>
            <span className="sku">Item {p.id}</span>
            {p.title}
          </li>
        ))}
      </ul>
    </section>
  )
}
