# diagrams-and-charts — diagrams, PR review parts and declarative SVG charts

Reference for the zero-dependency diagram CSS parts (7 kinds) and declarative SVG charts (7 kinds) shared by all modes: `doc` / `dashboard` / `slides` / `mockup`.
All of them follow the DADS tokens and the 7-color palettes (`--dads-chart-1..6`) automatically, and hold up at mobile width (390px).

> **Rule in documents (never let a figure speak alone)**: when you place a diagram or chart in `doc` mode, do not drop the figure in by itself. **Always write 1–2 lines of body text right before it that summarize what to read from it (what changed and how, or where to look).**

---

## A. Diagram and PR review parts (CSS only, no coordinate drift)

### 1. Review decision summary (`.dads-review-meta`)
Lists a PR's intent, impact, reversibility (One-way / Two-way Door) and review points at the top. Emphasize with `data-tone="key|warning|danger"`.

```html
<div class="dads-review-meta">
  <div class="dads-review-card" data-tone="key">
    <span class="dads-review-card-label">Intent</span>
    <p class="dads-review-card-value">Stop double-counting webhooks</p>
    <p class="dads-review-card-note">Adds idempotency keys and exponential backoff</p>
  </div>
  <div class="dads-review-card" data-tone="warning">
    <span class="dads-review-card-label">Reversibility</span>
    <p class="dads-review-card-value">Two-way Door (can roll back with a flag)</p>
    <p class="dads-review-card-note">Only adds a new table</p>
  </div>
</div>
```

### 2. Process flow (`.dads-flow`)
A linear flow plus branches. Mark differences on each node with `data-status="added|changed|removed"`.

```html
<div class="dads-flow" role="group" aria-label="Process flow">
  <div class="dads-flow-step">
    <div class="dads-flow-step-head"><h4 class="dads-flow-step-title">1. Receive webhook</h4></div>
    <p class="dads-flow-step-desc">Verify the signature header</p>
  </div>
  <div class="dads-flow-arrow" aria-hidden="true">→</div>
  <div class="dads-flow-step" data-status="added">
    <div class="dads-flow-step-head">
      <h4 class="dads-flow-step-title">2. Idempotency check</h4>
      <span class="dads-badge dads-badge--primary">New</span>
    </div>
    <p class="dads-flow-step-desc">Drop duplicates with a UNIQUE constraint</p>
  </div>
  <div class="dads-flow-branch">
    <div class="dads-flow-step" data-status="added">
      <h4 class="dads-flow-step-title">Branch A: new event</h4>
      <p class="dads-flow-step-desc">Record the sale and return 200</p>
    </div>
    <div class="dads-flow-step" data-status="changed">
      <h4 class="dads-flow-step-title">Branch B: transient error</h4>
      <p class="dads-flow-step-desc">Retry up to 5 times with exponential backoff</p>
    </div>
  </div>
</div>
```

### 3. Before / After comparison (`.dads-compare`)
```html
<div class="dads-compare">
  <div class="dads-compare-pane" data-kind="before">
    <div class="dads-compare-head"><h4 class="dads-compare-title">Before</h4></div>
    <ul class="dads-compare-list">
      <li>INSERTs a sales record on every duplicate delivery</li>
      <li>Returns 500 immediately on a DB timeout</li>
    </ul>
  </div>
  <div class="dads-compare-pane" data-kind="after">
    <div class="dads-compare-head"><h4 class="dads-compare-title">After</h4></div>
    <ul class="dads-compare-list">
      <li class="is-highlight">Safely skips duplicates with a UNIQUE constraint on (provider, event_id)</li>
      <li class="is-highlight">Retries automatically up to 5 times with exponential backoff, then moves to a DLQ</li>
    </ul>
  </div>
</div>
```

### 4. Impact and layer map (`.dads-arch`)
Shows the scope of a change with `data-impact="new|touched|unchanged"`.

```html
<div class="dads-arch">
  <div class="dads-arch-layer">
    <div class="dads-arch-layer-name">Edge / Routes</div>
    <div class="dads-arch-nodes">
      <span class="dads-arch-node" data-impact="touched">webhooks/stripe.ts (changed)</span>
      <span class="dads-arch-node" data-impact="unchanged">auth/session.ts</span>
    </div>
  </div>
  <div class="dads-arch-layer">
    <div class="dads-arch-layer-name">Service / DB</div>
    <div class="dads-arch-nodes">
      <span class="dads-arch-node" data-impact="new">idempotency.ts (new)</span>
      <span class="dads-arch-node" data-impact="new">0042_webhook_idempotency.sql (new)</span>
    </div>
  </div>
</div>
```

### 5. Lightweight sequence diagram (`.dads-seq`)
```html
<div class="dads-seq">
  <div class="dads-seq-actors">
    <div class="dads-seq-actor">Stripe</div>
    <div class="dads-seq-actor">Webhook API</div>
    <div class="dads-seq-actor">Database</div>
  </div>
  <div class="dads-seq-rows">
    <div class="dads-seq-row"><span class="dads-seq-path">Stripe → API</span><span class="dads-seq-msg">POST /webhooks/stripe (event_id)</span></div>
    <div class="dads-seq-row" data-tone="key"><span class="dads-seq-path">API → DB</span><span class="dads-seq-msg">INSERT OR IGNORE webhook_events</span></div>
    <div class="dads-seq-row"><span class="dads-seq-path">API → Stripe</span><span class="dads-seq-msg">200 OK (idempotent success, even for duplicates)</span></div>
  </div>
</div>
```

### 6. Mini diff block (`.dads-diff`)
```html
<div class="dads-diff">
  <div class="dads-diff-head">
    <span>routes/webhooks/stripe.ts</span>
    <span class="dads-diff-stats"><span class="dads-diff-stat-add">+14</span><span class="dads-diff-stat-del">-3</span></span>
  </div>
  <div class="dads-diff-grid">
    <pre class="dads-diff-pane"><span class="dads-diff-pane-label">Before</span><code class="dads-diff-line dads-diff-line--del">- await recordPayment(event)</code></pre>
    <pre class="dads-diff-pane"><span class="dads-diff-pane-label">After</span><code class="dads-diff-line dads-diff-line--add">+ const lock = await acquireIdempotency(event.id)</code><code class="dads-diff-line dads-diff-line--add">+ if (!lock.acquired) return ok({ duplicate: true })</code><code class="dads-diff-line dads-diff-line--add">+ await recordPayment(event)</code></pre>
  </div>
</div>
```

### 7. Step-linked highlight (`.dads-walkthrough`)
Clicking a `[data-step="1"]` button on the left makes `[data-step-target="1"]` in the diagram on the right `.is-active` (`bundle.mjs` wires this up automatically).

---

## B. Declarative SVG charts (7 kinds, generated at build time)

Do not compute raw `<svg>` coordinates by hand. Write the JSON blocks below and `scripts/bundle.mjs` generates static SVG with a zero baseline, actual-value labels and the DADS 7-color palettes.

```html
<!-- 1. Horizontal bar (hbar) -->
<div class="dads-chart" data-chart="hbar">
  <script type="application/json">
  { "title": "Issues by category", "unit": "issues", "items": [{ "label": "Payments API", "value": 42, "highlight": true }, { "label": "Auth", "value": 18 }] }
  </script>
</div>

<!-- 2. Vertical bar / Before-After comparison (bar) -->
<div class="dads-chart" data-chart="bar">
  <script type="application/json">
  { "title": "P95 latency comparison", "unit": "ms", "labels": ["Normal", "Duplicate delivery", "On retry"], "series": [{ "name": "Before", "values": [120, 240, 890] }, { "name": "After", "values": [115, 28, 180] }] }
  </script>
</div>

<!-- 3. 100% stacked bar (stacked) -->
<div class="dads-chart" data-chart="stacked">
  <script type="application/json">
  { "title": "Mix by plan", "seriesNames": ["Free", "Plus", "Team"], "rows": [{ "label": "Q3", "values": [62, 26, 12] }, { "label": "Q4", "values": [51, 31, 18] }] }
  </script>
</div>

<!-- 4. Line chart with a dashed target (line) -->
<div class="dads-chart" data-chart="line">
  <script type="application/json">
  { "title": "Monthly active teams", "unit": "teams", "labels": ["Apr", "May", "Jun", "Jul", "Aug", "Sep"], "series": [{ "name": "Actual", "values": [42, 58, 74, 96, 128, 164] }], "target": { "value": 150, "label": "Q2 target 150 teams" } }
  </script>
</div>

<!-- 5. Donut (donut) -->
<div class="dads-chart" data-chart="donut">
  <script type="application/json">
  { "title": "Changed files by kind", "centerLabel": "Files", "unit": "files", "items": [{ "label": "Types and fixtures", "value": 19 }, { "label": "Tests", "value": 11 }, { "label": "Core code", "value": 4 }] }
  </script>
</div>

<!-- 6. Sparkline (sparkline) -->
<div class="dads-chart dads-chart--inline" data-chart="sparkline">
  <script type="application/json">
  { "values": [12, 18, 15, 24, 31, 42], "ariaLabel": "Last 6 weeks: 12, 18, 15, 24, 31, 42" }
  </script>
</div>

<!-- 7. Scatter / 4-quadrant matrix (scatter) -->
<div class="dads-chart" data-chart="scatter">
  <script type="application/json">
  { "title": "Priority matrix of measures", "xLabel": "Effort", "yLabel": "Expected impact", "xMax": 10, "yMax": 10, "quadrants": ["Top priority", "Big bets", "Later", "Quick wins"], "points": [{ "label": "Idempotency key", "x": 3, "y": 9, "highlight": true }, { "label": "DLQ dashboard", "x": 6, "y": 7 }] }
  </script>
</div>
```
