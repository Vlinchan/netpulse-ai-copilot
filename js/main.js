// =========================================================================
// js/main.js — Application Entrypoint, State & Closed-Loop Auto-Remediation
// =========================================================================
import { INITIAL_NODES, SAMPLE_LOGS, FAULT_SCENARIOS, STORAGE_KEY_API } from './config.js';
import { runLocalDiagnostic, runGeminiDiagnostic } from './diagnostics.js';
import { createTelemetryEngine } from './telemetry.js';
import { createTopologyMap } from './topology.js';
import { showToast, copyText, renderFleet, renderIncidents, renderKPIs, renderCopilotResult } from './ui.js';

const nodes = INITIAL_NODES.map(n => ({ ...n }));
const state = {
  streaming: true,
  apiKey: '',
  incidents: [],
  resolvedDurationsSec: []
};

let refreshAllFn = null;

function syncApiBadge() {
  const badge = document.getElementById('ai-mode-badge');
  if (badge) badge.textContent = state.apiKey ? 'Gemini Live' : 'Built-in Engine';
}

function applyRemediationToFleet(result, method) {
  const targetId = result.targetNodeId;
  let healed = false;

  nodes.forEach(n => {
    if (n.id === targetId || n.status !== 'healthy') {
      if (!targetId || n.id === targetId) {
        n.status = 'healthy';
        n.latency = 8;
        n.loss = 0;
        healed = true;
      }
    }
  });

  if (!healed) {
    nodes.forEach(n => {
      if (n.status !== 'healthy') {
        n.status = 'healthy';
        n.latency = 10;
        n.loss = 0;
      }
    });
  }

  state.incidents.forEach(inc => {
    if (!inc.resolved && (!targetId || inc.nodeId === targetId)) {
      inc.resolved = true;
      inc.fixUsed = method.name;
      state.resolvedDurationsSec.push(Math.max(1, Math.round((Date.now() - inc.createdAt) / 1000)));
    }
  });

  if (refreshAllFn) refreshAllFn();
  renderIncidents(state.incidents);
  showToast(`Fixed using ${method.name}!`);
}

async function runCopilot(customText) {
  const inputEl = document.getElementById('copilot-input');
  const btnLabel = document.getElementById('run-copilot-label');
  const text = (customText !== undefined ? customText : inputEl.value).trim();
  if (!text) {
    showToast('Paste a log or click a node/fault first!');
    return;
  }
  if (customText !== undefined) inputEl.value = customText;

  btnLabel.textContent = state.apiKey ? 'Querying Gemini AI...' : 'Analyzing & Building Fix Options...';
  try {
    if (state.apiKey) {
      const aiRes = await runGeminiDiagnostic(text, state.apiKey);
      renderCopilotResult(aiRes, 'GEMINI 2.0 FLASH · LIVE', applyRemediationToFleet);
      showToast('Gemini AI fix options ready!');
    } else {
      renderCopilotResult(runLocalDiagnostic(text), 'BUILT-IN AIOPS ENGINE', applyRemediationToFleet);
    }
  } catch (err) {
    console.warn('Gemini fallback:', err);
    renderCopilotResult(runLocalDiagnostic(text), 'FALLBACK ENGINE (API ERROR)', applyRemediationToFleet);
    showToast('API error — used built-in engine');
  } finally {
    btnLabel.textContent = 'Analyze & Generate Fix Runbook';
  }
}

function inspectNode(node) {
  const summary = `Node ${node.id} (${node.name}, ${node.ip}) status=${node.status.toUpperCase()}, latency=${node.latency}ms, packet_loss=${node.loss}%`;
  runCopilot(summary);
}

window.addEventListener('DOMContentLoaded', () => {
  try { state.apiKey = localStorage.getItem(STORAGE_KEY_API) || ''; } catch (_) {}
  syncApiBadge();

  const telemetry = createTelemetryEngine('telemetry-chart', nodes);
  createTopologyMap('topology-canvas', 'topology-wrap', nodes, inspectNode);

  refreshAllFn = () => {
    const { timeLabel } = telemetry.tick();
    renderKPIs(nodes, state.incidents, state.resolvedDurationsSec);
    renderFleet(nodes);
    const tickEl = document.getElementById('chart-last-tick');
    if (tickEl) tickEl.textContent = `LAST TICK ${timeLabel}`;
  };

  for (let i = 0; i < 6; i++) refreshAllFn();
  renderIncidents(state.incidents);

  setInterval(() => {
    if (state.streaming) refreshAllFn();
  }, 2000);

  // Stream Pause/Resume
  document.getElementById('stream-toggle-btn')?.addEventListener('click', () => {
    state.streaming = !state.streaming;
    document.getElementById('stream-label').textContent = state.streaming ? 'Live Telemetry' : 'Stream Paused';
    document.getElementById('stream-dot').classList.toggle('pulse-dot', state.streaming);
  });

  // Fault Simulator
  document.getElementById('fault-buttons')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-fault]');
    if (!btn) return;
    const type = btn.dataset.fault;

    if (type === 'restore') {
      nodes.forEach(n => { n.status = 'healthy'; n.latency = 10; n.loss = 0; });
      state.incidents.forEach(i => {
        if (!i.resolved) {
          i.resolved = true;
          i.fixUsed = 'Manual Fleet Restore';
          state.resolvedDurationsSec.push(Math.max(1, Math.round((Date.now() - i.createdAt) / 1000)));
        }
      });
      refreshAllFn();
      renderIncidents(state.incidents);
      showToast('All nodes restored to healthy!');
      return;
    }

    const f = FAULT_SCENARIOS[type];
    if (!f) return;
    const node = nodes.find(n => n.id === f.nodeId);
    if (node) node.status = f.status;

    state.incidents.unshift({
      id: 'INC-' + Date.now().toString().slice(-4),
      nodeId: f.nodeId,
      severity: f.severity,
      title: f.title,
      log: f.log,
      createdAt: Date.now(),
      timeStr: new Date().toLocaleTimeString([], { hour12: false }),
      resolved: false
    });
    refreshAllFn();
    renderIncidents(state.incidents);
    runCopilot(f.log);
  });

  // Fleet Card Click
  document.getElementById('fleet-grid')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-node-id]');
    if (!btn) return;
    const n = nodes.find(item => item.id === btn.dataset.nodeId);
    if (n) inspectNode(n);
  });

  // Incident Queue Actions
  document.getElementById('incident-list')?.addEventListener('click', e => {
    const diagBtn = e.target.closest('[data-triage-inc]');
    if (diagBtn) {
      const inc = state.incidents.find(i => i.id === diagBtn.dataset.triageInc);
      if (inc) runCopilot(inc.log);
      return;
    }
    const resBtn = e.target.closest('[data-resolve-inc]');
    if (resBtn) {
      const inc = state.incidents.find(i => i.id === resBtn.dataset.resolveInc);
      if (inc && !inc.resolved) {
        inc.resolved = true;
        inc.fixUsed = 'Manual Resolution';
        state.resolvedDurationsSec.push(Math.max(1, Math.round((Date.now() - inc.createdAt) / 1000)));
        const node = nodes.find(n => n.id === inc.nodeId);
        if (node) { node.status = 'healthy'; node.latency = 10; node.loss = 0; }
        refreshAllFn();
        renderIncidents(state.incidents);
        showToast(`${inc.id} marked resolved!`);
      }
    }
  });

  document.getElementById('clear-resolved-btn')?.addEventListener('click', () => {
    state.incidents = state.incidents.filter(i => !i.resolved);
    renderIncidents(state.incidents);
  });

  // Copilot Tabs & Samples
  const tabLog = document.getElementById('tab-log-btn');
  const tabQuick = document.getElementById('tab-quick-btn');
  const sampleBar = document.getElementById('sample-logs-bar');
  const copilotInput = document.getElementById('copilot-input');

  tabLog?.addEventListener('click', () => {
    tabLog.className = 'py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold transition-colors';
    tabQuick.className = 'py-2 rounded-lg text-slate-400 hover:text-slate-200 transition-colors';
    sampleBar.classList.remove('hidden');
    copilotInput.placeholder = 'Paste output from scripts/netpulse-probe.ps1, ping, tracert, or ipconfig...';
  });

  tabQuick?.addEventListener('click', () => {
    tabQuick.className = 'py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold transition-colors';
    tabLog.className = 'py-2 rounded-lg text-slate-400 hover:text-slate-200 transition-colors';
    sampleBar.classList.add('hidden');
    copilotInput.placeholder = 'Describe the IT symptom in plain English...';
  });

  sampleBar?.addEventListener('click', e => {
    const btn = e.target.closest('[data-sample]');
    if (!btn) return;
    copilotInput.value = SAMPLE_LOGS[btn.dataset.sample] || '';
    runCopilot();
  });

  document.getElementById('run-copilot-btn')?.addEventListener('click', () => runCopilot());

  // API Settings Modal
  const apiModal = document.getElementById('api-modal');
  const keyInput = document.getElementById('gemini-key-input');

  document.getElementById('api-settings-btn')?.addEventListener('click', () => {
    keyInput.value = state.apiKey;
    apiModal.classList.remove('hidden');
  });
  document.getElementById('api-modal-close')?.addEventListener('click', () => apiModal.classList.add('hidden'));
  apiModal?.addEventListener('click', e => { if (e.target.id === 'api-modal') apiModal.classList.add('hidden'); });

  document.getElementById('save-key-btn')?.addEventListener('click', () => {
    state.apiKey = keyInput.value.trim();
    try { localStorage.setItem(STORAGE_KEY_API, state.apiKey); } catch (_) {}
    syncApiBadge();
    apiModal.classList.add('hidden');
    showToast(state.apiKey ? 'Gemini API key saved locally!' : 'Switched to Built-in Engine');
  });

  document.getElementById('clear-key-btn')?.addEventListener('click', () => {
    state.apiKey = '';
    keyInput.value = '';
    try { localStorage.removeItem(STORAGE_KEY_API); } catch (_) {}
    syncApiBadge();
    apiModal.classList.add('hidden');
    showToast('Using Built-in AIOps Engine');
  });

  // Export Post-Mortem Markdown
  document.getElementById('export-report-btn')?.addEventListener('click', () => {
    const lines = [
      '# NetPulse AI — Incident Post-Mortem Report',
      `Generated: ${new Date().toLocaleString()}`,
      `Fleet Status: ${nodes.filter(n => n.status === 'healthy').length}/${nodes.length} Healthy`,
      '',
      '## Incidents',
      ...(state.incidents.length
        ? state.incidents.map(i => `- [${i.resolved ? 'RESOLVED' : i.severity}] ${i.nodeId}: ${i.title} (${i.timeStr})${i.fixUsed ? ' — ' + i.fixUsed : ''}`)
        : ['- No incidents logged in this session.'])
    ];
    copyText(lines.join('\n'), 'Post-mortem report copied as Markdown!');
  });

  if (window.lucide) window.lucide.createIcons();
});