// =========================================================================
// js/ui.js — DOM Renderers, Clipboard, Toast & Copilot Output View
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
        No active or recent incidents. Use the <strong>Fault Injection Simulator</strong> above to test live triage.
      </div>
    `;
    return;
  }

  list.innerHTML = incidents.map(inc => `
    <div class="rounded-xl bg-slate-900/85 border ${inc.resolved ? 'border-slate-800 opacity-70' : 'border-red-500/30'} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2 mb-1">
          <span class="font-mono-code text-[10px] px-2 py-0.5 rounded-full ${inc.resolved ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}">
            ${inc.resolved ? 'RESOLVED' : inc.severity}
          </span>
          <span class="font-mono-code text-[11px] text-slate-400">${inc.nodeId}</span>
          <span class="text-[11px] text-slate-500">${inc.timeStr}</span>
        </div>
        <div class="text-xs font-semibold text-slate-100">${inc.title}</div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" data-triage-inc="${inc.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25">Diagnose</button>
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

export function renderCopilotResult(result, sourceLabel) {
  const out = document.getElementById('copilot-output');
  if (!out) return;
  const sevClass = result.severity.includes('P1')
    ? 'bg-red-500/15 text-red-300 border-red-500/30'
    : 'bg-amber-500/15 text-amber-300 border-amber-500/30';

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
      <div class="font-mono-code text-[10px] uppercase tracking-wider text-cyan-400 mb-2">Triage Steps</div>
      <ol class="space-y-1.5 text-xs text-slate-300 list-decimal pl-4">
        ${(result.steps || []).map(s => `<li>${s}</li>`).join('')}
      </ol>
    </div>

    <div>
      <div class="font-mono-code text-[10px] uppercase tracking-wider text-emerald-400 mb-2">Copy-Ready CLI Commands</div>
      <div class="space-y-2">
        ${(result.commands || []).map((c, idx) => `
          <div class="rounded-xl bg-slate-900 border border-slate-800 p-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[10px] text-slate-400 mb-0.5">${c.label}</div>
              <code class="font-mono-code text-[11px] text-cyan-300 break-all">${c.cmd}</code>
            </div>
            <button type="button" data-copy-cmd="${idx}" class="shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] font-medium bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-200 transition-colors">
              Copy
            </button>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-[11px] text-emerald-200">
      <strong class="text-emerald-300">Prevention:</strong> ${result.prevention}
    </div>
  `;

  out.querySelectorAll('[data-copy-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = result.commands[Number(btn.dataset.copyCmd)];
      if (item) copyText(item.cmd, `Copied: ${item.label}`);
    });
  });
}
