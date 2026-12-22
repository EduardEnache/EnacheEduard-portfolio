/** "Inside the app" outside frame 5: the cover wall drifts, frames rise in as they arrive, the map's area draws itself,
 *  the price bars grow and one sweep turns the design board dark. Without motion the server markup is the final state. */
import { scene, mm, conditions, gsap, ScrollTrigger } from '../motion';
import { dur, ease, stagger } from './tokens';

const PIN = '(min-width: 900px) and (min-height: 600px)'; // width: keep equal to the breakpoint in app.css
// the script loads late: whatever the visitor is already looking at stays put
const below = (t: Element) => t.getBoundingClientRect().top > innerHeight * 0.75;
const once = (trigger: Element) => ({ trigger, start: 'top 80%', once: true });
const rise = (el: Element) => el.querySelectorAll('[data-rise]').forEach((t) => {
  if (below(t)) gsap.from(t, { opacity: 0, y: 32, duration: dur('reveal'), ease: ease('tide'), scrollTrigger: once(t) });
});

scene('app-cover', (el) => {
  mm.add(conditions.motion, () => {
    el.querySelectorAll('.cv-col').forEach((col, i) => {
      gsap.fromTo(col, { yPercent: i % 2 ? -5 : 4 }, { yPercent: i % 2 ? 4 : -6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
});

scene('app-rise', (el) => { mm.add(conditions.motion, () => rise(el)); });

scene('app-map', (el) => {
  mm.add(conditions.motion, () => {
    // both maps (desktop, phone) are in the markup; only the shown one has a size
    el.querySelectorAll<HTMLElement>('.mp').forEach((map) => {
      if (!map.clientWidth || !below(map.closest('figure')!)) return;
      const zone = map.querySelector('.mp-zone')!;
      // the desktop map's parent is display: contents, so trigger on the box around it
      gsap.timeline({ scrollTrigger: { trigger: map.closest('.f-map-crop .pn-page, .f-map-crop')!, start: 'top 70%', end: 'top 12%', scrub: dur('ui') } })
        .fromTo(zone, { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 3 })
        .fromTo(map.querySelectorAll('.mp-node'), { scale: 0 }, { scale: 1, duration: 0.3, stagger: 0.42 }, 0)
        .fromTo(map.querySelector('.mp-fill'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, 2.8)
        .fromTo(map.querySelectorAll('.out'), { opacity: 1 }, { opacity: 0.32, duration: 0.8 }, 3);
    });
  });
});

scene('app-alerts', (el) => {
  mm.add(conditions.motion, () => {
    rise(el);
    const wire = el.querySelector('.f-alerts-wire')!, keys = el.querySelectorAll('.tg-keys span'), msg = el.querySelector('.tg-msg')!;
    if (!below(msg)) return;
    gsap.timeline({ scrollTrigger: once(el.querySelector('.tg-frame')!) })
      .from(wire, { scaleX: 0, duration: dur('reveal'), ease: ease('tide') }, 0.3)
      .from(msg, { opacity: 0, y: 24, scale: 0.96, duration: dur('reveal'), ease: ease('tide') }, '-=0.2')
      .from(keys, { opacity: 0, y: 8, duration: dur('ui'), stagger: stagger() }, '-=0.2');
  });
});

scene('app-prices', (el) => {
  mm.add(conditions.motion, () => {
    rise(el);
    el.querySelectorAll('.pz ul').forEach((list) => {
      if (below(list)) gsap.from(list.querySelectorAll('i'), { scaleX: 0, duration: dur('scene'), ease: ease('tide'), stagger: stagger(), scrollTrigger: once(list) });
    });
  });
});

scene('app-system', (el) => {
  mm.add({ motion: conditions.motion, pin: PIN }, (ctx) => {
    if (!ctx.conditions?.motion || !below(el)) return;
    const pin = ctx.conditions.pin;
    el.classList.add('is-armed');
    const stack = el.querySelector('.f-system-stack')!, dark = el.querySelectorAll('.ds')[1], line = el.querySelector('.f-system-sweep')!;
    // wide screens hold the board for the sweep; small ones sweep as it scrolls past
    const scrollTrigger = pin
      ? { trigger: el, start: 'top top', end: () => '+=' + innerHeight * 0.9, pin: true, scrub: dur('ui'), invalidateOnRefresh: true }
      : { trigger: stack, start: 'top 55%', end: 'bottom 85%', scrub: dur('ui') };
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger })
      .fromTo(dark, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 7 }, 1.5)
      .fromTo(line, { xPercent: 0, opacity: 0 }, { xPercent: 100, opacity: 1, duration: 7, immediateRender: true }, 1.5)
      .to(line, { opacity: 0, duration: 0.5 }, 8.5)
      .set({}, {}, 10);
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return () => el.classList.remove('is-armed');
  });
});
