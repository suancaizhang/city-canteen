import * as T from 'three';

export function seeded(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

export function canvasMap(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'), size);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// A fine layer of pores under the larger blisters sculpted into the surface.
// Leave the ground white so the same relief can be tinted at different heats.
export function toastMap(seed, strength = 1) {
  return canvasMap(256, (g, w) => {
    const rnd = seeded(seed);
    g.fillStyle = '#fffefb';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1180; i++) {
      const x = rnd() * w, y = rnd() * w;
      const r = .38 + 3.6 * rnd() ** 5;
      const a = rnd() * Math.PI;
      g.beginPath();
      g.ellipse(x, y, r, r * (.48 + rnd() * .56), a, 0, 6.284);
      g.globalAlpha = strength * (.06 + .34 * rnd() ** 2);
      g.fillStyle = i % 4 ? '#b06426' : '#672405';
      g.fill();
      if (r > 2) {
        g.beginPath();
        g.arc(x, y, r * .84, a, a + 2.6);
        g.strokeStyle = '#923808';
        g.lineWidth = .82;
        g.stroke();
      }
    }
  });
}

// Painted bands follow the turned rim. Keep the food well flat up to r=1.04.
export function platter(h, top, band, inlay = false) {
  const rows = [[0,0],[.69,0],[.718,.036],[.817,top*.55],[1.071,top-.105],
    [1.207,top-.007],[1.237,top+.069],[1.226,top+.094],[1.19,top+.098],
    [1.166,top+.087],[1.126,top+.068],[1.09,top+.044],[1.076,top+.035],
    [1.061,top+.019],[1.04,top],[.9,top],[.6,top],[0,top]];
  const slices = inlay ? 96 : 64;
  const geo = new T.LatheGeometry(rows.map(([x,y]) => new T.Vector2(x,y)), slices);
  const colors = [], rim = new T.Color(band), porcelain = new T.Color(h.cream);
  const tint = new T.Color();
  for (let i = 0; i <= slices; i++) {
    for (let j = 0; j < rows.length; j++) {
      tint.copy(porcelain);
      if (j === 6 || j === 7 || j === 8 || j === 12) tint.copy(rim);
      if (inlay && j > 8 && j < 12 && Math.abs(j-10) + Math.abs(i%6-3) < 2) {
        tint.set(i % 6 === 3 && j === 10 ? '#e5aa4c' : band);
      }
      if (j >= 14) tint.multiplyScalar([.91,.82,.65,.52][j - 14]);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const material = new T.MeshStandardMaterial({roughness:.39, vertexColors:true});
  return h.mesh(geo, material, 0, 0, 0, h.bowl, false);
}

// Soft occlusion under food when the mobile renderer has disabled shadows.
export function contact(h, parent, count, opacity = .42) {
  const geo = new T.CircleGeometry(1, 22).rotateX(-Math.PI/2);
  const colors = new Float32Array(geo.attributes.position.count * 4).fill(1);
  for (let i = 7; i < colors.length; i += 4) colors[i] = 0;
  geo.setAttribute('color', new T.BufferAttribute(colors, 4));
  const material = new T.MeshBasicMaterial({color:'#512109', transparent:true,
    depthWrite:false, vertexColors:true, opacity});
  const pads = h.instances(geo, material, count, parent);
  pads.receiveShadow = pads.castShadow = false;
  return pads;
}

// The host only synchronises dishes at the start and end of a heat gesture.
// Read its existing timer on a visible mesh and upload at most 32 colour steps.
export function ovenHeat(mesh, tint) {
  let stage, last = -1;
  function apply(value) {
    const step = Math.min(32, Math.round(value * 42));
    if (last === step) return;
    last = step;
    tint(step / 32);
  }
  mesh.onBeforeRender = () => {
    if (stage && stage.heating) apply(stage.heatPoint);
  };
  return (food, st) => {
    stage = st;
    apply(food.cooked ? 1 : st.heatPoint || 0);
  };
}
