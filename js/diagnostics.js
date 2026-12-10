// =========================================================================
// js/diagnostics.js — Built-in AIOps Engine + Gemini 2.0 Flash API Client
// =========================================================================
import { GEMINI_MODEL } from './config.js';

export function runLocalDiagnostic(inputText) {
  const q = (inputText || '').toLowerCase();

  if (q.includes('dns') || q.includes('nslookup') || q.includes('name resolution') || q.includes('dns-pri-01')) {
    return {
      severity: 'P1 CRITICAL',
      title: 'Internal DNS Resolution Failure',
      rootCause: 'Primary DNS server (192.168.1.10) is timing out or unreachable on UDP/TCP port 53, causing hostnames to fail even when IP routing is intact.',
      steps: [
        'Verify raw IP reachability (ping 8.8.8.8) to isolate DNS from a full WAN outage.',
        'Check DNS Server service health on 192.168.1.10 and validate forwarders (1.1.1.1 / 8.8.8.8).',
        'Flush stale client resolver caches and test fallback DNS on affected workstations.'
      ],
      commands: [
        { label: 'Flush Windows DNS Cache', cmd: 'ipconfig /flushdns' },
        { label: 'Test Upstream Resolver', cmd: 'nslookup google.com 1.1.1.1' },
        { label: 'Verify Port 53 Reachability', cmd: 'Test-NetConnection -ComputerName 192.168.1.10 -Port 53' }
      ],
      prevention: 'Configure secondary redundant DNS in DHCP scope options so a single resolver crash never interrupts browsing.'
    };
  }

  if (q.includes('169.254') || q.includes('apipa') || q.includes('dhcp') || q.includes('no default gateway')) {
    return {
      severity: 'P1 CRITICAL',
      title: 'DHCP Lease Exhaustion / APIPA Fallback',
      rootCause: 'Endpoints assigned themselves APIPA (169.254.x.x) because DHCP-SRV-01 (192.168.1.11) ran out of pool leases or VLAN DHCP relay failed.',
      steps: [
        'Inspect DHCP scope utilization on 192.168.1.11 and reclaim expired or rogue leases.',
        'Verify switch port VLAN membership and confirm DHCP snooping trusts the uplink.',
        'Force a clean DHCP release/renew on affected endpoints.'
      ],
      commands: [
        { label: 'Release & Renew IPv4 Lease', cmd: 'ipconfig /release && ipconfig /renew' },
        { label: 'Inspect Adapter & Gateway', cmd: 'ipconfig /all' },
        { label: 'Inspect ARP Neighbor Table', cmd: 'arp -a' }
      ],
      prevention: 'Keep lease duration to 4–8 hours on high-churn VLANs (guest/gaming floors) and enable 80% scope alerts.'
    };
  }

  if (q.includes('switch') || q.includes('port down') || q.includes('sw-dist-02') || q.includes('err-disable') || q.includes('unreachable')) {
    return {
      severity: 'P1 CRITICAL',
      title: 'Access Switch Uplink / Port Failure',
      rootCause: 'Layer-2 link drop or err-disabled port on SW-DIST-02 (192.168.1.2), typically triggered by a damaged Cat6 cable, link flapping, or BPDU guard.',
      steps: [
        'Check physical port LEDs and swap the Cat6 patch cable on the affected interface.',
        'Inspect switch interface counters for CRC errors, duplex mismatches, or err-disable state.',
        'Bounce the interface (`shutdown` / `no shutdown`) and confirm MAC table learning.'
      ],
      commands: [
        { label: 'Check Err-Disabled Ports (Cisco)', cmd: 'show interfaces status err-disabled' },
        { label: 'Inspect Interface Counters', cmd: 'show interfaces GigabitEthernet0/1' },
        { label: 'Reset Windows Network Stack', cmd: 'netsh winsock reset && netsh int ip reset' }
      ],
      prevention: 'Enable automated errdisable recovery for link-flap events and provision redundant LACP uplinks.'
    };
  }

  return {
    severity: 'P2 HIGH',
    title: 'High Latency & Packet Loss Degradation',
    rootCause: 'Elevated RTT (>150 ms) and intermittent packet drops point to WAN congestion, bufferbloat saturation on CORE-RTR-01, or upstream ISP jitter.',
    steps: [
      'Run hop-by-hop path tracing to isolate whether loss begins at 192.168.1.1 or the ISP hop.',
      'Check for bulk bandwidth saturation (OS updates, game patches, cloud backups).',
      'Apply QoS traffic shaping for latency-sensitive enterprise and gaming sessions.'
    ],
    commands: [
      { label: 'Trace Hop-by-Hop Latency', cmd: 'pathping -n 8.8.8.8' },
      { label: 'Continuous Gateway Ping', cmd: 'ping -t 192.168.1.1' },
      { label: 'Inspect Active TCP Sessions', cmd: 'netstat -ano | findstr ESTABLISHED' }
    ],
    prevention: 'Schedule heavy fleet/game updates off-peak and enable SQM/QoS on the gateway router.'
  };
}

export async function runGeminiDiagnostic(inputText, apiKey) {
  const prompt = `You are NetPulse AI, an expert enterprise Network & IT Incident Copilot. Analyze this network/IT incident or CLI output and respond ONLY with valid JSON (no markdown fences) matching:
{"severity":"P1 CRITICAL|P2 HIGH|P3 MEDIUM","title":"short title","rootCause":"concise technical root cause","steps":["step 1","step 2","step 3"],"commands":[{"label":"short label","cmd":"exact CLI command"}],"prevention":"one practical hardening tip"}

Incident / Logs:
${inputText}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.25 }
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed.title || !parsed.rootCause) throw new Error('Incomplete AI JSON');
  return parsed;
}
