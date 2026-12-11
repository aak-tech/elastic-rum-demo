// Starts the Elastic RUM agent. Imported first in main.jsx so it
// is running before React renders anything.
import { init as initApm } from '@elastic/apm-rum'

export const serverUrl = import.meta.env.VITE_APM_SERVER_URL || ''
export const isConfigured =
  serverUrl !== '' && !serverUrl.includes('YOUR-APM-ENDPOINT')

export const apm = initApm({
  serviceName: import.meta.env.VITE_APM_SERVICE_NAME || 'rum-demo',
  serverUrl,
  serviceVersion: '1.0.0',
  environment: import.meta.env.VITE_APM_ENVIRONMENT || 'demo',

  // Do not send anything until .env has a real endpoint.
  active: isConfigured,

  // 1.0 = record every transaction. Fine for a demo, lower it in production.
  transactionSampleRate: 1.0,

  // If you add your own backend later, list its origin here so the agent
  // attaches the traceparent header to those requests:
  // distributedTracingOrigins: ['http://localhost:8000'],
})

// Optional: attach a fake user so you can filter by user in Kibana.
apm.setUserContext({ id: 'demo-user-1', username: 'demo.user' })
