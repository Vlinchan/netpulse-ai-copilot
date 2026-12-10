// =========================================================================
// js/telemetry.js — Real-Time Telemetry Simulation & Chart.js Controller
// =========================================================================

export function createTelemetryEngine(canvasId, nodes) {
  const labels = [];
  const latencySeries = [];
  const lossSeries = [];
  let chart = null;

  const ctx = document.getElementById(canvasId);
  if (ctx && window.Chart) {
    chart = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Avg Latency (ms)',
            data: latencySeries,
            borderColor: '#06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.14)',
            fill: true,
            tension: 0.35,
            pointRadius: 2
          },
          {
            label: 'Packet Loss (%)',
            data: lossSeries,
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            fill: false,
            tension: 0.35,
            pointRadius: 2,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.08)' } },
          y: { beginAtZero: true, ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { color: 'rgba(148,163,184,0.08)' } },
          y1: { position: 'right', beginAtZero: true, max: 100, ticks: { color: '#f59e0b', font: { size: 10 } }, grid: { drawOnChartArea: false } }
        }
      }
    });
  }

  function tick() {
    nodes.forEach(n => {
      if (n.status === 'healthy') {
        n.latency = Math.min(22, Math.max(3, Math.round(n.latency + (Math.random() - 0.5) * 4)));
        n.loss = Number((Math.random() * 0.2).toFixed(1));
      } else if (n.status === 'degraded') {
        n.latency = Math.round(145 + Math.random() * 95);
        n.loss = Number((4 + Math.random() * 8).toFixed(1));
      } else {
        n.latency = Math.round(320 + Math.random() * 140);
        n.loss = Number((35 + Math.random() * 45).toFixed(1));
      }
    });

    const avgLat = Math.round(nodes.reduce((s, n) => s + n.latency, 0) / nodes.length);
    const avgLoss = Number((nodes.reduce((s, n) => s + n.loss, 0) / nodes.length).toFixed(1));
    const timeLabel = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });

    labels.push(timeLabel);
    latencySeries.push(avgLat);
    lossSeries.push(avgLoss);
    if (labels.length > 18) {
      labels.shift();
      latencySeries.shift();
      lossSeries.shift();
    }
    if (chart) chart.update('none');

    return { avgLat, avgLoss, timeLabel };
  }

  return { tick };
}
