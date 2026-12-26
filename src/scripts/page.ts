// Small things every part of the page script uses.
export const root = document.documentElement;
/** True when the reader's device asks for less motion. */
export const still = matchMedia('(prefers-reduced-motion: reduce)');
/** Narrower than this, the page uses its phone layout. The styles use the same width. */
export const isPhone = () => innerWidth < 900;
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const find = <T extends Element = HTMLElement>(
  selector: string,
  within: ParentNode = document,
) => within.querySelector<T>(selector)!;
export const findAll = <T extends Element = HTMLElement>(
  selector: string,
  within: ParentNode = document,
) => [...within.querySelectorAll<T>(selector)];
