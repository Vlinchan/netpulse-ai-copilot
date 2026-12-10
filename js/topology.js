// =========================================================================
// js/topology.js — Interactive Live HTML5 Canvas Network Topology Map
// =========================================================================
import { TOPOLOGY_LINKS } from './config.js';

export function createTopologyMap(canvasId, wrapId, nodes, onNodeClick) {
  const canvas = document.getElementById(canvasId);
  const wrap = document.getElementById(wrapId);
  if (!canvas || !wrap) return { destroy() {} };

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let rafId = null;

  const packets = TOPOLOGY_LINKS.map(([fromId, toId], idx) => ({
    fromId,
    toId,
    t: (idx * 0.21) % 1,
    speed: 0.008 + (idx % 3) * 0.0025
  }));

  function resize() {
    const r = wrap.getBoundingClientRect();
    width = Math.max(260, Math.floor(r.width));
    height = Math.max(220, Math.floor(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getPos(node) {
    return { x: node.xPct * width, y: node.yPct * height };
  }

  function statusColor(status) {
    if (status === 'critical') return '#ef4444';
    if (status === 'degraded') return '#f59e0b';
    return '#10b981';
  }

  canvas.addEventListener('click', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    for (const node of nodes) {
      const p = getPos(node);
      if (Math.hypot(mx - p.x, my - p.y) <= 24) {
        if (onNodeClick) onNodeClick(node);
        break;
      }
    }
  });

  window.addEventListener('resize', resize);
  resize();

  function draw(now) {
    rafId = requestAnimationFrame(draw);
    ctx.clearRect(0, 0, width, height);

    const pulse = (Math.sin(now * 0.006) + 1) * 0.5;

    // Draw Links
    for (const [aId, bId] of TOPOLOGY_LINKS) {
      const a = nodes.find(n => n.id === aId);
      const b = nodes.find(n => n.id === bId);
      if (!a || !b) continue;
      const pa = getPos(a);
      const pb = getPos(b);
      const bad = a.status === 'critical' || b.status === 'critical';
      const warn = a.status === 'degraded' || b.status === 'degraded';

      ctx.strokeStyle = bad ? 'rgba(239,68,68,0.65)' : warn ? 'rgba(245,158,11,0.55)' : 'rgba(6,182,212,0.35)';
      ctx.lineWidth = bad ? 2.4 : 1.6;
      ctx.setLineDash(bad ? [6, 5] : []);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw Animated Traffic Packets
    for (const pk of packets) {
      const a = nodes.find(n => n.id === pk.fromId);
      const b = nodes.find(n => n.id === pk.toId);
      if (!a || !b) continue;
      if (a.status === 'critical' || b.status === 'critical') continue;
      pk.t = (pk.t + pk.speed) % 1;
      const pa = getPos(a);
      const pb = getPos(b);
      const x = pa.x + (pb.x - pa.x) * pk.t;
      const y = pa.y + (pb.y - pa.y) * pk.t;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = (a.status === 'degraded' || b.status === 'degraded') ? '#f59e0b' : '#22d3ee';
      ctx.fill();
    }

    // Draw Nodes
    for (const n of nodes) {
      const p = getPos(n);
      const col = statusColor(n.status);

      if (n.status !== 'healthy') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 17 + pulse * 8, 0, Math.PI * 2);
        ctx.strokeStyle = n.status === 'critical' ? 'rgba(239,68,68,0.45)' : 'rgba(245,158,11,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = col;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(n.id, p.x, p.y + 26);
    }
  }

  rafId = requestAnimationFrame(draw);
  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
    }
  };
}
