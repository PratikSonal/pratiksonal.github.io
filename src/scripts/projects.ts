import { clamp, find, findAll, root, upright } from './page';

export const projects = find('#work');
const steps = findAll('.step', projects);
const tabs = findAll('[data-go]', projects);
const last = steps.length - 1;
/** How many projects' worth of scrolling the section holds; the last one gets a little less. */
const LENGTH = last + 0.8;

/**
 * Whether the reader is still at the intro. On upright phones it shares the projects' frame and has
 * the first part of their scrolling to itself.
 */
export const atIntro = () =>
  projects.getBoundingClientRect().top > innerHeight * (upright.matches ? -0.4 : 0.5);

/** Where the reader is among the projects: 0 is the first, 1.5 is between the second and third. */
const position = () => {
  const { top, height } = projects.getBoundingClientRect();
  const start = upright.matches ? innerHeight * 0.4 : 0;
  return ((-top - start) / (height - innerHeight - start)) * LENGTH - 0.05;
};
/** The project to show, counted from 0. Each arrives a little before its own stretch begins. */
export const currentProject = () => clamp(Math.floor(position() + 0.2), 0, last);

tabs.forEach((tab, i) =>
  tab.addEventListener('click', () => {
    const { top, height } = projects.getBoundingClientRect();
    scrollTo({ top: scrollY + top + ((i + 0.15) / LENGTH) * (height - innerHeight) });
  }),
);

/** Shows the text that belongs to the sculpture, or to the place on the page if that is not a project's. */
export const showProject = (figure: number) => {
  const now = figure > 0 ? figure - 1 : currentProject();
  const at = position();
  const past = figure > 0 || !atIntro();
  root.classList.toggle('past', past);
  steps.forEach((step, i) => {
    step.classList.toggle('on', i === now && (past || !upright.matches));
    step.classList.toggle('gone', i < now);
    step.inert = i !== now;
    tabs[i]!.style.setProperty('--p', String(clamp(at + 0.2 - i)));
  });
};
