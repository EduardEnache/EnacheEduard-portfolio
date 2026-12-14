/** Homelab hardware scene: intro, camera, drill-down plates, flows, keyboard, hash deep links, parallax and drag. Hooks: see the top of InfraScene.astro. */
import { scene, mm, conditions, gsap, ScrollTrigger } from '../motion';
import { dur, ease, stagger } from './tokens';
import { maskUrls } from './dither';
import { liveSnapshot } from '../live';
import { devices, links, flows, exits } from '../../data/infra';

const byId = Object.fromEntries(devices.map((d) => [d.id, d]));
const SPEED = 220; // floor units per second
const START: Record<string, string> = { ingress: 'isp', backup: 'aneic', metrics: 'aneic-2' };
const CAP: Record<string, string> = { ingress: 'Internet in · outbound tunnels only', backup: '02:30 · 500 GB → 54 GB', metrics: 'Alerts go to Telegram' };
const clamp = gsap.utils.clamp;

scene('infra', (el) => {
  mm.add({ motion: conditions.motion, reduce: conditions.reduce, phone: conditions.phone }, (ctx) => {
    const calm = !!ctx.conditions?.reduce, phone = !!ctx.conditions?.phone;
    const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = el) => r.querySelector<T>(s)!;
    const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = el) => [...r.querySelectorAll<T>(s)];
    const stage = $('[data-infra-stage]'), world = $('[data-infra-world]'), panel = $('[data-infra-panel]'), live = $('[data-infra-live]');
    const cap = $('[data-cap]'), ovBtn = $('[data-overview]'), pk = $('[data-packets]'), chain = $('.chain');
    const chips = $$('[data-device-btn]'), devEls = $$('.device'), floor = $('.floor'), horizon = $('.horizon');
    const cables = $$<SVGPathElement & HTMLElement>('.cable'), exitLines = $$<SVGPathElement & HTMLElement>('.exit-line'), exitLabels = $$('.exit-label');
    const lyr = (id: string) => byId[id].layers;
    const lift = (id: string) => lyr(id).length > 1;
    const cs = getComputedStyle(world);
    const num = (n: string) => parseFloat(cs.getPropertyValue(n));
    const yaw0 = num('--yaw'), pitch0 = num('--pitch'), z0 = num('--z');
    const Wd = () => stage.clientWidth;
    const cam = { z: z0, cx: (num('--ocx') / 100) * Wd(), cy: (num('--ocy') / 100) * Wd() };
    const rot = { px: 0, py: 0, dr: 0 };
    const write = () => {
      const s = world.style;
      s.setProperty('--z', String(cam.z)); s.setProperty('--cx', cam.cx + 'px'); s.setProperty('--cy', cam.cy + 'px');
      s.setProperty('--yaw', yaw0 + rot.dr + rot.px * 5 + 'deg'); s.setProperty('--pitch', pitch0 - rot.py * 2 + 'deg');
    };
    write();
    el.classList.add('is-armed');

    let focus: string | null = null, sel = 'aneic', flow = 'ingress', ready = false, visible = true, dead = false;
    const lay: Record<string, string> = Object.fromEntries(devices.map((d) => [d.id, d.id === 'aneic' ? 'svc' : d.layers[0].id]));
    let camTw: gsap.core.Tween | undefined, panelTl: gsap.core.Timeline | undefined, flowTl: gsap.core.Timeline | undefined, introTl: gsap.core.Timeline | undefined;
    const plateTw: Record<string, gsap.core.Tween> = {};
    const tide = ease('tide');

    /* camera */
    const fly = (t: { z: number; cx: number; cy: number }, inst: boolean) => {
      camTw?.kill();
      if (inst || calm) { Object.assign(cam, t); write(); } else camTw = gsap.to(cam, { ...t, duration: dur('scene'), ease: tide, onUpdate: write });
    };
    const overview = () => ({ z: z0, cx: (num('--ocx') / 100) * Wd(), cy: (num('--ocy') / 100) * Wd() });
    /** Camera that frames the device with its raised plates and label: measured with the plates in their final pose, then zoom and centre are fitted with air around. */
    const solve = (id: string) => {
      const dv = $(`[data-device=${id}]`), parts = $$('.face, .plate, .pl-name, .tag, .monitor, .lid, .ant', dv), tag = $('.tag', dv);
      const r0 = stage.getBoundingClientRect(), keep = { ...cam }, kz = tag.style.getPropertyValue('--tz');
      const cap = z0 * (lift(id) ? (phone ? 1.8 : 1.6) : phone ? 1.5 : 1.7);
      dv.classList.add('is-probe');
      if (lift(id)) tag.style.setProperty('--tz', String(Math.max(tagBase[id], lyr(id).length * 34 + 86)));
      const t = { z: z0 * 1.2, cx: cam.cx, cy: cam.cy };
      for (let i = 0; i < 4; i++) {
        Object.assign(cam, t); write();
        let l = 1e9, u = 1e9, r = -1e9, d = -1e9;
        parts.forEach((e) => { const q = e.getBoundingClientRect(); if (q.width) { l = Math.min(l, q.left); u = Math.min(u, q.top); r = Math.max(r, q.right); d = Math.max(d, q.bottom); } });
        t.z = clamp(z0, cap, t.z * Math.min((r0.width * 0.74) / (r - l), (r0.height * 0.78) / (d - u)));
        t.cx += r0.left + r0.width / 2 - (l + r) / 2; t.cy += r0.top + r0.height / 2 - (u + d) / 2;
      }
      dv.classList.remove('is-probe'); tag.style.setProperty('--tz', kz);
      Object.assign(cam, keep); write();
      return t;
    };

    /* plates: lift the focused device's layers, chosen one further, those above it half visible */
    const plates = (id: string, on: boolean, inst: boolean) => {
      if (!lift(id)) return;
      const ps = $$(`[data-device=${id}] .plate, [data-device=${id}] .pl-tag`), ci = lyr(id).findIndex((l) => l.id === lay[id]);
      const ix = (t: HTMLElement) => Number(t.dataset.index);
      // the chosen layer and everything above it rise 40 more, opening a gap under the chosen one; row labels show on the chosen plate only
      const v = {
        '--lift': on ? 1 : 0, '--ch': (_: number, t: HTMLElement) => (on && ix(t) >= ci ? 1 : 0),
        opacity: (_: number, t: HTMLElement) => (!on ? 0 : t.classList.contains('pl-row-tag') ? +(ix(t) === ci) : ix(t) > ci ? 0.5 : 1),
      };
      ps.forEach((t) => t.classList.contains('pl-name') && t.classList.toggle('is-sel', on && ix(t) === ci));
      plateTw[id]?.kill(); tags(id, on, inst);
      if (inst || calm) gsap.set(ps, v);
      else plateTw[id] = gsap.to(ps, { ...v, duration: dur('reveal'), ease: tide, stagger: { each: stagger(), from: on ? 0 : 'end' } });
    };

    /* the focused device's label rides above its raised plates */
    const tagBase: Record<string, number> = {};
    devEls.forEach((d) => { const t = $('.tag', d); tagBase[d.dataset.device!] = parseFloat(getComputedStyle(t).getPropertyValue('--tz')); gsap.set(t, { '--tz': tagBase[d.dataset.device!] }); });
    const tags = (id: string, on: boolean, inst: boolean) => {
      const t = $(`[data-device=${id}] .tag`), v = { '--tz': on && lift(id) ? Math.max(tagBase[id], lyr(id).length * 34 + 86) : tagBase[id] };
      if (inst || calm) gsap.set(t, v); else gsap.to(t, { ...v, duration: dur('reveal'), ease: tide });
    };

    /* panel: crossfade out 0.3 / in 0.6 */
    const showPanel = (inst: boolean) => {
      const art = $(`[data-device-panel=${sel}]`), was = $<HTMLElement>('.dev.on', panel);
      const swap = () => {
        $$('.dev', panel).forEach((a) => { a.classList.toggle('on', a === art); a.hidden = a !== art; }); // hidden: the other devices' steppers leave the accessibility tree
        $$('.lyr', art).forEach((l) => l.classList.toggle('on', l.dataset.layerPanel === lay[sel]));
        $$('[data-layer-btn]', art).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layerBtn === lay[sel])));
        chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.deviceBtn === sel)));
      };
      panelTl?.kill(); gsap.set($$('.dev', panel), { clearProps: 'opacity,transform' });
      if (inst || calm || !was) return swap();
      panelTl = gsap.timeline().to(was, { opacity: 0, duration: dur('ui') / 2, ease: tide }).add(swap).fromTo(art, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: dur('ui'), ease: tide, clearProps: 'opacity,transform' });
    };

    let booting = true;
    const setHash = (h: string) => {
      if (booting) return;
      const u = location.pathname + location.search + (h ? '#' + h : '');
      if (u !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', u);
    };
    const flowHash = () => (flow === 'ingress' ? '' : 'flow-' + flow);
    const say = (t: string) => { if (!booting) live.textContent = t; };
    const describe = () => (focus ? (lift(focus) ? `${byId[focus].label}, ${lyr(focus).find((l) => l.id === lay[focus!])!.name} layer` : byId[focus].label) : `Overview, flow: ${flows.find((f) => f.id === flow)!.label}`);

    function select(id: string | null, layer?: string, inst = false) {
      const prev = focus;
      if (prev && prev !== id) plates(prev, false, inst);
      focus = id;
      if (id) {
        sel = id;
        if (layer) lay[id] = layer;
        stage.dataset.focus = id;
        fly(solve(id), inst);
        plates(id, true, inst);
        say(describe());
        setHash(id + (lift(id) ? '/' + lay[id] : ''));
      } else {
        delete stage.dataset.focus;
        fly(overview(), inst);
        say('Overview');
        setHash(flowHash());
      }
      devEls.forEach((d) => d.classList.toggle('is-focus', d.dataset.device === id));
      ovBtn.hidden = !id;
      cap.classList.toggle('is-off', !!id);
      chips.forEach((c) => (c.tabIndex = c.dataset.deviceBtn === sel ? 0 : -1));
      showPanel(inst);
    }

    /* flows */
    const route = (id: string) => {
      let at = START[id];
      const pts: [number, number][] = [];
      for (const lid of flows.find((f) => f.id === id)!.path) {
        const l = links.find((k) => k.id === lid)!, fwd = l.from === at;
        at = fwd ? l.to : l.from;
        const p = fwd ? l.points : [...l.points].reverse();
        pts.push(...(pts.length ? p.slice(1) : p));
      }
      if (id === 'metrics') { // VM to Telegram: follow the dashed arc
        const a = exitLines[exits.findIndex((e) => e.label === 'Telegram')], n = a.getTotalLength();
        for (let i = 1; i <= 10; i++) { const q = a.getPointAtLength((n * i) / 10); pts.push([q.x, q.y]); }
      }
      return pts;
    };
    const active = (e: (typeof exits)[number]) => (flow === 'ingress' && e.from === 'router') || (flow === 'metrics' && e.label === 'Telegram');
    const backupText = () => {
      const b = (liveSnapshot()?.backup ?? {}) as Record<string, unknown>, p: string[] = [];
      if (typeof b.backup_age_h === 'number') p.push(`Last backup ${Math.round(b.backup_age_h)} h ago`);
      if (typeof b.datastore_pct === 'number') p.push(`datastore ${Math.round(b.datastore_pct)} % full`);
      return p.join(' · ');
    };
    const paintCap = () => {
      const bk = backupText();
      cap.textContent = CAP[flow] + (flow === 'backup' && bk ? ' · ' + bk : '');
      const dd = $('[data-flow-note=backup] dd');
      dd.dataset.base ??= dd.textContent ?? '';
      dd.textContent = dd.dataset.base + (bk ? ` ${bk}.` : '');
    };
    const sync = () => flowTl && (ready && visible && !document.hidden ? flowTl.resume() : flowTl.pause());
    function setFlow(id: string, hash = true) {
      flow = id;
      stage.dataset.flow = id;
      $$('[data-flow]', panel).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.flow === id)));
      const path = new Set(flows.find((f) => f.id === id)!.path);
      cables.forEach((c) => c.classList.toggle('is-active', path.has(c.dataset.link!)));
      exitLines.forEach((c, i) => c.classList.toggle('is-active', active(exits[i])));
      exitLabels.forEach((c, i) => c.classList.toggle('is-active', active(exits[i])));
      paintCap();
      if (hash) say(`Flow: ${flows.find((f) => f.id === id)!.label}`);
      if (hash && !focus) setHash(flowHash());
      flowTl?.kill(); pk.replaceChildren();
      if (calm || !ready) return;
      const pts = route(id), u = Wd() / 1000, n = phone ? 3 : 5;
      const seg = pts.slice(1).map((p, i) => ({ x: p[0] * u, y: p[1] * u, t: Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) / SPEED }));
      const total = seg.reduce((a, s) => a + s.t, 0);
      flowTl = gsap.timeline({ paused: true });
      for (let i = 0; i < n; i++) {
        const d = document.createElement('i'); d.className = 'pk'; pk.append(d);
        const t = gsap.timeline({ repeat: -1 }).set(d, { x: pts[0][0] * u, y: pts[0][1] * u, z: 5 * u, opacity: 0 });
        seg.forEach((s) => t.to(d, { x: s.x, y: s.y, duration: s.t, ease: 'none' }, '>'));
        t.to(d, { opacity: 1, duration: 0.15 }, 0).to(d, { opacity: 0, duration: 0.15 }, total - 0.15);
        flowTl.add(t, 0); t.time((i * total) / n);
      }
      exitLines.forEach((c, i) => active(exits[i]) && flowTl!.to(c, { strokeDashoffset: -0.06, duration: 1.2, ease: 'none', repeat: -1 }, 0));
      sync();
    }

    /* intro, once at 30 % visible */
    const initial = location.hash.slice(1), [hd, hl] = initial.split('/');
    const deep = byId[hd] && (!hl || lyr(hd).some((l) => l.id === hl)) ? hd : flows.some((f) => 'flow-' + f.id === initial) ? initial : '';
    const hidden = !calm && !deep;
    const masks = hidden ? maskUrls(6) : [], setMask = (v: string) => { for (const p of ['mask-image', '-webkit-mask-image']) floor.style.setProperty(p, v); floor.style.setProperty('mask-size', '48px'); };
    if (hidden) {
      const px = Wd() / 1000;
      gsap.set(devEls, { z: (i: number) => -byId[devEls[i].dataset.device!].size[2] * px });
      gsap.set($$('.tag'), { opacity: 0 });
      gsap.set([...exitLabels, ...exitLines, $('.net-rail')], { opacity: 0 });
      gsap.set(cables, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(horizon, { scaleX: 0, transformOrigin: '0 50%' });
      setMask(masks[0]);
    }
    gsap.set($$('.plate, .pl-tag'), { '--lift': 0, '--ch': 0, opacity: 0 });
    const intro = () => {
      const m = { i: 0 };
      introTl = gsap.timeline({ onComplete: () => { gsap.set(devEls, { clearProps: 'transform' }); cables.forEach((c) => c.style.removeProperty('stroke-dasharray')); gsap.set([$('.net-rail'), ...exitLabels, ...exitLines, ...$$('.tag')], { clearProps: 'opacity' }); floor.removeAttribute('style'); ready = true; setFlow(flow, false); } })
        .to(m, { i: 16, duration: 0.9, ease: 'none', snap: { i: 1 }, onUpdate: () => setMask(masks[m.i]) }, 0)
        .to(horizon, { scaleX: 1, duration: 0.9, ease: tide }, 0.5)
        .to(devEls, { z: 0, duration: 0.9, ease: tide, stagger: stagger() }, 0.8)
        .to($$('.tag'), { opacity: 1, duration: 0.6, ease: tide, stagger: stagger() }, 1.2)
        .to(cables, { strokeDashoffset: 0, duration: 0.9, ease: tide, stagger: 0.25 }, 1.3)
        .to([$('.net-rail'), ...exitLines, ...exitLabels], { opacity: 1, duration: 0.6, ease: tide, stagger: stagger() }, 2);
    };
    const triggers: ScrollTrigger[] = [];
    if (hidden) triggers.push(ScrollTrigger.create({ trigger: stage, start: 'top 70%', once: true, onEnter: intro }));
    else ready = true;
    triggers.push(ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onToggle: (s) => { visible = s.isActive; sync(); } }));
    const onVis = () => sync();
    document.addEventListener('visibilitychange', onVis);

    /* wiring */
    const off: (() => void)[] = [];
    const on = <E extends Event>(t: EventTarget, type: string, f: (e: E) => void) => { t.addEventListener(type, f as EventListener); off.push(() => t.removeEventListener(type, f as EventListener)); };
    on(panel, 'click', (e: Event) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b || !panel.contains(b)) return;
      if (b.dataset.deviceBtn) select(b.dataset.deviceBtn);
      else if (b.dataset.layerBtn) select(b.closest<HTMLElement>('[data-device-panel]')!.dataset.devicePanel!, b.dataset.layerBtn);
      else if (b.dataset.flow) setFlow(b.dataset.flow);
      else if (b === ovBtn) { select(null); $(`[data-device-btn=${sel}]`).focus(); }
    });
    on<KeyboardEvent>(chain, 'keydown', (e) => {
      const i = chips.indexOf(document.activeElement as HTMLElement), k = e.key;
      const n = k === 'ArrowRight' || k === 'ArrowDown' ? i + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? i - 1 : k === 'Home' ? 0 : k === 'End' ? chips.length - 1 : -2;
      if (n === -2 || i < 0) return;
      e.preventDefault();
      const c = chips[(n + chips.length) % chips.length];
      chips.forEach((x) => (x.tabIndex = x === c ? 0 : -1));
      c.focus();
    });
    on<KeyboardEvent>(el, 'keydown', (e) => { if (e.key === 'Escape' && focus) { select(null); $(`[data-device-btn=${sel}]`).focus(); } });
    let moved = false;
    on<MouseEvent>(stage, 'click', (e) => {
      if (moved) return;
      const d = (e.target as HTMLElement).closest<HTMLElement>('.device');
      select(d ? d.dataset.device! : null);
    });
    on(document, 'live:data', paintCap);

    if (!calm) { // drag turns the stage (yaw +-30), the mouse adds a small parallax on desktop
      const qd = gsap.quickTo(rot, 'dr', { duration: dur('ui'), ease: 'power3', onUpdate: write });
      let x0 = 0, d0 = 0, down = false;
      on<PointerEvent>(stage, 'pointerdown', (e) => { down = true; moved = false; x0 = e.clientX; d0 = rot.dr; });
      on<PointerEvent>(window, 'pointermove', (e) => { if (down && (moved || Math.abs(e.clientX - x0) > 6)) { moved = true; qd(clamp(-30, 30, d0 + (e.clientX - x0) * 0.12)); } });
      const up = () => { down = false; };
      on(window, 'pointerup', up); on(window, 'pointercancel', up);
      if (!phone && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const qx = gsap.quickTo(rot, 'px', { duration: dur('ui'), onUpdate: write }), qy = gsap.quickTo(rot, 'py', { duration: dur('ui'), onUpdate: write });
        on<PointerEvent>(stage, 'pointermove', (e) => { const r = stage.getBoundingClientRect(); qx(((e.clientX - r.left) / r.width - 0.5) * 2); qy(((e.clientY - r.top) / r.height - 0.5) * 2); });
        on(stage, 'pointerleave', () => { qx(0); qy(0); });
      }
    }

    let first = true, raf = 0;
    const ro = new ResizeObserver(() => {
      if (first) { first = false; return; }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { if (dead) return; fly(focus ? solve(focus) : overview(), true); if (ready) setFlow(flow, false); });
    });
    ro.observe(stage);

    setFlow('ingress', false);
    select(null, undefined, true); // roving tabindex; the first view is the overview with aneic / services in the panel
    if (deep) {
      if (byId[deep]) select(deep, hl, true); else setFlow(deep.slice(5), false);
      requestAnimationFrame(() => el.scrollIntoView());
    }
    booting = false;
    if (deep) say(describe()); // a cold deep link announces the state it applied

    return () => {
      dead = true;
      off.forEach((f) => f());
      triggers.forEach((t) => t.kill());
      document.removeEventListener('visibilitychange', onVis);
      ro.disconnect(); cancelAnimationFrame(raf);
      [camTw, panelTl, flowTl, introTl, ...Object.values(plateTw)].forEach((t) => t?.kill());
      gsap.killTweensOf([cam, rot, ...devEls, ...$$('.tag'), ...cables, ...exitLines, ...exitLabels, ...$$('.plate, .pl-tag'), horizon]);
      pk.replaceChildren();
      el.classList.remove('is-armed');
      [world, floor, horizon].forEach((e) => e.removeAttribute('style'));
      gsap.set([...devEls, ...cables, ...exitLines, ...exitLabels, ...$$('.tag'), ...$$('.plate, .pl-tag'), ...$$('.dev', panel), $('.net-rail')], { clearProps: 'transform,opacity,strokeDasharray,strokeDashoffset,--lift,--ch' });
      delete stage.dataset.focus; delete stage.dataset.flow;
    };
  });
});
