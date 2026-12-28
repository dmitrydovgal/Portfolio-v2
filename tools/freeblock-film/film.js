// The 3D stage of the FreeBlock site as one small module for its case page.
// The film is a function of `u` (see src/gl/journey.js of freeblock-redesign): the same u always gives the same picture.
import { Stage } from 'freeblock/gl/stage.js';
import { Blocks } from 'freeblock/gl/blocks.js';
import { createForms } from 'freeblock/gl/forms.js';
import { Journey } from 'freeblock/gl/journey.js';

const LAST = 40;
const breathe = () => new Promise((r) => setTimeout(r));

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{lite?: boolean, shapes: string[], later?: string[], band?: [number, number]}} options
 *   shapes: built before the first frame; later: built right after it; band: the free part of a portrait screen, from the top
 */
export async function createFilm(canvas, { lite = false, shapes, later = [], band = [0.13, 0.7] }) {
  const [count, texW] = lite ? [64 * 72, 64] : [128 * 72, 128];
  const stage = new Stage(canvas, { mobile: lite });
  if (!stage.renderer.extensions.has('EXT_color_buffer_float')) throw new Error('float render targets are not supported');
  const blocks = new Blocks(count, texW, { shadowTaps: lite ? 5 : 10 });
  stage.setBlocks(blocks);
  const forms = createForms({ count, texW, lite }), journey = new Journey(stage, blocks, forms);
  const bands = Object.fromEntries(Array.from({ length: LAST }, (_, i) => [i, band]));

  // One level down when frames come late: [pixel ratio cap, ambient occlusion]
  const LEVELS = lite ? [[1.7, 0], [1.3, 0], [1, 0], [0.8, 0]] : [[1.5, 1], [1.2, 1], [1, 1], [1, 0], [0.8, 0]];
  let level = 0, w = 2, h = 2;
  const fit = () => {
    stage.useAO = !!LEVELS[level][1];
    stage.resize(w, h, Math.min(devicePixelRatio || 1, LEVELS[level][0], Math.sqrt((lite ? 1.6e6 : 4.2e6) / (w * h))));
    journey.resize(w / h, w < h ? bands : null);
  };
  const film = {
    resize(W, H) { if (W === w && H === h) return; w = W; h = H; fit(); },
    draw(u, time, pointer) { journey.update(u, time, pointer); stage.render(time); },
    /** Returns false when there is nothing left to save. */
    cheaper() { if (level + 1 >= LEVELS.length) return false; level++; fit(); return true; },
    get world() { return journey.world; },
  };

  film.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  await Promise.all([stage.warm(), forms.build(shapes)]);
  await blocks.prime(stage.renderer, forms.get(shapes[0]));
  const upload = (n) => stage.renderer.initTexture(forms.get(n).texture);
  shapes.forEach(upload);
  film.rest = (async () => { for (const n of later) { await forms.build([n]); upload(n); await breathe(); } })();
  return film;
}
