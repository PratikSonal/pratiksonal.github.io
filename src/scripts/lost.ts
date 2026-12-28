import Sculptor from './lost-worker?worker&inline';
import type { Scene } from './plinth';

// The 404 page's cube. This imports nothing that the home page uses; see lost-worker.ts for why.
const canvas = document.querySelector('canvas')!;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const upright = matchMedia('(max-width: 899px) and (orientation: portrait)');
const pointer = { x: -9999, y: -9999 };

const colour = (name: string) => {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};

const start = () => {
  const worker = new Sculptor();
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage(offscreen, [offscreen]);
  const [ink, blue] = [colour('--ink'), colour('--blue')];

  const show = () => {
    const box = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio || 1, 2);
    const wide = !upright.matches;
    const look = (at: number, size: number) =>
      at < 0 ? 0 : Math.min(1, Math.max(-1, (at / size) * 2 - 1));
    const scene: Scene = {
      width: Math.round(box.width * density),
      height: Math.round(box.height * density),
      cell: Math.round((innerWidth < 900 ? 2.5 : 4) * density),
      wide,
      low: wide ? 0 : (canvas.offsetHeight - canvas.parentElement!.offsetHeight) / 2.5,
      from: 0,
      to: 0,
      progress: 0,
      look: [look(pointer.x, innerWidth), look(pointer.y, innerHeight)],
      pointer: [(pointer.x - box.left) * density, (box.bottom - pointer.y) * density],
      ink,
      blue,
      still: still.matches,
      shown: !document.hidden,
      seat: 0,
    };
    worker.postMessage(scene);
  };
  show();
  addEventListener('resize', show);
  document.addEventListener('visibilitychange', show);
  addEventListener(
    'pointermove',
    (e) => {
      [pointer.x, pointer.y] = [e.clientX, e.clientY];
      show();
    },
    { passive: true },
  );
};
// Text first. Browsers that cannot draw in a worker keep just the text.
if ('transferControlToOffscreen' in canvas) requestAnimationFrame(() => setTimeout(start));
