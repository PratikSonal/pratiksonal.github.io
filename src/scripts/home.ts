import { onUpdate, schedule, update } from './frame';
import { moveMachines } from './machines';
import { root } from './page';
import { showProject } from './projects';
import { showFigures, startFigures } from './stage';
import './clock';
import './experience';
import './navigation';
import './theme';
import './wheel';

onUpdate(() => {
  root.classList.toggle('moved', scrollY > 20);
  const figure = showFigures();
  moveMachines();
  showProject(figure);
});
update();
startFigures();

addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
document.addEventListener('visibilitychange', update);
