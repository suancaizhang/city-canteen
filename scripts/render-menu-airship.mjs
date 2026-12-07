// Bake the homepage airship at authoring time so opening the menu needs no WebGL context.
// PLAYWRIGHT_MODULE and CHROMIUM_PATH can point to an existing local browser installation.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

function paintAirship(T) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(320, 208);
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2.75, 2.75, 1.79, -1.79, 0.1, 25);
  camera.position.set(2, 1.25, 8);
  camera.lookAt(0, -0.25, 0);
  const sun = new T.DirectionalLight(0xffedcb, 2);
  sun.position.set(-3, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfff6da, 0x796756, 1.8));

  function solid(geometry, tint, x, y, z) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: tint, roughness: 1 }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }
  function ellipsoid(tint, x, y, z, rx, ry, rz) {
    const mesh = solid(new T.SphereGeometry(1, 24, 16), tint, x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }
  function cable(a, b, radius) {
    const from = new T.Vector3(...a), to = new T.Vector3(...b);
    const direction = to.clone().sub(from);
    const middle = from.addScaledVector(direction, 0.5);
    const tube = solid(new T.CylinderGeometry(radius, radius, direction.length(), 6), 0x513d33, middle.x, middle.y, middle.z);
    tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  }

  const balloon = new T.Mesh(new T.SphereGeometry(1, 64, 32), new T.ShaderMaterial({
    vertexShader: `
      varying vec3 local;
      void main() {
        local = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 local;
      void main() {
        float gore = (acos(clamp(local.x, -1., 1.)) / 3.14159) * 10.;
        vec3 cloth = mix(vec3(.73,.40,.18), vec3(.90,.76,.48), mod(floor(gore),2.));
        float seam = smoothstep(0., .055, min(fract(gore), 1.-fract(gore)));
        float diffuse = dot(normalize(local / vec3(1.95,.85,.8)), normalize(vec3(-.45,.8,.65)));
        float shade = .47 + .30 * smoothstep(-.22,-.10,diffuse) + .24 * smoothstep(.48,.62,diffuse);
        gl_FragColor = vec4(cloth * mix(.55,1.,seam) * shade, 1.);
        #include <colorspace_fragment>
      }`
  }));
  balloon.scale.set(1.95, .85, .8);
  balloon.position.y = .32;
  scene.add(balloon);
  const topFin = ellipsoid(0x526d66, 1.65, .68, 0, .48, .11, .07);
  topFin.rotation.z = .7;
  const nearFin = ellipsoid(0x4f7069, 1.65, .21, .32, .46, .07, .27);
  nearFin.rotation.y = -.6;
  for (const sign of [-1, 1]) {
    for (const z of [-.29, .29]) cable([sign*1.04,-.27,z*2], [sign*.48,-.97,z], .022);
  }
  ellipsoid(0x89522f, 0, -1.07, 0, .74, .24, .34);
  solid(new T.BoxGeometry(.96,.17,.53), 0xd09e64, -.02,-.96,.03);
  for (const x of [-.37,-.02,.33]) solid(new T.BoxGeometry(.14,.1,.03), 0x325952,x,-.93,.305);
  cable([.46,-1.02,0],[.94,-1.02,0],.035);
  const propeller = ellipsoid(0x684636,.94,-1.02,0,.055,.30,.07);
  propeller.rotation.x = .36;
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL('image/webp', .94);
  renderer.dispose();
  return png.split(',')[1];
}

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
try {
  const bundle = await build({
    stdin: { contents: "import * as T from 'three-compat';window.bake=() => (" + paintAirship.toString() + ")(T)", resolveDir: process.cwd() },
    format: 'iife', bundle: true, write: false
  });
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const bytes = await page.evaluate(() => window.bake());
  await writeFile(new URL('../src/menu-airship.webp', import.meta.url), Buffer.from(bytes, 'base64'));
} finally {
  await browser.close();
}
