import { schedule, update } from './frame';
import { clamp, find, findAll, still, upright } from './page';
import { plinth } from './plinth';
import { atIntro, currentProject } from './projects';
import { blue, ink } from './theme';

/* Figures go by number: 0 is the cube, 1 to 5 belong to the projects. */
const canvas = find<HTMLCanvasElement>('.figure');
const machines = find('#build');
const contact = find('#contact');
const footer = find('footer');
const frame = find('.stage');
const pointer = { x: -9999, y: -9999 };

const top = (part: Element) => part.getBoundingClientRect().top;
/** The figure a clicked link leads to, so the ones passed on the way there are left out. */
let ahead: number | undefined;
['#top', '#work'].forEach((hash, figure) => {
  for (const link of findAll(`a[href="${hash}"]`))
    link.addEventListener('click', () => (ahead = figure));
});
for (const type of ['wheel', 'pointerdown', 'keydown'])
  addEventListener(type, () => (ahead = undefined), { passive: true });

let show: ReturnType<typeof plinth> | undefined;
// Scrolling chooses the figure; the change itself always takes its own time and always finishes.
let from = 0;
let to = 0;
let progress = 1;
let previous = 0;
// Which end of the page the canvas is at: 0 with the projects, 1 with the contact part. Until it has
// been drawn there it stays hidden, or the previous figure would flash.
let seat = 0;
let drawnFor = 0;

const change = (goal: number) => {
  const now = performance.now();
  if (still.matches) [from, to, progress] = [goal, goal, 1];
  else if (progress < 1) {
    // Turn back if the reader does; hurry a little if they are already further on.
    if (goal === from) [from, to, progress] = [to, from, 1 - progress];
    const hurry = goal === to ? 1 : 1.7;
    progress = Math.min(1, progress + (Math.min(60, now - previous) / 1500) * hurry);
  } else if (goal !== to) [from, to, progress] = [to, goal, 0];
  previous = now;
  if (progress < 1 || goal !== to) schedule();
};

/**
 * The canvas stays put behind the text, leaves the screen with the last project and comes back with
 * the contact part, so it never lies over what is between them. Returns whether it is far from both.
 */
const follow = () => {
  const leaving = top(machines) - innerHeight;
  const arriving = top(contact);
  const atContact = arriving < 2 * innerHeight;
  const place = +atContact;
  const here = atContact || atIntro() ? 0 : 1 + currentProject();
  if (here === ahead && !atContact) ahead = undefined;
  const goal = atContact ? 0 : (ahead ?? here);
  // Out of sight in between, so there is no change to watch.
  if (place !== seat) [seat, from, to, progress] = [place, goal, goal, 1];
  change(goal);
  // Upright phones have no room for the footer beside the figure, so there the canvas stands on it.
  const end = upright.matches ? top(footer) - canvas.offsetHeight : Math.max(0, arriving);
  const shift = atContact ? end : Math.min(0, leaving);
  canvas.style.transform = `translateY(${Math.round(shift)}px)`;
  canvas.style.opacity = drawnFor === seat ? '' : '0';
  return !atContact && leaving < -2 * innerHeight;
};

/** Brings the canvas up to date and returns its figure. */
export const showFigures = () => {
  const away = follow();
  const box = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  const changing = progress < 1;
  const look = (at: number) => (at < -5 ? 0 : clamp(at, -1, 1));
  show?.({
    width: Math.round(box.width * density),
    height: Math.round(box.height * density),
    cell: Math.round((innerWidth < 900 ? 2.5 : 4) * density),
    wide: !upright.matches,
    low: seat ? 0 : (canvas.offsetHeight - frame.offsetHeight) / 2.5,
    from: changing ? from : to,
    to,
    progress: changing ? progress : 0,
    look: [look((pointer.x / innerWidth) * 2 - 1), look((pointer.y / innerHeight) * 2 - 1)],
    pointer: [(pointer.x - box.left) * density, (box.bottom - pointer.y) * density],
    ink,
    blue,
    still: still.matches,
    shown: !document.hidden && !away,
    seat,
  });
  return to;
};

/** Text first; the sculptures are set up right after it is on screen. */
export const startFigures = () =>
  requestAnimationFrame(() =>
    setTimeout(() => {
      show = plinth(canvas, (place) =>
        // two frames on, that drawing is what the screen shows
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            drawnFor = place;
            schedule();
          }),
        ),
      );
      update();
    }),
  );

addEventListener(
  'pointermove',
  (e) => {
    [pointer.x, pointer.y] = [e.clientX, e.clientY];
    schedule();
  },
  { passive: true },
);
