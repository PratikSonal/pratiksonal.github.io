import { CARVE, SET, VERT } from './figures';
import { chisel, type Scene } from './plinth';

/* The 404 page's sculpture, bundled on its own: sharing a file with the home page would split that page's script. */
const desk = {
  onmessage: null as Parameters<typeof chisel>[0]['onmessage'],
  postMessage: () => {},
};
chisel(desk);
onmessage = ({ data }: MessageEvent<OffscreenCanvas | Scene>) =>
  desk.onmessage!({
    data: 'getContext' in data ? { canvas: data, vert: VERT, carve: CARVE, set: SET } : data,
  });
