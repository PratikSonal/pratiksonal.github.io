import { schedule, update } from './frame';
import { clamp, find, findAll, isPhone, root, still } from './page';

// The cards travel sideways while the screen holds still. Only very short screens swipe the row instead.
const section = find('#build');
const hold = find('.hold', section);
const row = find('.row', section);
const cards = find('.cards', section);
const machines = findAll('li', cards);
const last = machines.length - 1;
const held = matchMedia('(min-width: 900px), (min-height: 541px)');

// On phones one machine fills the screen. The row moves with the scrolling, slower near each
// machine, and once the scrolling stops it glides on to the nearest one.
// Places in the row are counted in machines: 0 is the first, 1.5 is between the second and third.
let position = 0;
let goal = 0;
let previous = 0;
let moving = 0;
let settling = 0;
let seen = -1;

const follow = (place: number, travel: number) => {
  if (place + travel === seen) return;
  seen = place + travel;
  const move = (now: number) => {
    position += (goal - position) * (1 - Math.exp(-Math.min(50, now - previous) / 70));
    previous = now;
    if (Math.abs(goal - position) < 0.001) position = goal;
    row.style.transform = `translate3d(${((-position * travel) / last).toFixed(1)}px,0,0)`;
    moving = position === goal ? 0 : requestAnimationFrame(move);
    if (!moving) schedule();
  };
  const glideTo = (to: number) => {
    goal = to;
    if (still.matches) position = goal = Math.round(place);
    if (moving) return;
    previous = performance.now();
    move(previous + 16);
  };
  clearTimeout(settling);
  settling = window.setTimeout(() => glideTo(Math.round(place)), 160);
  glideTo(place - 0.12 * Math.sin(2 * Math.PI * place));
};

export const moveMachines = () => {
  const { top } = section.getBoundingClientRect();
  if (top > innerHeight * 2) return;
  const swiped = !held.matches;
  const travel = swiped
    ? cards.scrollWidth - cards.clientWidth
    : row.offsetWidth - root.clientWidth;
  // A short rest at both ends, so the first and last card can be read.
  const progress = swiped
    ? cards.scrollLeft / travel
    : clamp((-top / (section.offsetHeight - hold.offsetHeight) - 0.05) / 0.9);
  if (!swiped && isPhone()) follow(progress * last, travel);
  else row.style.transform = swiped ? '' : `translate3d(${-Math.round(progress * travel)}px,0,0)`;
  section.style.setProperty('--p', progress.toFixed(4));

  // A machine works while it is on screen and its drawing has arrived.
  const near = cards.getBoundingClientRect().top < innerHeight * 0.7;
  for (const machine of machines) {
    if (machine.dataset.busy) continue;
    const { left, width } = machine.getBoundingClientRect();
    const middle = (left + width / 2) / innerWidth;
    const on = near && middle > -0.1 && middle < 0.84 && !!find('path', machine);
    machine.classList.toggle('on', on);
  }
};
cards.addEventListener('scroll', schedule, { passive: true });

// Pointing at a machine, or tapping it, makes it do its work again.
for (const machine of machines) {
  const again = () => {
    if (!machine.classList.contains('on') || machine.dataset.busy) return;
    machine.dataset.busy = '1';
    machine.classList.remove('on');
    setTimeout(() => {
      delete machine.dataset.busy;
      update();
    }, 900);
  };
  const drawing = find<SVGElement>('svg', machine);
  drawing.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && again());
  drawing.addEventListener('click', again);
}

// A sideways swipe on the held row moves it too, by scrolling the page.
let swipe = 0;
row.addEventListener('pointerdown', (e) => (swipe = e.clientX));
row.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch' || !held.matches) return;
  scrollBy({ top: (swipe - e.clientX) * 1.4, behavior: 'instant' });
  swipe = e.clientX;
});

// The drawings and their styles are fetched shortly before they are needed, and again a little later if that fails.
let wait = 1000;
const fetchDrawings = async () => {
  try {
    const reply = await fetch('/drawings.json');
    if (!reply.ok) throw Error(reply.statusText);
    const { styles, drawings }: { styles: string; drawings: Record<string, string> } =
      await reply.json();
    document.head.append(Object.assign(document.createElement('style'), { textContent: styles }));
    for (const place of findAll<SVGElement>('[data-draw]', section))
      place.innerHTML = drawings[place.dataset.draw!]!;
    update();
  } catch (error) {
    console.warn('Drawings not loaded, trying again', error);
    setTimeout(fetchDrawings, (wait *= 2));
  }
};
const watch = new IntersectionObserver(
  ([entry]) => {
    if (!entry!.isIntersecting) return;
    watch.disconnect();
    fetchDrawings();
  },
  { rootMargin: '1800px' },
);
watch.observe(section);
