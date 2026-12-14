/** Single source for the "homelab hardware" scene: devices, their layers, the cables and the three traffic flows.
 *  Floor units: the floor is 1000 x 600, x to the right, y towards the viewer. Generic labels only: no addresses, ports, accounts or exact versions. */
export type DeviceId = 'isp' | 'router' | 'switch' | 'aneic' | 'aneic-2';
export type LayerId = 'hw' | 'pve' | 'vm' | 'svc' | 'pbs' | 'data';
export interface Layer { id: LayerId; name: string; lines: string[]; groups?: { name: string; items: string[] }[] }
export interface Device { id: DeviceId; label: string; kind: 'wan' | 'router' | 'switch' | 'node'; size: [number, number, number]; pos: [number, number]; layers: Layer[] }
export interface Link { id: string; from: DeviceId; to: DeviceId; kind: 'wan' | 'lan' | 'usbc'; points: [number, number][] }
export interface Flow { id: 'ingress' | 'backup' | 'metrics'; label: string; path: string[]; note: string }
export interface Exit { label: string; from: DeviceId; at: [number, number] }

const net = (id: DeviceId, label: string, kind: Device['kind'], size: [number, number, number], pos: [number, number], line: string): Device => ({
  id, label, kind, size, pos, layers: [{ id: 'hw', name: 'Hardware', lines: [line] }],
});

export const devices: Device[] = [
  net('isp', 'ISP', 'wan', [120, 80, 38], [110, 330], 'Where the internet comes in.'),
  net('router', 'Router', 'router', [120, 80, 30], [290, 330], 'Home router: nothing is port-forwarded, every public path is an outbound tunnel.'),
  net('switch', 'Gigabit switch', 'switch', [150, 64, 28], [480, 330], 'Joins both nodes on the wired LAN.'),
  {
    id: 'aneic', label: 'aneic', kind: 'node', size: [160, 150, 66], pos: [760, 170],
    layers: [
      { id: 'hw', name: 'Hardware', lines: ['Aiwotai BI13 mini PC', 'Intel Core i5-13500HX, 20 threads', '31 GB RAM, 1 TB NVMe', 'A Grafana kiosk on its own screen'] },
      { id: 'pve', name: 'Proxmox VE 9', lines: ['Proxmox VE 9 on LVM-thin storage', 'Runs one virtual machine and nothing else'] },
      { id: 'vm', name: 'The core VM', lines: ['Ubuntu 24.04 LTS', '16 vCPU, 28 GB RAM, 500 GB thin disk (about 125 GB used)', 'Every service is a Docker Compose stack in here'] },
      {
        id: 'svc', name: 'Services', lines: ['About thirty containers in seven stacks, plus a systemd job and always-on AI coding agent sessions.'],
        groups: [
          { name: 'AnunțulCasei', items: ['api', 'web', 'worker', 'postgres', 'redis', 'meilisearch', 'imgproxy', 'flaresolverr', 'cloudflared'] },
          { name: 'Observability', items: ['prometheus', 'grafana', 'loki', 'alloy', 'blackbox', 'cadvisor', 'node-exporter', 'exporters'] },
          { name: 'Minecraft', items: ['server', 'backup', 'bridge', 'playit'] },
          { name: 'This site', items: ['web', 'api', 'cloudflared'] },
          { name: 'Tools', items: ['oneway', 'diun', 'tailscale', 'jobhunt (systemd)'] },
        ],
      },
    ],
  },
  {
    id: 'aneic-2', label: 'aneic-2', kind: 'node', size: [170, 120, 16], pos: [760, 450],
    layers: [
      { id: 'hw', name: 'Hardware', lines: ['HP EliteBook 850 G8 laptop', 'Intel Core i5-1145G7, 16 GB RAM, 256 GB NVMe on ZFS', 'USB-C gigabit adapter: the laptop has no network port', 'Wake-on-LAN on; lid ignored; the battery is a mini UPS'] },
      { id: 'pve', name: 'Proxmox VE 9', lines: ['A standalone Proxmox VE 9 node', 'Not clustered, on purpose: it must survive the first node being gone'] },
      { id: 'pbs', name: 'Proxmox Backup Server', lines: ['Retention: 7 daily, 4 weekly, 3 monthly', 'Weekly verify job', 'A restore has been tested and booted'] },
      { id: 'data', name: 'Backups', lines: ['Nightly at 02:30, incremental and deduplicated', '500 GB of disk stored as 54 GB', 'First full run took 9 minutes'] },
    ],
  },
];

/** Orthogonal cable routes on the floor. */
export const links: Link[] = [
  { id: 'wan', from: 'isp', to: 'router', kind: 'wan', points: [[170, 330], [230, 330]] },
  { id: 'lan-core', from: 'router', to: 'switch', kind: 'lan', points: [[350, 330], [405, 330]] },
  { id: 'lan-aneic', from: 'switch', to: 'aneic', kind: 'lan', points: [[555, 330], [615, 330], [615, 170], [680, 170]] },
  { id: 'usbc-aneic-2', from: 'switch', to: 'aneic-2', kind: 'usbc', points: [[555, 330], [615, 330], [615, 450], [675, 450]] },
];

export const flows: Flow[] = [
  { id: 'ingress', label: 'Internet in', path: ['wan', 'lan-core', 'lan-aneic'], note: 'Visitors reach the sites through outbound tunnels, so nothing on the router is open to the internet.' },
  { id: 'backup', label: 'Backup 02:30', path: ['lan-aneic', 'usbc-aneic-2'], note: 'Every night the VM is copied to the laptop: 500 GB becomes 54 GB.' },
  { id: 'metrics', label: 'Metrics and alerts', path: ['usbc-aneic-2', 'lan-aneic'], note: 'Both hosts report to Prometheus and Grafana in the VM. Alerts go to Telegram when a node is down, a datastore passes 80 % or a backup is older than 26 hours.' },
];

/** Off-floor labels on the "internet" rail beyond the back edge (y < 0): outbound arrows only. Telegram leaves from the VM. */
export const RAIL_Y = -70;
export const exits: Exit[] = [
  { label: 'Cloudflare Tunnel', from: 'router', at: [200, RAIL_Y] },
  { label: 'playit', from: 'router', at: [350, RAIL_Y] },
  { label: 'Tailscale', from: 'router', at: [500, RAIL_Y] },
  { label: 'Telegram', from: 'aneic', at: [720, RAIL_Y] },
];
