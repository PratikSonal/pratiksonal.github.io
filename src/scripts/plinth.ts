import { CARVE, SET, VERT } from './figures';

interface State {
  w: number;
  h: number;
  cell: number;
  a: number;
  b: number;
  k: number;
  look: [number, number];
  point: [number, number];
  ink: number[];
  blue: number[];
  still: boolean;
  shown: boolean;
  /** 1 beside the text on desktop, 0 below it on phones. */
  wide: number;
  /** Which place on the page the canvas is in; reported back once it has been drawn for there. */
  seat: number;
}
type Note = { canvas: OffscreenCanvas; vert: string; carve: string; set: string } | State;
interface Desk {
  onmessage: ((e: { data: Note }) => void) | null;
  postMessage: (seat: number) => void;
}

/* Runs in a worker, sent there as text: nothing in here may refer to anything outside it. */
function chisel(desk: Desk) {
  let s: State | undefined;
  let run = () => {};
  const start = (note: Exclude<Note, State>) => {
    const gl = note.canvas.getContext('webgl2', { antialias: false });
    if (!gl) return;
    const build = (frag: string) => {
      const p = gl.createProgram()!;
      for (const [type, text] of [
        [gl.VERTEX_SHADER, note.vert],
        [gl.FRAGMENT_SHADER, frag],
      ] as const) {
        const x = gl.createShader(type)!;
        gl.shaderSource(x, text);
        gl.compileShader(x);
        gl.attachShader(p, x);
      }
      gl.linkProgram(p);
      const at: Record<string, WebGLUniformLocation | null> = {};
      return { p, u: (n: string) => (at[n] ??= gl.getUniformLocation(p, n)) };
    };
    const carve = build(note.carve);
    const set = build(note.set);
    const grid = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, grid);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const target = gl.createFramebuffer();
    let size = '';
    let frame = 0;
    let first = 0;
    let told = -1;
    let ink: number[] | undefined;
    const look = [0, 0];
    const point = [-999, -999];
    // The cube: how its pieces lie, and the move it is making: which side lifts off and turns, which
    // way, how many times round, and when it starts and is over.
    let lie = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    let axis = 1;
    let side = [0, 1, 0];
    let way = -1;
    let rounds = 1;
    let begun = 0;
    let over = 0;
    const turn = () =>
      lie.map((v) => {
        const along = side.reduce((sum, n, i) => sum + n * v[i]!, 0);
        return side.map((n, i) => {
          const [j, k] = [(i + 1) % 3, (i + 2) % 3];
          return n * along - way * (side[j]! * v[k]! - side[k]! * v[j]!);
        });
      });
    const next = () => {
      lie = turn();
      const before = axis;
      // Any side but the last one, as long as the blue piece stays on the brightest face.
      do {
        axis = Math.floor(Math.random() * 3);
        way = Math.random() < 0.5 ? 1 : -1;
        const up = axis === 1 && Math.random() < 0.4 ? -1 : 1;
        side = lie[axis]!.map((n) => n * up);
      } while (axis === before || turn()[2]!.reduce((a, b) => a + b) < 0);
      rounds = [1, -1, 2][Math.floor(Math.random() * 3)]!;
    };
    const ease = (v: number) => {
      const k = Math.min(1, Math.max(0, v));
      return k * k * (3 - 2 * k);
    };
    const loop = (now: number) => {
      frame = 0;
      if (!s || !s.w) return;
      first ||= now;
      const nx = Math.ceil(s.w / s.cell);
      const ny = Math.ceil(s.h / s.cell);
      if (size !== `${s.w}x${s.h}x${s.cell}`) {
        size = `${s.w}x${s.h}x${s.cell}`;
        [note.canvas.width, note.canvas.height] = [s.w, s.h];
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nx, ny, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grid, 0);
      }
      for (let i = 0; i < 2; i++) {
        look[i]! += (s.look[i]! - look[i]!) * 0.1;
        point[i]! += (s.point[i]! - point[i]!) * 0.2;
      }
      const t = s.still ? 2 : now / 1000;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, nx, ny);
      gl.useProgram(carve.p);
      gl.uniform2f(carve.u('uN'), nx, ny);
      gl.uniform2f(carve.u('uLook'), look[0]!, look[1]!);
      gl.uniform1f(carve.u('uT'), t);
      gl.uniform1f(carve.u('uW'), s.wide);
      const age = s.still ? 0 : (now - first) / 1000 - 2;
      if (age > over) {
        if (over) next();
        begun = age;
        over = age + 6.3 + Math.abs(rounds) + Math.random() * 1.5;
      }
      const spun = 3.3 + Math.abs(rounds);
      const between = (a: number, b: number) => ease((age - begun - a) / (b - a));
      const angle = (way * Math.PI * between(1.1, spun)) / 2;
      gl.uniformMatrix3fv(carve.u('uM'), false, lie.flat());
      gl.uniform3fv(carve.u('uS'), side);
      gl.uniform4f(
        carve.u('uV'),
        (s.wide ? 0.34 : 0.13) * (between(0, 0.9) - between(spun + 0.4, spun + 1.2)),
        (s.wide ? 1.2 : 0.6) * (between(0.6, 1.4) - between(spun - 0.2, spun + 0.6)),
        angle,
        angle * (1 - 4 * rounds),
      );
      gl.uniform1f(carve.u('uUp'), s.still ? 1 : 1 - (1 - Math.min(1, (now - first) / 1800)) ** 2);
      // The page opens the way figures change: the first one forms around its blue piece.
      let { a, b, k } = s;
      const up = s.still ? 1 : Math.min(1, (now - first) / 1200);
      if (up < 1 && a >= 0) [a, b, k] = [-1, a, up];
      if (k && a < 0) k = 0.5 + k / 2;
      if (b < 0) k /= 2;
      gl.uniform1i(carve.u('uA'), a);
      gl.uniform1i(carve.u('uB'), b);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (k) {
        // Where the blue piece is in both figures, and how large: read from what was just drawn.
        const cells = new Uint8Array(nx * ny * 4);
        gl.readPixels(0, 0, nx, ny, gl.RGBA, gl.UNSIGNED_BYTE, cells);
        const [p, q] = [1, 3].map((g) => {
          let [x, y, n] = [0, 0, 0];
          for (let i = 0; i < nx * ny; i++)
            if (cells[i * 4 + g]! > 127) {
              x += i % nx;
              y += Math.floor(i / nx);
              n++;
            }
          return n && [x / n + 0.5, y / n + 0.5, Math.sqrt(n)];
        });
        gl.useProgram(set.p);
        gl.uniform3fv(set.u('uP'), p || q || [0, 0, 1]);
        gl.uniform3fv(set.u('uQ'), q || p || [0, 0, 1]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, s.w, s.h);
      gl.useProgram(set.p);
      gl.uniform2f(set.u('uN'), nx, ny);
      gl.uniform2f(set.u('uPt'), point[0]!, point[1]!);
      gl.uniform1f(set.u('uC'), s.cell);
      gl.uniform1f(set.u('uW'), s.wide);
      gl.uniform1f(set.u('uK'), k);
      gl.uniform1f(set.u('uF'), (s.a < 0 ? 0 : 1 - s.k) + (s.b < 0 ? 0 : s.k));
      gl.uniform1f(set.u('uT'), t);
      gl.uniform1f(set.u('uIn'), up);
      // A change of theme comes gradually, along with the page's own fade.
      const goal = s.ink;
      ink = ink && !s.still ? ink.map((v, i) => v + (goal[i]! - v) * 0.12) : goal;
      gl.uniform3fv(set.u('uInk'), ink);
      gl.uniform3fv(set.u('uBlue'), s.blue);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (told !== s.seat) {
        // Reading a pixel waits for the drawing, which the first time includes compiling the shaders.
        if (told < 0) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        desk.postMessage((told = s.seat));
      }
      if (!s.still) run();
    };
    run = () => {
      if (s?.shown) frame ||= requestAnimationFrame(loop);
    };
    run();
  };
  desk.onmessage = ({ data }) => {
    if ('vert' in data) return start(data);
    s = data;
    run();
  };
}

/** Puts the figures on the canvas and returns the function that tells it what to show. */
export function plinth(canvas: HTMLCanvasElement, drawn: (seat: number) => void) {
  const texts = { vert: VERT, carve: CARVE, set: SET };
  if ('transferControlToOffscreen' in canvas) {
    const code = new Blob([`(${chisel})(self)`], { type: 'text/javascript' });
    const worker = new Worker(URL.createObjectURL(code));
    worker.onmessage = (e) => drawn(e.data);
    const away = canvas.transferControlToOffscreen();
    worker.postMessage({ canvas: away, ...texts }, [away]);
    return (s: State) => worker.postMessage(s);
  }
  const desk: Desk = { onmessage: null, postMessage: drawn };
  chisel(desk);
  desk.onmessage!({ data: { canvas: canvas as unknown as OffscreenCanvas, ...texts } });
  return (s: State) => desk.onmessage!({ data: s });
}
