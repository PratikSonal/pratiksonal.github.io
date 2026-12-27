import { find, findAll, root } from './page';

// Phones: the links open as a page of their own, and what is behind them cannot be reached.
const menu = find('#menu');
const behind = findAll('main, footer');
const isOpen = () => root.classList.contains('open');
const open = (on: boolean) => {
  root.classList.toggle('open', on);
  menu.ariaExpanded = String(on);
  menu.firstElementChild!.textContent = on ? 'Close' : 'Menu';
  for (const part of behind) part.inert = on;
};
menu.addEventListener('click', () => open(!isOpen()));
// Closed before the link does its own work, so the page can scroll again.
find('header').addEventListener(
  'click',
  (e) => (e.target as Element).closest('a') && open(false),
  true,
);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !isOpen()) return;
  open(false);
  menu.focus();
});
matchMedia('(min-width: 900px)').addEventListener('change', () => open(false));

// Links within the page scroll without marking the address.
const tidyAddress = () => history.replaceState(null, '', location.pathname + location.search);
for (const link of findAll<HTMLAnchorElement>('a[href^="#"]'))
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const part = find(link.hash);
    if (link.hash === '#top') scrollTo({ top: 0 });
    else if (link.hash === '#contact') scrollTo({ top: root.scrollHeight });
    else part.scrollIntoView();
    part.tabIndex = -1;
    part.focus({ preventScroll: true });
  });

// A refresh opens at the top.
const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
if (visit?.type === 'reload') {
  history.scrollRestoration = 'manual';
  tidyAddress();
  scrollTo({ top: 0, behavior: 'instant' });
}
addEventListener('load', () =>
  setTimeout(() => {
    history.scrollRestoration = 'auto';
    // Only for the page's own parts: GoatCounter has a link of its own, #toggle-goatcounter.
    if (document.getElementById(location.hash.slice(1))) tidyAddress();
  }, 300),
);
