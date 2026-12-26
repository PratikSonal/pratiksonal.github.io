// Everything that follows the scrolling is updated together, at most once a frame.
let run = () => {};
let queued = 0;

export const update = () => {
  queued = 0;
  run();
};
export const schedule = () => {
  queued ||= requestAnimationFrame(update);
};
export const onUpdate = (task: () => void) => {
  run = task;
};
