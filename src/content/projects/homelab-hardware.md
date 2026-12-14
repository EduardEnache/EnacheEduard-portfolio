---
order: 3
title: "Homelab hardware"
tagline: "Two small machines, one VM, about thirty containers: from the fibre to the nightly backup."
status: live
year: 2026
scene: infra
live: infra
numbers:
  - { value: 2, label: "physical nodes, no cluster" }
  - { value: 30, prefix: "~", label: "containers in one VM" }
  - { value: 54, suffix: " GB", label: "stored for a 500 GB disk" }
  - { value: 9, suffix: " min", label: "first full backup" }
stack:
  - { group: Hardware, items: ["Mini PC, Intel Core i5", "Laptop with USB-C gigabit", "Gigabit switch"] }
  - { group: Virtualisation, items: ["Proxmox VE", "Proxmox Backup Server", ZFS, "LVM-thin"] }
  - { group: Ingress, items: ["Cloudflare Tunnel", playit, Tailscale] }
  - { group: Monitoring, items: [Prometheus, Grafana, "Node exporter", "Telegram alerts"] }
facts:
  - { label: Nodes, value: "a mini PC and a laptop, standalone Proxmox" }
  - { label: Backups, value: "nightly at 02:30, deduplicated" }
  - { label: Retention, value: "7 daily, 4 weekly, 3 monthly" }
  - { label: Exposure, value: "outbound tunnels only" }
story:
  - label: Problem
    title: "One box is a single point of failure"
    text: "Everything I run, the real-estate site, the game server and this site's data, lived on one mini PC. If its disk died or an update went wrong, the services and their history went with it. I wanted a second machine that could bring everything back, and I wanted to know the backup worked before I needed it."
  - label: The chain
    title: "From the fibre to the VM"
    text: "The internet comes in through the ISP and the home router, and a gigabit switch joins the two machines. Nothing on the router is forwarded to the outside: every public path is an outbound tunnel from the VM, so there is no open door to find. Management is only reachable from the home network, and the machines use key-only SSH, two-factor on the web interfaces, a default-deny firewall and automatic security updates."
  - label: The hard part
    title: "A laptop as a backup server"
    text: "The second node is an old business laptop. It has no network port, so it uses a USB-C gigabit adapter, and I had to make it ignore the lid and wake on LAN. Its battery works as a small UPS. I left it as its own Proxmox node instead of joining a cluster, because a cluster would tie its fate to the first machine, and the point of a backup is to survive that machine being gone."
  - label: Result
    title: "Restore tested, not assumed"
    text: "Each night at 02:30 an incremental, deduplicated backup of the VM goes to the laptop: 500 GB of disk is stored as 54 GB, and the first full run took nine minutes. Old copies are pruned to 7 daily, 4 weekly and 3 monthly, a verify job runs weekly, and I restored a backup and booted it. If a node is down, a datastore passes 80 % or a backup is older than 26 hours, I get a Telegram message."
screenshots: []
---
Two small machines at home: a mini PC that runs a Proxmox host and one Ubuntu VM with about thirty containers, and a
laptop that runs Proxmox Backup Server and keeps the nightly backups.

The page above is an interactive map of the setup, from the ISP to the backup datastore. Each device opens into its
layers, and three traffic flows show how visitors, backups and alerts move through it.
