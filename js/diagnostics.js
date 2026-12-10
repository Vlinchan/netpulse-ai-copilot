// =========================================================================
// js/diagnostics.js — Built-in AIOps Engine + Multi-Method Remediation + Gemini API
// =========================================================================
import { GEMINI_MODEL } from './config.js';

export function runLocalDiagnostic(inputText) {
  const q = (inputText || '').toLowerCase();

  if (q.includes('dns') || q.includes('nslookup') || q.includes('name resolution') || q.includes('dns-pri-01')) {
    return {
      targetNodeId: 'DNS-PRI-01',
      severity: 'P1 CRITICAL',
      title: 'Internal DNS Resolution Failure',
      rootCause: 'Primary DNS server (192.168.1.10) is timing out on UDP/TCP port 53, causing hostnames to fail even though raw IP routing is intact.',
      steps: [
        'Verify raw IP connectivity (ping 8.8.8.8) to separate DNS from a WAN outage.',
        'Pick one of the remediation methods below to restore name resolution immediately.'
      ],
      remediationMethods: [
        {
          id: 'dns-failover',
          name: 'Method 1: Instant Secondary DNS Failover',
          badge: 'Fastest · Low Risk',
          eta: '~5 sec',
          description: 'Switch client/DHCP resolver to secondary DNS (1.1.1.1 / 8.8.8.8) while primary DNS is inspected.',
          cmd: 'Set-DnsClientServerAddress -InterfaceAlias "Ethernet" -ServerAddresses ("1.1.1.1","8.8.8.8")',
          execLog: [
            '> Updating DNS resolver policy to secondary upstream (1.1.1.1, 8.8.8.8)...',
            '> Flushing stale local resolver cache (ipconfig /flushdns)...',
            '> Probing nslookup google.com -> 142.250.193.78 (11ms OK)',
            '> DNS-PRI-01 failover verified — name resolution restored.'
          ]
        },
        {
          id: 'dns-restart',
          name: 'Method 2: Restart DNS Service & Flush Cache',
          badge: 'Balanced · Server Fix',
          eta: '~12 sec',
          description: 'Restart the hung DNS Server daemon on 192.168.1.10 and clear poisoned/stale cache records.',
          cmd: 'Restart-Service DNS; Clear-DnsServerCache -Force; ipconfig /flushdns',
          execLog: [
            '> Connecting to DNS-PRI-01 (192.168.1.10)...',
            '> Restarting DNS Server service and clearing cache...',
            '> Verifying UDP/TCP port 53 listener -> OPEN',
            '> Internal & external DNS queries resolving normally.'
          ]
        },
        {
          id: 'dns-forwarders',
          name: 'Method 3: Reset Upstream Forwarders & Firewall Rule',
          badge: 'Thorough · Deep Fix',
          eta: '~20 sec',
          description: 'Re-apply clean upstream forwarders and confirm outbound port 53 is allowed on the gateway.',
          cmd: 'Set-DnsServerForwarder -IPAddress 1.1.1.1,8.8.8.8; Test-NetConnection 192.168.1.10 -Port 53',
          execLog: [
            '> Auditing DNS forwarder table on 192.168.1.10...',
            '> Applying clean forwarders (1.1.1.1, 8.8.8.8)...',
            '> Running Test-NetConnection Port 53 -> TcpTestSucceeded: True',
            '> Full DNS stack verified healthy.'
          ]
        }
      ],
      prevention: 'Configure secondary redundant DNS in DHCP scope options so a single resolver crash never interrupts browsing.'
    };
  }

  if (q.includes('169.254') || q.includes('apipa') || q.includes('dhcp') || q.includes('no default gateway')) {
    return {
      targetNodeId: 'DHCP-SRV-01',
      severity: 'P1 CRITICAL',
      title: 'DHCP Lease Exhaustion / APIPA Fallback',
      rootCause: 'Endpoints assigned themselves APIPA (169.254.x.x) because DHCP-SRV-01 (192.168.1.11) ran out of pool leases or VLAN DHCP relay failed.',
      steps: [
        'Confirm whether multiple workstations on the same VLAN show 169.254.x.x.',
        'Apply one of the remediation methods below to restore valid IPv4 leases.'
      ],
      remediationMethods: [
        {
          id: 'dhcp-reclaim',
          name: 'Method 1: Reclaim Expired Leases & Renew Clients',
          badge: 'Fastest · Low Risk',
          eta: '~8 sec',
          description: 'Purge stale/inactive DHCP leases on DHCP-SRV-01 and trigger client IPv4 renewal.',
          cmd: 'ipconfig /release && ipconfig /renew && ipconfig /all',
          execLog: [
            '> Auditing DHCP-SRV-01 (192.168.1.11) lease pool...',
            '> Reclaimed 42 expired/inactive IPv4 leases (Pool usage: 58%)',
            '> Broadcasting DHCP renew to impacted VLAN clients...',
            '> Valid IPv4 + Default Gateway (192.168.1.1) assigned.'
          ]
        },
        {
          id: 'dhcp-expand',
          name: 'Method 2: Expand DHCP Scope & Shorten Lease Time',
          badge: 'Recommended · Permanent',
          eta: '~15 sec',
          description: 'Widen the active IPv4 range and drop lease duration to 4 hours for high-churn floors/rigs.',
          cmd: 'Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -LeaseDuration 04:00:00',
          execLog: [
            '> Expanding VLAN 10/20 DHCP range (.20 -> .240)...',
            '> Updating lease duration to 4 hours for fast turnover...',
            '> Restarting DHCP Server service cleanly...',
            '> DHCP-SRV-01 healthy — zero APIPA clients remaining.'
          ]
        },
        {
          id: 'dhcp-static',
          name: 'Method 3: Emergency Static IP Override (Critical PC)',
          badge: 'Targeted · Workaround',
          eta: '~6 sec',
          description: 'Assign a temporary reserved static IP + gateway on a high-priority workstation immediately.',
          cmd: 'netsh interface ip set address "Ethernet" static 192.168.10.245 255.255.255.0 192.168.1.1',
          execLog: [
            '> Applying reserved static IPv4 (192.168.10.245/24)...',
            '> Setting gateway 192.168.1.1 and DNS 192.168.1.10...',
            '> Testing gateway reachability -> Reply 3ms OK',
            '> Priority workstation back online.'
          ]
        }
      ],
      prevention: 'Keep lease duration to 4–8 hours on high-churn VLANs and enable an 80% DHCP scope utilization alert.'
    };
  }

  if (q.includes('switch') || q.includes('port down') || q.includes('sw-dist-02') || q.includes('err-disable') || q.includes('unreachable')) {
    return {
      targetNodeId: 'SW-DIST-02',
      severity: 'P1 CRITICAL',
      title: 'Access Switch Uplink / Port Failure',
      rootCause: 'Layer-2 link drop or err-disabled port on SW-DIST-02 (192.168.1.2), typically triggered by link flapping, a bad Cat6 cable, or BPDU guard.',
      steps: [
        'Inspect physical link LEDs on the affected switch port.',
        'Choose a remediation method below to recover Layer-2 connectivity.'
      ],
      remediationMethods: [
        {
          id: 'sw-bounce',
          name: 'Method 1: Bounce Err-Disabled Interface (Soft Reset)',
          badge: 'Fastest · Remote Fix',
          eta: '~8 sec',
          description: 'Clear the err-disable lock on GigabitEthernet0/1 via shutdown / no shutdown.',
          cmd: 'conf t ; int Gi0/1 ; shutdown ; no shutdown ; end',
          execLog: [
            '> Connecting to SW-DIST-02 (192.168.1.2)...',
            '> Clearing err-disable state on interface GigabitEthernet0/1...',
            '> Bringing interface UP -> Line protocol UP (1000Mbps Full-Duplex)',
            '> MAC table re-learned — downstream workstations online.'
          ]
        },
        {
          id: 'sw-reroute',
          name: 'Method 2: Failover to Spare Port / Redundant Uplink',
          badge: 'Safe · Hardware Bypass',
          eta: '~12 sec',
          description: 'Patch endpoint into pre-configured spare VLAN port Gi0/24 while faulty port/cable is replaced.',
          cmd: 'show interfaces status | include connected ; show vlan brief',
          execLog: [
            '> Verifying spare port Gi0/24 VLAN assignment (VLAN 10/20)...',
            '> Activating backup uplink path to CORE-RTR-01...',
            '> Zero CRC errors detected on failover port -> Link UP',
            '> Traffic rerouted cleanly with 0% packet loss.'
          ]
        },
        {
          id: 'sw-stack',
          name: 'Method 3: Reset Endpoint NIC & Winsock Stack',
          badge: 'Client Side · Thorough',
          eta: '~15 sec',
          description: 'Flush corrupted ARP/TCP/IP state on affected Windows workstations after link recovery.',
          cmd: 'netsh winsock reset && netsh int ip reset && arp -d *',
          execLog: [
            '> Flushing stale ARP entries and resetting Winsock catalog...',
            '> Renegotiating 1Gbps Ethernet link with SW-DIST-02...',
            '> Ping gateway 192.168.1.1 -> 4ms (0% loss)',
            '> Endpoint network stack fully recovered.'
          ]
        }
      ],
      prevention: 'Enable automated errdisable recovery for link-flap events and provision redundant LACP uplinks.'
    };
  }

  return {
    targetNodeId: 'CORE-RTR-01',
    severity: 'P2 HIGH',
    title: 'High Latency & Packet Loss Degradation',
    rootCause: 'Elevated RTT (>150 ms) and intermittent packet drops point to WAN uplink congestion, bufferbloat on CORE-RTR-01, or bulk background updates.',
    steps: [
      'Confirm whether latency starts at the gateway (192.168.1.1) or upstream ISP hop.',
      'Apply one of the remediation methods below to stabilize latency immediately.'
    ],
    remediationMethods: [
      {
        id: 'qos-shape',
        name: 'Method 1: Enable QoS / Throttle Bulk Downloads',
        badge: 'Fastest · Zero Downtime',
        eta: '~6 sec',
        description: 'Prioritize interactive enterprise/gaming traffic and cap background OS/game patch bandwidth.',
        cmd: 'policy-map QOS-PRIORITY ; class REALTIME ; priority percent 40',
        execLog: [
          '> Identifying top bandwidth hogs on CORE-RTR-01...',
          '> Applying QoS priority queue for real-time & VoIP/gaming traffic...',
          '> Capping background update streams to 25% WAN ceiling...',
          '> Gateway RTT dropped from 240ms -> 11ms (0.1% loss).'
        ]
      },
      {
        id: 'wan-failover',
        name: 'Method 2: Switch to Secondary ISP / Backup WAN',
        badge: 'High Availability',
        eta: '~10 sec',
        description: 'Shift outbound routing to backup ISP line if primary ISP hop is experiencing packet drops.',
        cmd: 'ip route 0.0.0.0 0.0.0.0 <BACKUP_ISP_GW> 10 ; pathping -n 8.8.8.8',
        execLog: [
          '> Probing backup WAN gateway health -> 9ms, 0% loss...',
          '> Updating default route weight to Secondary ISP...',
          '> Re-verifying external path to 8.8.8.8 -> 14ms stable',
          '> WAN latency stabilized on backup link.'
        ]
      },
      {
        id: 'nic-flush',
        name: 'Method 3: Clear Stale TCP Sessions & Gateway Cache',
        badge: 'Balanced · Clean State',
        eta: '~12 sec',
        description: 'Terminate runaway TCP connections and refresh NAT/conntrack tables on the router.',
        cmd: 'clear ip nat translation * ; netstat -ano | findstr ESTABLISHED',
        execLog: [
          '> Auditing active NAT & TCP connection table...',
          '> Clearing stale/half-open NAT translations on CORE-RTR-01...',
          '> Measuring rolling 30s RTT -> 12ms OK',
          '> Connection table healthy and responsive.'
        ]
      }
    ],
    prevention: 'Schedule heavy fleet/game updates during off-peak hours and keep SQM/QoS enabled on the edge router.'
  };
}

export async function runGeminiDiagnostic(inputText, apiKey) {
  const prompt = `You are NetPulse AI, an expert enterprise Network & IT Incident Copilot. Analyze this network/IT incident or CLI output and respond ONLY with valid JSON (no markdown fences) matching:
{"targetNodeId":"CORE-RTR-01|SW-DIST-02|DNS-PRI-01|DHCP-SRV-01|WS-ENG-14|SIM-RIG-03","severity":"P1 CRITICAL|P2 HIGH|P3 MEDIUM","title":"short title","rootCause":"concise root cause","steps":["step 1","step 2"],"remediationMethods":[{"id":"m1","name":"Method 1: ...","badge":"Fastest · Low Risk","eta":"~10 sec","description":"what this method does","cmd":"exact CLI command","execLog":["> step 1...","> step 2...","> verified OK"]}],"prevention":"one practical hardening tip"}
Provide 3 distinct remediationMethods so the user can choose the best fix option.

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
  if (!parsed.title || !parsed.rootCause || !Array.isArray(parsed.remediationMethods)) {
    throw new Error('Incomplete AI JSON');
  }
  return parsed;
}