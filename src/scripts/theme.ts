import { update } from './frame';
import { find, root, still } from './page';

const read = (name: string) => {
  const hex = getComputedStyle(root).getPropertyValue(name).trim();
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};
/** The theme's colours as the sculptures need them: red, green and blue from 0 to 1. */
export let ink = read('--ink');
export let blue = read('--blue');

const swap = () => {
  const light = root.classList.toggle('light');
  try {
    localStorage.setItem('theme', light ? 'light' : 'dark');
  } catch {
    // Storage can be switched off; the theme then lasts until the page is closed.
  }
  [ink, blue] = [read('--ink'), read('--blue')];
  update();
};

find('#theme').addEventListener('click', () => {
  // One theme fades into the other, sculptures included; at once where that is not possible or wanted.
  if (still.matches || !document.startViewTransition) swap();
  else document.startViewTransition(swap);
});
