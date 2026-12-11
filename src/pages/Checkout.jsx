import { useState } from 'react'
import { apm } from '../apm'

export default function Checkout() {
  const [status, setStatus] = useState('')

  // Uncaught error: the agent picks it up by itself.
  const payAndCrash = () => {
    const cart = undefined
    return cart.items.length // TypeError on purpose
  }

  // Handled error: you catch it, then report it yourself.
  const payAndReport = () => {
    try {
      throw new Error('Payment gateway refused the card')
    } catch (err) {
      apm.captureError(err)
      setStatus('Payment failed. The error was reported to Elastic.')
    }
  }

  return (
    <section>
      <h1>Checkout</h1>
      <p className="muted">Two ways an error reaches Elastic.</p>

      <div className="actions">
        <button className="danger" onClick={payAndCrash}>Pay (uncaught error)</button>
        <button className="danger" onClick={payAndReport}>Pay (handled error)</button>
      </div>

      <p className="status" role="status">{status}</p>
    </section>
  )
}
