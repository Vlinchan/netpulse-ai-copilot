// =========================================================================
// js/config.js — Infrastructure Fleet, Topology Links, Samples & Faults
// =========================================================================

export const GEMINI_MODEL = 'gemini-2.0-flash';
export const STORAGE_KEY_API = 'netpulse_gemini_key';

export const INITIAL_NODES = [
  { id: 'CORE-RTR-01', name: 'Core Gateway Router', ip: '192.168.1.1', role: 'WAN / Routing', status: 'healthy', latency: 4, loss: 0, xPct: 0.5, yPct: 0.18 },
  { id: 'SW-DIST-02', name: '24-Port Managed Switch', ip: '192.168.1.2', role: 'Access Switching', status: 'healthy', latency: 6, loss: 0, xPct: 0.5, yPct: 0.52 },
  { id: 'DNS-PRI-01', name: 'Internal DNS / AD', ip: '192.168.1.10', role: 'Name Resolution', status: 'healthy', latency: 8, loss: 0, xPct: 0.18, yPct: 0.48 },
  { id: 'DHCP-SRV-01', name: 'DHCP & VLAN Pool', ip: '192.168.1.11', role: 'IP Allocation', status: 'healthy', latency: 7, loss: 0, xPct: 0.82, yPct: 0.48 },
  { id: 'WS-ENG-14', name: 'Engineering Workstation', ip: '192.168.10.42', role: 'Enterprise Floor', status: 'healthy', latency: 14, loss: 0.1, xPct: 0.28, yPct: 0.84 },
  { id: 'SIM-RIG-03', name: 'High-Perf Gaming Rig', ip: '192.168.20.15', role: 'LAN Arena / Sim', status: 'healthy', latency: 12, loss: 0, xPct: 0.72, yPct: 0.84 }
];

export const TOPOLOGY_LINKS = [
  ['CORE-RTR-01', 'SW-DIST-02'],
  ['CORE-RTR-01', 'DNS-PRI-01'],
  ['CORE-RTR-01', 'DHCP-SRV-01'],
  ['SW-DIST-02', 'WS-ENG-14'],
  ['SW-DIST-02', 'SIM-RIG-03']
];

export const SAMPLE_LOGS = {
  ping: `Pinging 8.8.8.8 with 32 bytes of data:
Reply from 8.8.8.8: bytes=32 time=248ms TTL=116
Request timed out.
Request timed out.
Reply from 8.8.8.8: bytes=32 time=312ms TTL=116
Packets: Sent = 4, Received = 2, Lost = 2 (50% loss)`,
  dns: `nslookup google.com 192.168.1.10
DNS request timed out.
    timeout was 2 seconds.
Server:  UnKnown
Address:  192.168.1.10
*** Request to UnKnown timed-out`,
  dhcp: `Ethernet adapter Ethernet:
   Autoconfiguration IPv4 Address. . : 169.254.112.48(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.0.0
   Default Gateway . . . . . . . . . : `
};

export const FAULT_SCENARIOS = {
  dns: {
    nodeId: 'DNS-PRI-01',
    status: 'critical',
    severity: 'P1 CRITICAL',
    title: 'Internal DNS Outage (Port 53 Timeout)',
    log: SAMPLE_LOGS.dns
  },
  latency: {
    nodeId: 'CORE-RTR-01',
    status: 'degraded',
    severity: 'P2 HIGH',
    title: 'WAN Gateway Latency Spike & Packet Drops',
    log: SAMPLE_LOGS.ping
  },
  switch: {
    nodeId: 'SW-DIST-02',
    status: 'critical',
    severity: 'P1 CRITICAL',
    title: 'Switch Port Gi0/1 Err-Disabled / Link Down',
    log: 'SW-DIST-02 (192.168.1.2): %PM-4-ERR_DISABLE: link-flap error detected on Gi0/1, putting port in err-disable state.'
  },
  dhcp: {
    nodeId: 'DHCP-SRV-01',
    status: 'degraded',
    severity: 'P1 CRITICAL',
    title: 'DHCP Scope Exhausted — Clients on 169.254.x.x',
    log: SAMPLE_LOGS.dhcp
  }
};
