/** Landing hero: low evening light lying on calm harbour water, as soft overlapping smears of the palette's colours. */
import { scene, mm } from '../motion';
import { DESKTOP_MOTION } from '../idle';
import { cssVar } from './tokens';

const TAU = Math.PI * 2;
const RES = 4; // css px per canvas px: the smooth upscale is part of the softness
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

function mount(water: HTMLElement): (() => void) | undefined {
  const hero = water.parentElement!;
  const text = hero.querySelector<HTMLElement>('.below')!;
  const portrait = hero.querySelector<HTMLElement>('.portrait')!;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d', { willReadFrequently: true }); // pixels are computed here, so keep them on the CPU
  if (!g) return; // flat water stays
  const [gold, amber, sky, far] = ['--gold-400', '--amber-500', '--sky-500', '--water-400'].map((n) => {
    g.fillStyle = cssVar(n);
    g.fillRect(0, 0, 1, 1);
    return g.getImageData(0, 0, 1, 1).data;
  });
  cv.className = 'shimmer';
  water.append(cv);

  type Glint = { d: number; x: number; y: number; w: number; h: number; alpha: number; v: number; sway: number; period: number; p: number; rgb: Uint8ClampedArray };
  let glints: Glint[] = [];
  let W = 0, H = 0; // the lit water, in css px
  let cols = 0, rows = 0, img: ImageData | undefined;
  let buf: Float32Array, keep: Float32Array; // premultiplied r, g, b, a per pixel; how much of each pixel stays

  function layout() {
    const edge = portrait.offsetLeft;
    W = Math.min(water.clientWidth, edge + 200); // past its edge fade the photo is opaque: nothing to draw there
    H = water.clientHeight;
    cols = cv.width = Math.ceil(W / RES);
    rows = cv.height = Math.ceil(H / RES);
    cv.style.width = `${cols * RES}px`;
    cv.style.height = `${rows * RES}px`;
    img = g!.createImageData(cols, rows);
    buf = new Float32Array(cols * rows * 4);
    keep = new Float32Array(cols * rows);

    const x0 = text.offsetLeft, x1 = x0 + text.offsetWidth;
    const y0 = text.offsetTop - water.offsetTop, y1 = y0 + text.offsetHeight;
    /* the light is held back behind the copy and dies out into the portrait's edge and before the join */
    for (let i = 0; i < keep.length; i++) {
      const x = (i % cols) * RES, y = Math.floor(i / cols) * RES;
      const out = Math.hypot(Math.max(x0 - x, x - x1, 0) / 150, Math.max(y0 - y, y - y1, 0) / (y < y0 ? 56 : 150));
      keep[i] = (1 - 0.68 * (1 - smooth(out))) * smooth((edge + 200 - x) / 240) * (1 - smooth((y / H - 0.55) / 0.45));
    }

    let s = 11; // seeded, so a resize reshuffles nothing by chance
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const sun = (x1 + edge) / 2; // the light path: open water between the copy and the portrait
    glints = Array.from({ length: Math.round(W / 4.5) }, (_, i) => {
      /* 0 at the horizon, 1 at the viewer: deeper means wider, taller, fainter and cooler; one in five hugs the line */
      const d = i % 5 ? rnd() ** 1.8 : rnd() * 0.06;
      const path = i % 2 === 0;
      const warm = clamp01(1 - d * 2.2) + (path ? 0.4 * (1 - d) : 0);
      const c = rnd();
      return {
        d,
        x: path ? sun + (rnd() + rnd() + rnd() - 1.5) * W * (0.16 + d * 0.22) : rnd() * W,
        y: 4 + d * H,
        w: 44 + rnd() * 70 + d * (130 + rnd() * 240),
        h: 11 + rnd() * 6 + d * 40,
        alpha: (0.4 * (1 - d) ** 1.3 + 0.09) * (0.6 + 0.4 * rnd()),
        v: (2 + rnd() * 4) * (0.6 + d * 1.6), // css px per second
        sway: 4 + rnd() * 6 + d * 10,
        period: 7 + rnd() * 7,
        p: rnd(),
        rgb: c < warm ? (rnd() < 0.6 - d ? gold : amber) : c < 0.93 - d ? sky : far,
      };
    });
    /* two broad, faint washes tie the smears into one reflection */
    const wash = { d: 0, y: 0, v: 0, sway: 24, p: 0 };
    glints.unshift(
      { ...wash, x: sun, w: W * 1.3, h: 130, alpha: 0.18, period: 17, rgb: amber },
      { ...wash, x: sun, w: W * 0.6, h: 340, alpha: 0.2, period: 13, p: 0.4, rgb: gold },
    );
  }

  /** One glint: a smear feathered to nothing on all four sides, at sub-pixel positions, blended over the buffer. */
  function smear(cx: number, cy: number, rx: number, ry: number, alpha: number, [r, gr, b]: Uint8ClampedArray) {
    for (let y = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(rows, Math.ceil(cy + ry)); y < y1; y++) {
      const fy = 1 - ((y + 0.5 - cy) / ry) ** 2;
      if (fy <= 0) continue;
      for (let x = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(cols, Math.ceil(cx + rx)); x < x1; x++) {
        const fx = 1 - ((x + 0.5 - cx) / rx) ** 2;
        if (fx <= 0) continue;
        const a = alpha * fx * fx * fy * fy, k = 1 - a, i = (y * cols + x) * 4;
        buf[i] = buf[i] * k + r * a;
        buf[i + 1] = buf[i + 1] * k + gr * a;
        buf[i + 2] = buf[i + 2] * k + b * a;
        buf[i + 3] = buf[i + 3] * k + a;
      }
    }
  }

  function draw(t: number) {
    if (!img) return; // a frame can beat the first ResizeObserver call
    buf.fill(0);
    for (const q of glints) {
      const reveal = smooth((t - q.d * 1.8) / 1.8); // the light reaches from the horizon towards the viewer
      if (!reveal) continue;
      const breath = 0.5 + 0.5 * Math.sin(TAU * (t / q.period + q.p));
      const swell = 0.8 + 0.2 * Math.sin(q.y * 0.045 - t * 0.7 + q.x * 0.006);
      const w = q.w * (0.85 + 0.15 * breath);
      const span = W + q.w;
      const drift = q.x + q.v * t + q.sway * Math.sin(t * 0.4 + q.p * TAU) + q.w / 2;
      const x = q.v ? (((drift % span) + span) % span) - q.w / 2 : drift - q.w / 2; // the washes stay put
      smear(x / RES, q.y / RES, w / 2 / RES, q.h / 2 / RES, q.alpha * (0.4 + 0.6 * breath) * swell * reveal, q.rgb);
    }
    const px = img.data;
    for (let i = 0; i < keep.length; i++) {
      const j = i * 4, a = buf[j + 3];
      if (a) {
        px[j] = buf[j] / a;
        px[j + 1] = buf[j + 1] / a;
        px[j + 2] = buf[j + 2] / a;
      }
      px[j + 3] = 255 * a * keep[i];
    }
    g!.putImageData(img, 0, 0);
  }

  /* start once the horizon has drawn */
  const line = hero.querySelector('.horizon')?.getAnimations()[0];
  const wait = line ? Math.max(0, Number(line.effect?.getComputedTiming().endTime) - Number(line.currentTime)) : 0;
  const born = performance.now() + wait;
  const now = () => (performance.now() - born) / 1000;

  let raf = 0, last = 0, seen = true;
  const frame = (ts: number) => {
    raf = requestAnimationFrame(frame);
    if (ts - last < 30) return; // 30 fps is plenty for water this slow
    last = ts;
    draw(now());
  };
  const play = () => {
    const on = seen && !document.hidden;
    if (on && !raf) raf = requestAnimationFrame(frame);
    else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); });
  view.observe(water);
  const size = new ResizeObserver(() => { layout(); draw(now()); }); // fires once on observe
  size.observe(water);
  size.observe(text);
  document.addEventListener('visibilitychange', play);
  play();

  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    view.disconnect();
    size.disconnect();
    document.removeEventListener('visibilitychange', play);
    cv.remove();
  };
}

scene('shimmer', (water) => {
  mm.add(DESKTOP_MOTION, () => (water.closest('.has-motion') ? mount(water) : undefined));
});
