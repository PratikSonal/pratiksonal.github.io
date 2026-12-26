import { find } from './page';

const clock = find('#clock');
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
});
const tick = () => {
  clock.textContent = time.format(new Date());
};
tick();
setInterval(tick, 15000);
