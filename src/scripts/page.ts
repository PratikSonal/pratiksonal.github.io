// Small things every part of the page script uses.
export const root = document.documentElement;
/** True when the reader's device asks for less motion. */
export const still = matchMedia('(prefers-reduced-motion: reduce)');
/** Phones held upright: the text at the top left, the sculpture at the bottom right. The styles ask the same. */
export const upright = matchMedia('(max-width: 899px) and (orientation: portrait)');
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const find = <T extends Element = HTMLElement>(
  selector: string,
  within: ParentNode = document,
) => within.querySelector<T>(selector)!;
export const findAll = <T extends Element = HTMLElement>(
  selector: string,
  within: ParentNode = document,
) => [...within.querySelectorAll<T>(selector)];
