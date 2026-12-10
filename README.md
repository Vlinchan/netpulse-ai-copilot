# NetPulse AI — Network & IT Incident Copilot

An enterprise-style **AIOps & Network Operations Dashboard** combining live telemetry visualization, an interactive Layer-2/Layer-3 network topology map, a fault-injection simulator, a Windows PowerShell diagnostic collector, and an AI Incident Copilot powered by **Google Gemini 2.0 Flash** (with a built-in zero-key diagnostic engine).

## Architecture (Zero-Build ES6 Modules)

```text
netpulse-ai-copilot/
├── index.html                  # Semantic NOC dashboard shell
├── css/
│   └── styles.css              # Dark NOC theme, glassmorphism & animations
├── js/
│   ├── main.js                 # App bootstrap, event wiring & state orchestration
│   ├── config.js               # Fleet inventory, topology links, faults & sample logs
│   ├── telemetry.js            # Live RTT / packet-loss simulation & Chart.js controller
│   ├── topology.js             # Interactive HTML5 Canvas L2/L3 network topology map
│   ├── diagnostics.js          # Built-in AIOps heuristic engine + Gemini 2.0 Flash API
│   └── ui.js                   # Fleet cards, incident queue, KPIs, clipboard & toasts
├── scripts/
│   └── netpulse-probe.ps1      # Read-only Windows PowerShell diagnostic collector
└── README.md
```

## Key Capabilities
- **Interactive Network Topology Map (`js/topology.js`):** Real-time HTML5 Canvas node-and-link graph with animated traffic packets and flashing critical/degraded fault rings.
- **Live Telemetry & Fault Simulator (`js/telemetry.js`):** Dual-axis Chart.js stream tracking RTT (ms) and packet loss (%), with 1-click DNS, WAN latency, switch err-disable, and DHCP/APIPA fault injection.
- **Hybrid AI Diagnostic Engine (`js/diagnostics.js`):** Supports optional BYOK **Google Gemini 2.0 Flash** (stored strictly in browser `localStorage`, never committed to Git) with automatic fallback to a deterministic networking heuristic engine.
- **Real Endpoint Collector (`scripts/netpulse-probe.ps1`):** Run on any Windows workstation to collect `ipconfig`, `ping`, `nslookup`, and active TCP stats to paste straight into the Copilot.

## Deploying to GitHub Pages
1. Push all files to your `main` branch.
2. Go to **Settings → Pages → Branch**, select **`main`** and **`/(root)`**, and click **Save**.

## Live Website
https://vlinchan.github.io/netpulse-ai-copilot/
