// =========================================================================
// js/ui.js — DOM Renderers, Clipboard, Toast & Interactive Remediation View
// =========================================================================

let toastTimer = null;

export function showToast(msg) {
  const t = document.getElementById('toast');
  const m = document.getElementById('toast-msg');
  if (!t || !m) return;
  m.textContent = msg;
  t.classList.remove('opacity-0', 'translate-y-3');
  t.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.add('opacity-0', 'translate-y-3');
    t.classList.remove('opacity-100', 'translate-y-0');
  }, 2400);
}

export function copyText(str, label = 'Copied to clipboard!') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(() => showToast(label)).catch(() => fallbackCopy(str, label));
  } else {
    fallbackCopy(str, label);
  }
}

function fallbackCopy(str, label) {
  const ta = document.createElement('textarea');
  ta.value = str;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); showToast(label); } catch (_) {}
  document.body.removeChild(ta);
}

export function renderFleet(nodes) {
  const grid = document.getElementById('fleet-grid');
  if (!grid) return;
  grid.innerHTML = nodes.map(n => {
    const badge = n.status === 'critical'
      ? 'bg-red-500/15 text-red-300 border-red-500/30'
      : n.status === 'degraded'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    const dot = n.status === 'critical' ? 'bg-red-400' : n.status === 'degraded' ? 'bg-amber-400' : 'bg-emerald-400';
    return `
      <button type="button" data-node-id="${n.id}"
              class="text-left rounded-xl p-3.5 bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 transition-all">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="font-mono-code text-xs font-semibold text-white">${n.id}</span>
          <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badge}">
            <span class="w-1.5 h-1.5 rounded-full ${dot}"></span>
            ${n.status.toUpperCase()}
          </span>
        </div>
        <div class="text-xs text-slate-300 font-medium">${n.name}</div>
        <div class="flex items-center justify-between text-[11px] font-mono-code text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
          <span>${n.ip}</span>
          <span>${n.latency}ms · ${n.loss.toFixed(1)}% loss</span>
        </div>
      </button>
    `;
  }).join('');
}

export function renderIncidents(incidents) {
  const list = document.getElementById('incident-list');
  if (!list) return;
  if (!incidents.length) {
    list.innerHTML = `
      <div class="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
        No active or recent incidents. Use the <strong>Fault Injection Simulator</strong> above to test live triage &amp; auto-remediation.
      </div>
    `;
    return;
  }

  list.innerHTML = incidents.map(inc => `
    <div class="rounded-xl bg-slate-900/85 border ${inc.resolved ? 'border-slate-800 opacity-75' : 'border-red-500/30'} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2 mb-1">
          <span class="font-mono-code text-[10px] px-2 py-0.5 rounded-full ${inc.resolved ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}">
            ${inc.resolved ? 'RESOLVED' : inc.severity}
          </span>
          <span class="font-mono-code text-[11px] text-slate-400">${inc.nodeId}</span>
          <span class="text-[11px] text-slate-500">${inc.timeStr}</span>
        </div>
        <div class="text-xs font-semibold text-slate-100">${inc.title}</div>
        ${inc.fixUsed ? `<div class="text-[10px] text-emerald-400 mt-0.5">Fixed via: ${inc.fixUsed}</div>` : ''}
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-triage-inc="${inc.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25">Fix Options</button>
        ${!inc.resolved ? `<button type="button" data-resolve-inc="${inc.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25">Resolve</button>` : ''}
      </div>
    </div>
  `).join('');
}

export function renderKPIs(nodes, incidents, resolvedDurationsSec) {
  const healthyCount = nodes.filter(n => n.status === 'healthy').length;
  const avgLat = Math.round(nodes.reduce((s, n) => s + n.latency, 0) / nodes.length);
  const avgLoss = (nodes.reduce((s, n) => s + n.loss, 0) / nodes.length).toFixed(1);
  const openInc = incidents.filter(i => !i.resolved).length;

  const healthEl = document.getElementById('kpi-health');
  healthEl.textContent = `${healthyCount} / ${nodes.length}`;
  healthEl.className = `font-mono-code text-2xl font-bold ${healthyCount === nodes.length ? 'text-emerald-400' : 'text-red-400'}`;
  document.getElementById('kpi-health-sub').textContent = `${Math.round((healthyCount / nodes.length) * 100)}% nodes operational`;
  document.getElementById('kpi-latency').textContent = `${avgLat} ms`;
  document.getElementById('kpi-loss').textContent = `${avgLoss}%`;
  document.getElementById('kpi-incidents').textContent = String(openInc);

  if (resolvedDurationsSec.length) {
    const avgSec = Math.round(resolvedDurationsSec.reduce((a, b) => a + b, 0) / resolvedDurationsSec.length);
    document.getElementById('kpi-mttr').textContent = `MTTR: ${avgSec}s`;
  }
}

export function renderCopilotResult(result, sourceLabel, onApplyMethod) {
  const out = document.getElementById('copilot-output');
  if (!out) return;
  const sevClass = result.severity.includes('P1')
    ? 'bg-red-500/15 text-red-300 border-red-500/30'
    : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

  const methods = result.remediationMethods || [];

  out.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
      <span class="font-mono-code text-[10px] font-semibold px-2.5 py-1 rounded-full border ${sevClass}">${result.severity}</span>
      <span class="font-mono-code text-[10px] text-cyan-400">${sourceLabel}</span>
    </div>

    <div>
      <h3 class="text-sm font-bold text-white mb-1">${result.title}</h3>
      <p class="text-xs text-slate-300 leading-relaxed">${result.rootCause}</p>
    </div>

    <div>
      <div class="flex items-center justify-between mb-2">
        <span class="font-mono-code text-[10px] uppercase tracking-wider text-emerald-400">Choose a Fix Method (${methods.length} Options)</span>
        <span class="text-[10px] text-slate-400">Click Apply to execute live</span>
      </div>
      <div class="space-y-2.5">
        ${methods.map((m, idx) => `
          <div class="rounded-xl bg-slate-900/95 border border-slate-800 hover:border-cyan-500/40 p-3 space-y-2 transition-colors">
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="text-xs font-semibold text-white">${m.name}</span>
              <span class="font-mono-code text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">${m.badge} · ${m.eta || '~10s'}</span>
            </div>
            <p class="text-[11px] text-slate-400 leading-relaxed">${m.description}</p>
            <div class="rounded-lg bg-slate-950 border border-slate-800/90 px-2.5 py-2 font-mono-code text-[10px] text-cyan-300 break-all">
              ${m.cmd}
            </div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <button type="button" data-copy-method="${idx}"
                      class="px-2.5 py-1.5 rounded-lg text-[10px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors">
                Copy Command
              </button>
              <button type="button" data-apply-method="${idx}"
                      class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors">
                Apply &amp; Fix Now
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Live Remediation Terminal (appears when user clicks Apply & Fix Now) -->
    <div id="remediation-terminal" class="hidden rounded-xl bg-black/90 border border-emerald-500/40 p-3 space-y-2">
      <div class="flex items-center justify-between text-[10px] font-mono-code text-emerald-400">
        <span>LIVE REMEDIATION TERMINAL</span>
        <span id="rem-status">RUNNING...</span>
      </div>
      <pre id="rem-log" class="font-mono-code text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed"></pre>
    </div>

    <div class="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-[11px] text-emerald-200">
      <strong class="text-emerald-300">Prevention:</strong> ${result.prevention}
    </div>
  `;

  out.querySelectorAll('[data-copy-method]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = methods[Number(btn.dataset.copyMethod)];
      if (m) copyText(m.cmd, `Copied: ${m.name}`);
    });
  });

  out.querySelectorAll('[data-apply-method]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = methods[Number(btn.dataset.applyMethod)];
      if (!m) return;
      const term = document.getElementById('remediation-terminal');
      const logEl = document.getElementById('rem-log');
      const statusEl = document.getElementById('rem-status');
      if (!term || !logEl || !statusEl) return;

      term.classList.remove('hidden');
      logEl.textContent = '';
      statusEl.textContent = 'EXECUTING...';
      statusEl.className = 'text-amber-400';

      const lines = m.execLog && m.execLog.length
        ? m.execLog
        : [`> Executing: ${m.cmd}`, '> Verifying node health & latency...', '> Remediation verified OK.'];

      lines.forEach((line, stepIdx) => {
        setTimeout(() => {
          logEl.textContent += (stepIdx > 0 ? '\n' : '') + line;
          if (stepIdx === lines.length - 1) {
            statusEl.textContent = 'FIXED & VERIFIED';
            statusEl.className = 'text-emerald-400 font-semibold';
            if (onApplyMethod) onApplyMethod(result, m);
          }
        }, stepIdx * 320);
      });
    });
  });
}