import { schedule, update } from './frame';
import { clamp, find, findAll, isPhone, still } from './page';
import { plinth } from './plinth';
import { currentProject, projects } from './projects';
import { blue, ink } from './theme';

/* Figures go by number: 0 is the cube, 1 to 5 belong to the projects, and -1 is none. */
const NONE = -1;
/** The header's height on phones: a place above this line is out of sight. */
const HEADER = 62;

const machines = find('#build');
const contact = find('#contact');
const slots = findAll('.slot');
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

/**
 * One canvas and the figure on it. Desktop uses only the first, beside the text. On phones
 * every part has a place for its figure below its text; the two canvases lie in the page and take
 * turns, one at the even places and one at the odd, so each moves on only when it is out of sight.
 */
const stand = (canvas: HTMLCanvasElement, turn: number) => {
  let show: ReturnType<typeof plinth> | undefined;
  // Scrolling chooses the figure; the change itself always takes its own time and always finishes.
  let from = -turn;
  let to = -turn;
  let progress = 1;
  let previous = 0;
  let seat = turn;
  // The place the canvas was last drawn for. Until that catches up with a move, the canvas stays
  // hidden, or the previous figure would flash in the new place.
  // The second canvas starts later, so its first figure waits until there is something to see.
  let drawnFor = -turn;

  const change = (goal: number) => {
    const now = performance.now();
    if (still.matches) [from, to, progress] = [goal, goal, 1];
    else if (progress < 1) {
      // Turn back if the reader does; hurry a little if they are already further on.
      if (goal === from) [from, to, progress] = [to, from, 1 - progress];
      const time = (from < 0 || to < 0 ? 800 : 1500) * (isPhone() && to >= 0 ? 1.4 : 1);
      const hurry = goal === to ? 1 : 1.7;
      progress = Math.min(1, progress + (Math.min(60, now - previous) / time) * hurry);
    } else if (goal !== to) [from, to, progress] = [to, goal, 0];
    previous = now;
    if (progress < 1 || goal !== to) schedule();
  };

  /** Phones: takes the canvas to the nearest of its places. Returns whether it has nothing to show. */
  const settle = () => {
    const boxes = slots.map((slot) => slot.getBoundingClientRect());
    const distance = (i: number) =>
      Math.abs(boxes[i]!.top + boxes[i]!.height / 2 - innerHeight / 2);
    const outOfSight = (i: number) => boxes[i]!.bottom < HEADER || boxes[i]!.top > innerHeight;
    let nearest = turn;
    for (let i = turn; i < boxes.length; i += 2) if (distance(i) < distance(nearest)) nearest = i;
    if (nearest !== seat) {
      if (outOfSight(seat) || (to < 0 && progress === 1)) {
        seat = nearest;
        [from, to, progress] = [NONE, NONE, 1];
      }
      schedule();
    }
    const ready = drawnFor === seat;
    const visible = ready && nearest === seat && !outOfSight(seat);
    change(visible ? Number(slots[seat]!.closest<HTMLElement>('[data-fig]')!.dataset.fig) : NONE);
    canvas.style.transform = `translateY(${Math.round(scrollY + boxes[seat]!.top)}px)`;
    canvas.style.height = `${boxes[seat]!.height}px`;
    const empty = ready && to < 0 && progress === 1;
    canvas.style.opacity = ready && !empty ? '' : '0';
    return empty;
  };

  /**
   * Desktop: the canvas leaves the screen with the last project and comes back with the contact
   * part, so it never lies over what is between them. Returns whether it is far from both.
   */
  const follow = () => {
    const leaving = top(machines) - innerHeight;
    const arriving = top(contact);
    const atContact = arriving < 2 * innerHeight;
    const place = atContact ? slots.length - 1 : 0;
    const here = atContact || top(projects) > innerHeight / 2 ? 0 : 1 + currentProject();
    if (here === ahead && !atContact) ahead = undefined;
    const goal = atContact ? 0 : (ahead ?? here);
    // Out of sight in between, so there is no change to watch.
    if (place !== seat) [seat, from, to, progress] = [place, goal, goal, 1];
    change(goal);
    const shift = atContact ? Math.max(0, arriving) : Math.min(0, leaving);
    canvas.style.transform = `translateY(${Math.round(shift)}px)`;
    canvas.style.opacity = drawnFor === seat ? '' : '0';
    canvas.style.height = '';
    return !atContact && leaving < -2 * innerHeight;
  };

  /** Brings the canvas up to date and returns its figure. Drawing begins once `start` is true. */
  return (start = isPhone() && scrollY > 0) => {
    const phone = isPhone();
    const empty = phone ? settle() : follow();
    if (start)
      show ??= plinth(canvas, (place) =>
        // two frames on, that drawing is what the screen shows
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            drawnFor = place;
            schedule();
          }),
        ),
      );
    const box = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio || 1, 2);
    const changing = progress < 1;
    const look = (at: number) => (at < -5 ? 0 : clamp(at, -1, 1));
    show?.({
      width: Math.round(box.width * density),
      height: Math.round(box.height * density),
      cell: Math.round((phone ? 2.5 : 4) * density),
      wide: !phone,
      from: changing ? from : to,
      to,
      progress: changing ? progress : 0,
      look: [look((pointer.x / innerWidth) * 2 - 1), look((pointer.y / innerHeight) * 2 - 1)],
      pointer: [(pointer.x - box.left) * density, (box.bottom - pointer.y) * density],
      ink,
      blue,
      still: still.matches,
      shown: !document.hidden && !empty,
      seat,
    });
    return to;
  };
};
const stands = findAll<HTMLCanvasElement>('.figure').map(stand);

/** Brings both canvases up to date and returns the figure on the first. */
export const showFigures = () => stands.map((bringUpToDate) => bringUpToDate())[0]!;

/** Text first; the sculptures are set up right after it is on screen. */
export const startFigures = () =>
  requestAnimationFrame(() =>
    setTimeout(() => {
      stands[0]!(true);
      update();
      // Phones: have the second canvas ready before the reader gets there.
      setTimeout(() => isPhone() && stands[1]!(true), 2500);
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
