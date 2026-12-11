import { NavLink, Route } from 'react-router-dom'
import { ApmRoutes } from '@elastic/apm-rum-react'
import { isConfigured } from './apm'
import Shop from './pages/Shop'
import Checkout from './pages/Checkout'
import CaptureLog from './CaptureLog'

export default function App() {
  return (
    <div className="layout">
      <header className="top">
        <p className="brand">Elastic RUM demo shop</p>
        <nav>
          <NavLink to="/" end>Shop</NavLink>
          <NavLink to="/checkout">Checkout</NavLink>
        </nav>
      </header>

      {!isConfigured && (
        <p className="warning" role="alert">
          The RUM agent is off. Copy <code>.env.example</code> to{' '}
          <code>.env</code>, set <code>VITE_APM_SERVER_URL</code>, then restart{' '}
          <code>npm run dev</code>.
        </p>
      )}

      <main>
        {/* Every Route inside ApmRoutes becomes a route-change transaction. */}
        <ApmRoutes>
          <Route path="/" element={<Shop />} />
          <Route path="/checkout" element={<Checkout />} />
        </ApmRoutes>
      </main>

      <CaptureLog />
    </div>
  )
}
