/** "Inside the app": wide screens pin and scrub (eight ads merge into the listing, the source list settles, the price line draws); narrow ones run the same merge in a sticky box, without a pin, and reveal the details in place. Without motion the server markup is already the final state. */
import { scene, mm, conditions, gsap, ScrollTrigger } from '../motion';
import { dur, ease, stagger } from './tokens';

const PIN = '(min-width: 900px) and (min-height: 600px)'; // width: keep equal to the breakpoint in listing.css
const MERGE = '(scripting: enabled) and (prefers-reduced-motion: no-preference) and (max-width: 899px)'; // keep equal to listing.css

scene('app-frame', (el) => {
  mm.add({ motion: conditions.motion, pin: PIN, merge: MERGE }, (ctx) => {
    if (!ctx.conditions?.motion) return;
    const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const $$ = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const rows = $$('.af-list li:not(.af-split)'), cheap = rows.filter((r) => !r.classList.contains('dear')), dear = rows.filter((r) => r.classList.contains('dear'));
    const line = $('.af-split i'), note = $('.af-split span'), draw = $('.plot .draw'), dots = $$('.pt'), hist = $$('.hist li');
    const hidden = { clipPath: 'inset(-10% 100% -10% 0)' }, shown = { clipPath: 'inset(-10% -2% -10% 0)' };
    const below = (t: Element) => t.getBoundingClientRect().top > innerHeight * 0.6;

    if (!ctx.conditions.pin) {
      const once = (trigger: Element) => ({ scrollTrigger: { trigger, start: 'top 75%', once: true } });
      const tide = ease('tide');
      const fig = $('.af-fig'), list = $('.af-list'), chart = $('.af-chart');
      // the script loads late: whatever the visitor is already looking at stays put
      if (!ctx.conditions.merge && below(fig)) gsap.from(fig, { opacity: 0, y: 24, duration: dur('reveal'), ease: tide, ...once(fig) });
      if (below(list)) gsap.timeline(once(list))
        .from(rows, { opacity: 0, x: -16, duration: dur('ui'), ease: tide, stagger: stagger() })
        .from(line, { scaleX: 0, duration: dur('reveal'), ease: tide }, '-=0.3')
        .from(note, { opacity: 0, duration: dur('ui') }, '<0.2');
      if (below(chart)) gsap.timeline(once(chart))
        .fromTo(draw, hidden, { ...shown, duration: dur('scene'), ease: 'power1.inOut' })
        .from(dots, { scale: 0, duration: dur('ui'), ease: tide, stagger: 0.6 }, 0);
      if (!ctx.conditions.merge) return;

      // no `below` guard: the script adds no height (CSS reserved the track), so a reload mid-section just lands on the right frame
      el.classList.add('is-merge');
      const track = $('.af-track'), hold = $('.af-hold'), ads = $$('.ad');
      const x = (_: number, a: HTMLElement) => a.parentElement!.clientWidth / 2 - (a.offsetLeft + a.offsetWidth / 2);
      const y = (_: number, a: HTMLElement) => a.parentElement!.clientHeight / 2 - (a.offsetTop + a.offsetHeight / 2);
      const stuckAt = () => {
        hold.style.setProperty('--hh', `${hold.offsetHeight}px`);
        return parseFloat(getComputedStyle(hold).top);
      };
      gsap.set(ads, { rotation: (_: number, a: HTMLElement) => Number(a.dataset.r) });
      // 10 units = the track the box is stuck for; the ads wait a moment, the listing is complete at 5.4 and holds for the rest
      gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: track, start: () => `top ${stuckAt()}px`, end: () => `+=${track.offsetHeight - hold.offsetHeight}`, scrub: dur('ui'), invalidateOnRefresh: true },
      })
        .to(ads, { x, y, rotation: (i: number) => (i - 3.5) * 2.4, duration: 2.4, stagger: 0.08 }, 0.8)
        .fromTo($('.af-phone'), { opacity: 0, scale: 0.47 }, { opacity: 1, scale: 1, duration: 1.6 }, 3.8)
        .to(ads, { opacity: 0, scale: 1.5, duration: 0.7 }, 4)
        .set({}, {}, 10);

      return () => {
        el.classList.remove('is-merge');
        hold.style.removeProperty('--hh');
      };
    }

    // pinning adds height above the rest of the page: never do that under a visitor who is already here
    if (!below(el)) return;
    el.classList.add('is-armed');
    const stage = $('.af-stage'), fig = $('.af-fig'), details = $('.af-details'), ads = $$('.ad');
    const toMid = () => stage.clientWidth / 2 - (fig.offsetLeft + fig.offsetWidth / 2);
    const x = (_: number, a: HTMLElement) => stage.clientWidth / 2 - (a.offsetLeft + a.offsetWidth / 2);
    const y = (_: number, a: HTMLElement) => stage.clientHeight / 2 - (a.offsetTop + a.offsetHeight / 2);
    gsap.set(ads, { rotation: (_: number, a: HTMLElement) => Number(a.dataset.r) });

    // timeline units are scroll distance, not seconds: 10 units = the whole pin
    gsap.timeline({
      defaults: { ease: 'power2.inOut', duration: 1 },
      scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + innerHeight * 2, pin: true, scrub: dur('ui'), invalidateOnRefresh: true },
    })
      .to(ads, { x, y, rotation: (i: number) => (i - 3.5) * 1.6, scale: 0.9, duration: 2.2, stagger: 0.09 }, 0.6)
      .fromTo(fig, { opacity: 0, scale: 0.82, x: toMid }, { opacity: 1, scale: 1, x: toMid, duration: 1.2 }, 3.1)
      .to(ads, { opacity: 0, scale: 0.5, duration: 0.6, stagger: 0.05 }, 3.3)
      .to(fig, { x: 0, immediateRender: false }, 4.6)
      .fromTo(details.children[0], { opacity: 0, x: 48 }, { opacity: 1, x: 0 }, 4.9)
      .fromTo(cheap, { opacity: 0, x: -28 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.12 }, 5.3)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.6 }, 6.4)
      .fromTo([note, ...dear], { opacity: 0, x: -28 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.12 }, 6.6)
      .fromTo($('[data-zone="list"]'), { '--zone': 0 }, { '--zone': 1, duration: 0.5 }, 6.8)
      .fromTo(details.children[1], { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.8 }, 7.2)
      .fromTo($('[data-zone="chart"]'), { '--zone': 0 }, { '--zone': 1, duration: 0.5 }, 7.6)
      .fromTo(draw, hidden, { ...shown, duration: 1.4, ease: 'none' }, 7.8)
      .fromTo(dots, { scale: 0 }, { scale: 1, duration: 0.3, stagger: 0.7 }, 7.8)
      .fromTo(hist, { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.2 }, 8.6)
      .set({}, {}, 10);
    // created after the triggers further down the page: put them back in order so they include the pin's height
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => el.classList.remove('is-armed');
  });
});
