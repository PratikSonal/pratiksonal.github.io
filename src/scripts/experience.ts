import { find, findAll } from './page';

// Pointing at a job lights its months.
const section = find('#before');
for (const job of findAll('li[data-job]', section)) {
  job.addEventListener('pointerenter', () => (section.dataset.on = job.dataset.job));
  job.addEventListener('pointerleave', () => delete section.dataset.on);
}
