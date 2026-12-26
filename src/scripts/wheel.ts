import { clamp, root, still } from './page';

// Wheel steps glide to a stop instead of jumping. Touch, keys and links keep their own scrolling.
let goal = 0;
let position = 0;
let previous = 0;
let gliding = 0;

const glide = (now: number) => {
  position += (goal - position) * (1 - Math.exp(-Math.min(50, now - previous) / 95));
  previous = now;
  const done = Math.abs(goal - position) < 0.5;
  if (done) position = goal;
  scrollTo({ top: position, behavior: 'instant' });
  gliding = done ? 0 : requestAnimationFrame(glide);
};
const halt = () => {
  cancelAnimationFrame(gliding);
  gliding = 0;
};

addEventListener(
  'wheel',
  (e) => {
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (e.ctrlKey || e.shiftKey || still.matches || sideways) return;
    e.preventDefault();
    if (!gliding) {
      goal = position = scrollY;
      previous = performance.now();
      gliding = requestAnimationFrame(glide);
    }
    // Some browsers count the wheel in lines or pages instead of pixels.
    const unit = [1, 32, innerHeight][e.deltaMode]!;
    goal = clamp(goal + e.deltaY * unit, 0, root.scrollHeight - innerHeight);
  },
  { passive: false },
);
addEventListener('keydown', halt);
addEventListener('pointerdown', halt);
