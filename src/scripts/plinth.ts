import { CARVE, SET, VERT } from './figures';

/** What to draw. Sizes and places are in the canvas's own pixels. */
export interface Scene {
  width: number;
  height: number;
  /** The side of one square. */
  cell: number;
  /** Beside the text on desktop, or below it on phones. */
  wide: boolean;
  /** How many cells at the bottom a phone browser's own bar may cover. */
  low: number;
  /** The figures to change between, and how far that has come. Without a change both are the same. */
  from: number;
  to: number;
  progress: number;
  /** Which way the pointer draws the figure, from -1 to 1. */
  look: [number, number];
  pointer: [number, number];
  ink: number[];
  blue: number[];
  /** The reader asked for less motion. */
  still: boolean;
  shown: boolean;
  /** Which place on the page the canvas is in; reported back once it has been drawn for there. */
  seat: number;
}
interface Setup {
  canvas: OffscreenCanvas;
  vert: string;
  carve: string;
  set: string;
}
interface Desk {
  onmessage: ((e: { data: Setup | Scene }) => void) | null;
  postMessage: (seat: number) => void;
}

/* Runs in a worker, sent there as text: nothing in here may refer to anything outside it. */
export function chisel(desk: Desk) {
  let scene: Scene | undefined;
  let wake = () => {};

  const start = ({ canvas, vert, carve: carveText, set: setText }: Setup) => {
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) return console.warn('No WebGL2, so no sculptures');

    const build = (frag: string) => {
      const program = gl.createProgram()!;
      for (const [type, text] of [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      const places: Record<string, WebGLUniformLocation | null> = {};
      return {
        program,
        at: (name: string) => (places[name] ??= gl.getUniformLocation(program, name)),
      };
    };

    // Pass one carves the figures into a small grid; pass two sets a square for each of its cells.
    let carve: ReturnType<typeof build>;
    let set: ReturnType<typeof build>;
    let grid: WebGLTexture;
    let target: WebGLFramebuffer;
    let size = '';
    const prepare = () => {
      carve = build(carveText);
      set = build(setText);
      for (const { program } of [carve, set])
        if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
          console.error('Sculptures failed:', gl.getProgramInfoLog(program));
      grid = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, grid);
      for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, filter, gl.NEAREST);
      target = gl.createFramebuffer();
      size = '';
    };
    prepare();
    // The graphics card can drop everything, after sleep for example. Without this it stays gone.
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => {
      prepare();
      wake();
    });

    let frame = 0;
    let begun = 0;
    let reported = -1;
    let ink: number[] | undefined;
    const look = [0, 0];
    const pointer = [-999, -999];

    // The cube: how its pieces lie, and the move it is making: which side lifts off and turns, which
    // way, and when it starts and is over.
    let pose = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    let axis = 1;
    let side = [0, 1, 0];
    let direction = -1;
    let moveStart = 0;
    let moveEnd = 0;
    const turned = () =>
      pose.map((row) => {
        const along = side.reduce((sum, n, i) => sum + n * row[i]!, 0);
        return side.map((n, i) => {
          const [j, k] = [(i + 1) % 3, (i + 2) % 3];
          return n * along - direction * (side[j]! * row[k]! - side[k]! * row[j]!);
        });
      });
    const chooseMove = () => {
      pose = turned();
      const before = axis;
      // Any side but the last one, as long as the blue piece stays on the brightest face.
      do {
        axis = Math.floor(Math.random() * 3);
        direction = Math.random() < 0.5 ? 1 : -1;
        const up = axis === 1 && Math.random() < 0.4 ? -1 : 1;
        side = pose[axis]!.map((n) => n * up);
      } while (axis === before || turned()[2]!.reduce((a, b) => a + b) < 0);
    };
    const ease = (value: number) => {
      const t = Math.min(1, Math.max(0, value));
      return t * t * (3 - 2 * t);
    };

    /** The middle and size of the blue piece, from the grid's green or alpha channel; 0 without one. */
    const findBlue = (cells: Uint8Array, channel: number, columns: number) => {
      let [x, y, count] = [0, 0, 0];
      for (let i = 0; i * 4 < cells.length; i++)
        if (cells[i * 4 + channel]! > 127) {
          x += i % columns;
          y += Math.floor(i / columns);
          count++;
        }
      return count && [x / count + 0.5, y / count + 0.5, Math.sqrt(count)];
    };

    const draw = (now: number) => {
      frame = 0;
      if (!scene?.width) return;
      const { width, height, cell, wide, still } = scene;
      begun ||= now;
      const columns = Math.ceil(width / cell);
      const rows = Math.ceil(height / cell);
      if (size !== `${width}x${height}x${cell}`) {
        size = `${width}x${height}x${cell}`;
        [canvas.width, canvas.height] = [width, height];
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, columns, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grid, 0);
      }
      for (let i = 0; i < 2; i++) {
        look[i]! += (scene.look[i]! - look[i]!) * 0.1;
        pointer[i]! += (scene.pointer[i]! - pointer[i]!) * 0.2;
      }
      const time = still ? 2 : now / 1000;

      // A change of theme comes gradually, along with the page's own fade.
      const goal = scene.ink;
      ink = ink && !still ? ink.map((v, i) => v + (goal[i]! - v) * 0.12) : goal;

      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, columns, rows);
      gl.useProgram(carve.program);
      gl.uniform2f(carve.at('uN'), columns, rows);
      gl.uniform2f(carve.at('uLook'), look[0]!, look[1]!);
      gl.uniform1f(carve.at('uT'), time);
      gl.uniform3fv(carve.at('uInk'), ink);
      gl.uniform1f(carve.at('uW'), +wide);
      gl.uniform1f(carve.at('uLow'), scene.low);

      const age = still ? 0 : (now - begun) / 1000 - 2;
      if (age > moveEnd) {
        if (moveEnd) chooseMove();
        moveStart = age;
        moveEnd = age + 7.3 + Math.random() * 1.5;
      }
      const spun = 4.3;
      const between = (a: number, b: number) => ease((age - moveStart - a) / (b - a));
      const angle = (direction * Math.PI * between(1.1, spun)) / 2;
      gl.uniformMatrix3fv(carve.at('uM'), false, pose.flat());
      gl.uniform3fv(carve.at('uS'), side);
      gl.uniform4f(
        carve.at('uV'),
        (wide ? 0.34 : 0.13) * (between(0, 0.9) - between(spun + 0.4, spun + 1.2)),
        (wide ? 1.2 : 0.6) * (between(0.6, 1.4) - between(spun - 0.2, spun + 0.6)),
        angle,
        // The side goes the other way round to the same place, or the cube would not close.
        -3 * angle,
      );
      gl.uniform1f(carve.at('uUp'), still ? 1 : 1 - (1 - Math.min(1, (now - begun) / 1800)) ** 2);

      // The page opens the way figures change: the first one forms around its blue piece.
      let { from, to, progress } = scene;
      const opening = still ? 1 : Math.min(1, (now - begun) / 1200);
      if (opening < 1 && from >= 0) [from, to, progress] = [-1, from, opening];
      // To or from nothing is only half a change.
      if (progress && from < 0) progress = 0.5 + progress / 2;
      if (to < 0) progress /= 2;
      gl.uniform1i(carve.at('uA'), from);
      gl.uniform1i(carve.at('uB'), to);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(set.program);
      if (progress) {
        // Where the blue piece is in both figures, and how large: read from what was just drawn.
        const cells = new Uint8Array(columns * rows * 4);
        gl.readPixels(0, 0, columns, rows, gl.RGBA, gl.UNSIGNED_BYTE, cells);
        const [old, next] = [findBlue(cells, 1, columns), findBlue(cells, 3, columns)];
        gl.uniform3fv(set.at('uP'), old || next || [0, 0, 1]);
        gl.uniform3fv(set.at('uQ'), next || old || [0, 0, 1]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(set.at('uN'), columns, rows);
      gl.uniform2f(set.at('uPt'), pointer[0]!, pointer[1]!);
      gl.uniform1f(set.at('uC'), cell);
      gl.uniform1f(set.at('uW'), +wide);
      gl.uniform1f(set.at('uK'), progress);
      gl.uniform1f(
        set.at('uF'),
        (scene.from < 0 ? 0 : 1 - scene.progress) + (scene.to < 0 ? 0 : scene.progress),
      );
      gl.uniform1f(set.at('uT'), time);
      gl.uniform1f(set.at('uIn'), opening);
      gl.uniform3fv(set.at('uInk'), ink);
      gl.uniform3fv(set.at('uBlue'), scene.blue);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (reported !== scene.seat) {
        // Reading a pixel waits for the drawing, which the first time includes compiling the shaders.
        if (reported < 0) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        desk.postMessage((reported = scene.seat));
      }
      if (!still) wake();
    };
    wake = () => {
      if (scene?.shown) frame ||= requestAnimationFrame(draw);
    };
    wake();
  };

  desk.onmessage = ({ data }) => {
    if ('vert' in data) return start(data);
    scene = data;
    wake();
  };
}

/** Puts the figures on the canvas and returns the function that tells it what to show. */
export function plinth(canvas: HTMLCanvasElement, drawn: (seat: number) => void) {
  const texts = { vert: VERT, carve: CARVE, set: SET };
  if ('transferControlToOffscreen' in canvas) {
    const code = new Blob([`(${chisel})(self)`], { type: 'text/javascript' });
    const worker = new Worker(URL.createObjectURL(code));
    worker.onmessage = (e) => drawn(e.data);
    const offscreen = canvas.transferControlToOffscreen();
    worker.postMessage({ canvas: offscreen, ...texts }, [offscreen]);
    return (scene: Scene) => worker.postMessage(scene);
  }
  const desk: Desk = { onmessage: null, postMessage: drawn };
  chisel(desk);
  desk.onmessage!({ data: { canvas: canvas as unknown as OffscreenCanvas, ...texts } });
  return (scene: Scene) => desk.onmessage!({ data: scene });
}
