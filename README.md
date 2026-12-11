# Elastic RUM demo (React)

A small React shop that sends Real User Monitoring data to Elastic.
You click buttons in the app, then look at the result in Kibana.

Tested with: Node 22, `@elastic/apm-rum` 5.17.5, `@elastic/apm-rum-react` 2.0.11,
React 18.3.1, react-router-dom 6.30.6, Vite 6.

## What is in the box

```
elastic-rum-demo/
├── .env.example         APM endpoint settings (copy to .env)
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── apm.js           starts the RUM agent
    ├── main.jsx         loads apm.js first, then React
    ├── App.jsx          routes wrapped in <ApmRoutes>
    ├── CaptureLog.jsx   on-page list of what the agent recorded
    ├── styles.css
    └── pages/
        ├── Shop.jsx     API calls + custom transaction
        └── Checkout.jsx JavaScript errors
```

## Before you start

- Node.js 18 or newer (`node -v`)
- An Elastic deployment with an APM Server. The easy option is an
  **Elastic Cloud Hosted** trial. Do **not** use a Serverless project:
  the RUM agent is not available there.

---

## Part 1: Elastic setup

### Step 1. Create the deployment
1. Sign up at https://cloud.elastic.co and create an **Elastic Cloud Hosted**
   deployment.
2. Wait until it is healthy, then open Kibana.

### Step 2. Copy the APM endpoint
In the Elastic Cloud console, open your deployment page and copy the
**APM endpoint** URL. It looks like
`https://<id>.apm.<region>.<provider>.cloud.es.io:443`.

### Step 3. Enable RUM (it is off by default)
1. In Kibana, open **Fleet**.
2. Open the **Agent policies** tab and select the policy that holds the
   **Elastic APM** integration.
3. On the Elastic APM integration choose **Actions > Edit integration**.
4. Under **Real User Monitoring**, switch **Enable RUM** on.
5. Leave **Allowed Origins** as `*` for the demo.
6. Save and deploy the change.

Self-managed APM Server instead? Put this in `apm-server.yml` and restart:

```yaml
apm-server.rum.enabled: true
apm-server.rum.allow_origins: ['http://localhost:5173']
```

---

## Part 2: Run the React app

### Step 4. Install
```bash
unzip elastic-rum-demo.zip
cd elastic-rum-demo
npm install
```

### Step 5. Point the app at your APM Server
```bash
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `.env`:
```
VITE_APM_SERVER_URL=https://<your-apm-endpoint>
VITE_APM_SERVICE_NAME=rum-demo
VITE_APM_ENVIRONMENT=demo
```

### Step 6. Start
```bash
npm run dev
```
Open http://localhost:5173.

If you see a yellow "RUM agent is off" banner, `.env` is missing or still
has the placeholder URL. Fix it and restart `npm run dev`.

### Step 7. Check that data leaves the browser
1. Open browser DevTools > **Network**.
2. Filter by `rum`.
3. Click **Load products**.
4. Within a few seconds you should see a POST to `/intake/v2/rum/events`
   with status **202**.

---

## Part 3: The demo script

Do these in order. After each one, the "Recorded by the RUM agent" panel at
the bottom of the page shows the event. Kibana shows it a few seconds later.

| # | Action in the app | Event type | Where to look in Kibana |
|---|---|---|---|
| 1 | Reload the page | `page-load` | Service `rum-demo` > Transactions > type `page-load` |
| 2 | Click **Checkout**, then **Shop** | `route-change` | Transactions > type `route-change` |
| 3 | Click **Load products** | `user-interaction` with 1 fetch span | Transactions > type `user-interaction` > open a sample, see the timeline |
| 4 | Click **Load slowly** | `user-interaction` with 3 fetch spans in a row | Same place; compare the duration with #3 |
| 5 | Click **Request missing product** | fetch span with status 404 | Open the transaction, click the span, see the HTTP status |
| 6 | Click **Run price calculation** | `custom` transaction `price-calculation` | Transactions > type `custom` |
| 7 | Checkout > **Pay (uncaught error)** | error `TypeError` | Service `rum-demo` > Errors |
| 8 | Checkout > **Pay (handled error)** | error `Payment gateway refused the card` | Service `rum-demo` > Errors |

In Kibana: **Observability > Applications > Service inventory > rum-demo**.
Set the time picker to "Last 15 minutes".

For Core Web Vitals (LCP, CLS, INP) and the browser / OS / location
breakdown, open **Observability > User Experience**.
INP needs RUM agent 5.16.0+ and Kibana 8.12+. It only fills in after you
click or type on the page and then leave or hide the tab.

---

## How the code works

**`src/apm.js`** calls `init()` once. This alone gives you page-load
timing, fetch/XHR spans, click transactions and uncaught errors.

**`src/main.jsx`** imports `./apm` on the first line so the agent starts
before React.

**`src/App.jsx`** uses `<ApmRoutes>` from `@elastic/apm-rum-react` in place
of `<Routes>`. Each route change becomes a `route-change` transaction named
after the route path. This works with `BrowserRouter` on react-router v6.
`RouterProvider` is not supported by the package.

**`src/pages/Shop.jsx`** shows automatic fetch spans and a manual
transaction (`apm.startTransaction` / `startSpan` / `end`).

**`src/pages/Checkout.jsx`** shows an uncaught error (captured
automatically) and a handled one (`apm.captureError(err)`).

**`src/CaptureLog.jsx`** listens with `apm.observe('transaction:end', ...)`
and prints each finished transaction on the page. It is only for the demo.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Yellow "agent is off" banner | `.env` missing or placeholder | Do Step 5, restart dev server |
| POST to `/intake/v2/rum/events` returns 403 | RUM not enabled, or origin not allowed | Redo Step 3; check Allowed Origins |
| CORS error in the console | Allowed Origins does not include `http://localhost:5173` | Add it, or use `*` for the demo |
| No request to `/intake/...` at all | Ad blocker or privacy extension | Disable it for localhost |
| Service not in Kibana | Time range too narrow, or data still arriving | Use "Last 15 minutes", wait 30 seconds |
| User Experience page empty | No `page-load` events yet | Reload the app page a few times |

---

## Next step: connect a backend

To show one trace from browser to server:

1. Run a backend with an Elastic APM agent (for example FastAPI with
   `elastic-apm`).
2. In `src/apm.js`, uncomment `distributedTracingOrigins` and set your
   backend origin.
3. In the backend CORS settings, allow the `traceparent` and `tracestate`
   request headers.
4. Call your backend from a button. The trace in Kibana will then show the
   browser transaction and the backend transaction together.

## Notes

- Kibana menu names and the location of the APM endpoint in the Cloud
  console can differ slightly between versions.
- `transactionSampleRate` is `1.0` here. Lower it for real traffic.
- Demo API calls go to `jsonplaceholder.typicode.com`, a public test API.
