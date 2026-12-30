import * as T from 'three';

// Small local material swatches. Re-entering a kitchen must not rearrange
// the grain, pores, or blisters. No canvas is touched in the render loop.
export function foodMap(w, h, paint) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let seed = 3167;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function dab(x, y, rx, ry, angle, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  paint(ctx, rnd, dab);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Local contact occlusion survives the low preset without a shadow map.
export function contacts(h, parent, count, opacity) {
  const disc = new T.RingGeometry(0, 1, 16, 3).rotateX(-Math.PI / 2);
  const color = new T.BufferAttribute(new Float32Array(disc.attributes.position.count * 4), 4);
  for (let i = 0; i < color.count; i++) {
    color.setXYZW(i, .11, .038, .012, [1, .84, .34, 0][Math.floor(i / 17)]);
  }
  disc.setAttribute('color', color);
  const shade = h.instances(disc, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, opacity
  }), count, parent);
  shade.castShadow = shade.receiveShadow = false;
  shade.renderOrder = -2;
  return shade;
}

// The game updates heatPoint between input events. Sample it only when the
// cookware is actually drawn. This hook owns no clock or animation frame.
export function heatView(surface, warm) {
  let stage, previous = -1;
  surface.onBeforeRender = () => {
    if (!stage || !stage.heating || previous === stage.heatPoint) return;
    previous = stage.heatPoint;
    warm(previous);
  };
  return (st, food) => {
    stage = st.kind === 'heat' ? st : null;
    previous = stage ? stage.heatPoint : food.cooked ? food.heat : 0;
    warm(previous);
  };
}
