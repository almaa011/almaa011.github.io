// The Rev 2 power supply board in 3D. The surface is the real copper and silkscreen;
// every position below is in pixels of the 1370 x 1018 layer images, read off the silkscreen.
import {
  ACESFilmicToneMapping, BoxGeometry, BufferGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group,
  Mesh, MeshStandardMaterial, PCFShadowMap, Path, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, Shape,
  ShadowMaterial, SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer, PlaneGeometry, Color,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 1370, H = 1018, PX = 6.77; // PX: image pixels per millimetre
const X = (px: number) => (px - W / 2) / PX;
const Z = (py: number) => (py - H / 2) / PX;
type P = readonly [number, number];

const upper: P[] = [[123.5, 214], [307.5, 212], [494.5, 208.5], [678.5, 207], [864.5, 207], [1053.5, 210], [1244.5, 205]];
const lower: P[] = [[114, 515], [296, 515], [481.5, 517], [664.5, 516], [853.5, 516]];
const fuses: P[] = [[131, 47], [314, 47], [502, 46], [685, 45], [871, 45], [1058, 45], [1246, 45], [107, 682], [307, 681], [491, 681], [660, 679], [862, 679], [218, 757], [438, 773], [609, 770], [743, 768], [1048, 775]];
const diodesV: P[] = [[214, 192], [401, 189], [585, 177], [770, 203], [961, 188], [1146, 179], [1338, 216], [203, 511], [388, 506], [572, 512], [757, 514], [946, 514]];
const diodesH: P[] = [[152, 870], [346, 868], [561, 865], [794, 858]];
const testPoints: P[] = [[375, 84], [1356, 217], [1294, 325], [1356, 323], [1044, 384], [1169, 392], [991, 437], [770, 570], [926, 604], [775, 678], [868, 734], [910, 751], [968, 763], [1130, 728], [1254, 741], [1313, 745], [1127, 784], [491, 853], [780, 943]];
const resistors: P[] = [[58, 66], [235, 40], [419, 38], [610, 43], [792, 41], [980, 37], [1167, 38], [182, 669], [387, 671], [563, 669], [729, 645], [924, 645]];
const capacitors: P[] = [[44, 65], [210, 42], [395, 41], [586, 43], [765, 42], [949, 39], [1137, 42], [205, 668], [412, 670], [588, 668], [729, 687], [948, 645]];

type Look = 'metal' | 'steel' | 'black' | 'glass' | 'green' | 'red' | 'tan' | 'white';
const looks: Record<Look, [number, number, number]> = { // colour, roughness, metalness
  metal: [0xaaa69c, 0.42, 0.75],
  steel: [0xd4d6d8, 0.28, 0.9],
  black: [0x1b1b1d, 0.55, 0],
  glass: [0x8e9296, 0.3, 0.5],
  green: [0x2f8f4e, 0.5, 0],
  red: [0xc3281f, 0.45, 0],
  tan: [0xb58a63, 0.6, 0],
  white: [0xe9e9e6, 0.5, 0],
};

export function mountBoard(host: HTMLElement, surfaceUrl: string, onPick: (id: string | null) => void) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(-90, 190, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -135, right: 135, top: 110, bottom: -110, near: 40, far: 400 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.15;
  scene.add(sun);

  // Board: a slab with the four mounting holes, textured with the real layers.
  const outline = new Shape();
  outline.moveTo(0, 0).lineTo(W, 0).lineTo(W, H).lineTo(0, H).closePath();
  for (const [x, y] of [[24, 33], [1345, 33], [33, 974], [1345, 974]]) outline.holes.push(new Path().absarc(x, H - y, 10, 0, Math.PI * 2, true));
  const slab = new ExtrudeGeometry(outline, { depth: 1.6 * PX, bevelEnabled: false, curveSegments: 24 });
  const uv = slab.attributes.uv, pos = slab.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W, pos.getY(i) / H);
  slab.translate(-W / 2, -H / 2, -1.6 * PX).scale(1 / PX, 1 / PX, 1 / PX).rotateX(-Math.PI / 2);
  const face = new MeshStandardMaterial({ roughness: 0.5, metalness: 0 });
  const board = new Mesh(slab, [face, new MeshStandardMaterial({ color: 0x3f5f3a, roughness: 0.8 })]);
  board.receiveShadow = board.castShadow = true;
  scene.add(board);

  const floor = new Mesh(new PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.1 }));
  floor.position.y = -9;
  floor.receiveShadow = true;
  scene.add(floor);

  // Parts, merged into one mesh per material within each selectable group.
  const parts = new Group();
  scene.add(parts);
  const groups = new Map<string, Group>();
  const pending = new Map<string, Map<Look, BufferGeometry[]>>();
  const add = (id: string, look: Look, g: BufferGeometry, px: number, py: number, y: number) => {
    const flat = g.index ? g.toNonIndexed() : g;
    flat.deleteAttribute('uv');
    flat.translate(X(px), y, Z(py));
    if (!pending.has(id)) pending.set(id, new Map());
    const byLook = pending.get(id)!;
    if (!byLook.has(look)) byLook.set(look, []);
    byLook.get(look)!.push(flat);
  };
  // Sizes in millimetres; y0 is the height of the underside above the board.
  const box = (id: string, look: Look, px: number, py: number, w: number, h: number, d: number, y0 = 0, r = 0) =>
    add(id, look, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new BoxGeometry(w, h, d), px, py, y0 + h / 2);
  const tube = (id: string, look: Look, px: number, py: number, r: number, h: number, y0 = 0) =>
    add(id, look, new CylinderGeometry(r, r, h, 28), px, py, y0 + h / 2);

  const transformer = (id: string, px: number, py: number, w: number, d: number, h: number, pitch: number, reach: number) => {
    box(id, 'black', px, py, w - 1.6, h - 2, d - 0.8, 0.6);
    box(id, 'metal', px, py, w, h * 0.62, d - 2.6, h * 0.38, 0.7);
    for (const s of [-1, 1]) {
      box(id, 'black', px, py + s * (d / 2 - 1) * PX, 3.4, h * 0.7, 1.6, h * 0.32, 0.3);
      for (let i = 0; i < 6; i++) {
        const x = px + (i - 2.5) * pitch;
        box(id, 'steel', x, py + s * reach, 0.8, 0.35, 3.4, 0.05);
        box(id, 'steel', x, py + s * (reach - 9), 0.8, 2.2, 0.4, 0.05);
      }
    }
  };
  for (const [x, y] of [...upper, ...lower]) transformer('transformers', x, y, 20.4, 22.2, 11.5, 20.2, 88);
  transformer('thirteenth', 1057, 584, 25.6, 30.5, 13.5, 25.2, 109);

  const fuse = (px: number, py: number, turn = false) => {
    const b = (look: Look, dx: number, w: number, h: number, d: number, y0: number) =>
      turn ? box('fuses', look, px, py + dx, d, h, w, y0) : box('fuses', look, px + dx, py, w, h, d, y0);
    b('black', 0, 11.6, 1.8, 5.2, 0);
    for (const s of [-1, 1]) {
      b('black', s * 4.5 * PX, 2.6, 4.4, 5.2, 0);
      b('steel', s * 2.9 * PX, 1.6, 2.9, 2.9, 1.8);
      b('steel', s * 6.3 * PX, 1.2, 0.4, 3.2, 0);
    }
    b('white', 0, 4.4, 2.6, 2.6, 1.9);
  };
  fuses.forEach(([x, y]) => fuse(x, y));
  fuse(1332, 820, true);

  const diode = (id: string, px: number, py: number, vertical: boolean, band: number) => {
    const rod = (look: Look, r: number, len: number, off: number) => {
      const g = new CylinderGeometry(r, r, len, 20);
      if (vertical) g.rotateX(Math.PI / 2); else g.rotateZ(Math.PI / 2);
      add(id, look, g, px + (vertical ? 0 : off * PX), py + (vertical ? off * PX : 0), 1.5);
    };
    rod('steel', 0.35, 11, 0);
    rod('black', 1.35, 5, 0);
    rod('steel', 1.38, 0.8, band);
    for (const s of [-1, 1]) tube(id, 'steel', px + (vertical ? 0 : s * 36), py + (vertical ? s * 36 : 0), 0.35, 1.7);
  };
  upper.forEach((_, i) => diode('diodes', ...diodesV[i], true, -1.5));
  diodesV.slice(7).forEach(([x, y]) => diode('diodes', x, y, true, 1.5));
  diode('diodes', 1045, 729, false, 1.5);
  diodesH.forEach(([x, y]) => diode('other', x, y, false, 1.5));

  box('relay', 'black', 369.5, 948.5, 29.6, 22, 15.4, 0.3, 0.5);

  const terminal = (id: string, px: number, py: number, pins: number, w: number, d: number) => {
    box(id, 'green', px, py, w, 3, d);
    for (const s of [-1, 1]) {
      box(id, 'green', px, py + s * (d / 2 - 0.5) * PX, w, 11, 1);
      box(id, 'green', px + s * (w / 2 - 0.5) * PX, py, 1, 11, d);
    }
    for (let i = 0; i < pins; i++) box(id, 'steel', px + (i - (pins - 1) / 2) * 34, py, 1, 6, 1, 3);
  };
  for (const [x, y] of [[1212, 822], [1216, 899], [1216, 975]]) terminal('terminals', x, y, 3, 17.2, 8.6);
  // Nine pins at 3.5 mm.
  for (const y of [862, 929]) {
    box('other', 'green', 1007, y, 32.8, 3, 7.1);
    for (const s of [-1, 1]) {
      box('other', 'green', 1007, y + s * 3.05 * PX, 32.8, 9, 1);
      box('other', 'green', 1007 + s * 15.9 * PX, y, 1, 9, 7.1);
    }
    for (let i = 0; i < 9; i++) box('other', 'steel', 1007 + (i - 4) * 23.6, y, 0.9, 5, 0.9, 3);
  }

  // Bluetooth socket: a black strip with six holes, drawn as a rim and a recessed floor.
  box('bluetooth', 'black', 804, 906, 15.4, 7.6, 2.5);
  for (const s of [-1, 1]) box('bluetooth', 'black', 804, 906 + s * 1 * PX, 15.4, 0.9, 0.55, 7.6);
  for (let i = 0; i <= 6; i++) box('bluetooth', 'black', 804 + (i - 3) * 17.2, 906, 0.7, 0.9, 2.5, 7.6);
  for (let i = 0; i < 6; i++) box('bluetooth', 'glass', 804 + (i - 2.5) * 17.2, 906, 0.9, 0.1, 0.9, 7.6);

  // USB socket, opening towards the board edge.
  for (const y0 of [0.4, 6.4]) box('usb', 'steel', 1347, 541, 14, 0.6, 13, y0);
  for (const s of [-1, 1]) box('usb', 'steel', 1347, 541 + s * 6.2 * PX, 14, 6.4, 0.6, 0.5);
  box('usb', 'steel', 1302, 541, 0.8, 6.4, 12.6, 0.5);
  box('usb', 'white', 1347, 541, 12, 1.6, 10.6, 3.8);
  for (let i = 0; i < 4; i++) box('usb', 'steel', 1298, 517 + i * 16, 3, 0.4, 1.2, 0.05);

  // Programming header: a shrouded 2 x 5.
  box('jtag', 'black', 1341, 408, 5.6, 1.2, 12.6);
  for (const s of [-1, 1]) {
    box('jtag', 'black', 1341 + s * 2.5 * PX, 408, 0.6, 5, 12.6);
    box('jtag', 'black', 1341, 408 + s * 6 * PX, 5.6, 5, 0.6);
    for (let i = 0; i < 5; i++) box('jtag', 'steel', 1341 + s * 0.64 * PX, 408 + (i - 2) * 8.6, 0.4, 3, 0.4, 1.2);
  }

  box('clock', 'black', 1245, 655, 4.8, 0.7, 12);
  box('clock', 'steel', 1245, 655, 4.2, 3.4, 10.6, 0.7, 1.5);

  for (const [x, y, r, h] of [[1317, 657, 4.8, 10], [1192, 742, 2.5, 5.4]]) {
    box('other', 'black', x, y, r * 2.1, 1, r * 2.1);
    tube('other', 'steel', x, y, r, h, 1);
  }
  for (const y of [534, 579]) {
    box('other', 'white', 1238, y, 6, 2.4, 6, 0, 0.3);
    tube('other', 'black', 1238, y, 1.6, 1, 2.4);
  }
  box('other', 'black', 1174, 470, 5, 1.6, 4);
  box('other', 'black', 1345, 741, 2.5, 2.5, 7.6);
  for (let i = -1; i < 2; i++) box('other', 'steel', 1345, 741 + i * 17.2, 0.6, 8, 0.6, 0.5);
  for (const [x, y] of testPoints) {
    tube('other', 'red', x, y, 1.1, 1.4);
    add('other', 'steel', new TorusGeometry(1.1, 0.25, 8, 20), x, y, 2.2);
  }
  for (const [x, y] of resistors) box('other', 'black', x, y, 0.9, 0.5, 1.6);
  for (const [x, y] of capacitors) box('other', 'tan', x, y, 0.8, 0.8, 1.6);
  box('other', 'tan', 1195, 659, 2.5, 1.6, 3.2);
  for (const [x, y] of [[1252, 457], [1252, 471], [1243, 486], [1276, 505]]) box('other', 'white', x, y, 1.6, 0.6, 0.9);

  for (const [id, byLook] of pending) {
    const group = new Group();
    group.name = id;
    for (const [look, list] of byLook) {
      const [color, roughness, metalness] = looks[look];
      const mesh = new Mesh(mergeGeometries(list), new MeshStandardMaterial({ color, roughness, metalness }));
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    groups.set(id, group);
    parts.add(group);
  }

  // Camera
  const camera = new PerspectiveCamera(28, 3 / 2, 10, 1500);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !still;
  controls.dampingFactor = 0.07;
  controls.enableZoom = controls.enablePan = false;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = 1.42;
  controls.rotateSpeed = 0.75;
  canvas.style.touchAction = 'pan-y'; // sideways turns the board, up and down still scrolls the page

  type View = { target: Vector3; distance: number; azimuth: number; polar: number };
  const home: View = { target: new Vector3(2, 0, 18), distance: 372, azimuth: -0.5, polar: 0.84 };
  const at = (px: number, py: number, distance: number, azimuth = -0.5, polar = 0.85): View => ({ target: new Vector3(X(px), 4, Z(py)), distance, azimuth, polar });
  const views: Record<string, View> = {
    transformers: at(660, 430, 375),
    thirteenth: at(1057, 584, 210),
    fuses: at(700, 560, 395, -0.3, 0.6),
    diodes: at(700, 545, 395, -0.12, 0.2),
    relay: at(369, 930, 220, -0.4, 0.95),
    terminals: at(1190, 890, 200, 0.45, 0.9),
    usb: at(1300, 541, 190, 0.8, 0.95),
    bluetooth: at(804, 890, 180, 0.3, 0.8),
    jtag: at(1300, 430, 180, 0.6, 0.8),
    clock: at(1230, 640, 170, 0.5, 0.8),
  };
  const place = (v: View) => {
    controls.target.copy(v.target);
    camera.position.setFromSphericalCoords(v.distance, v.polar, v.azimuth).add(v.target);
    camera.lookAt(v.target);
  };
  const current = (): View => ({ target: controls.target.clone(), distance: controls.getDistance(), azimuth: controls.getAzimuthalAngle(), polar: controls.getPolarAngle() });
  let flight: { from: View; to: View; start: number } | null = null;
  const fly = (to: View) => {
    if (still) { place(to); return; }
    const from = current();
    const turn = Math.PI * 2;
    from.azimuth = to.azimuth + ((((from.azimuth - to.azimuth) % turn) + turn * 1.5) % turn) - Math.PI; // the short way round
    flight = { from, to, start: performance.now() };
  };

  // Selection
  let selected: string | null = null;
  const glow = new Color(0xe2742f);
  const paint = () => {
    for (const [id, group] of groups) for (const mesh of group.children as Mesh<BufferGeometry, MeshStandardMaterial>[]) {
      const on = id === selected;
      mesh.material.color.setHex(mesh.userData.color);
      if (on) mesh.material.color.lerp(glow, 0.85);
      else if (selected) mesh.material.color.multiplyScalar(0.45);
      mesh.material.metalness = on ? 0 : mesh.userData.metalness;
      mesh.material.emissive.copy(glow).multiplyScalar(on ? 0.22 : 0);
    }
    face.color.setScalar(selected ? 0.6 : 1);
  };
  for (const group of groups.values()) for (const mesh of group.children as Mesh<BufferGeometry, MeshStandardMaterial>[]) Object.assign(mesh.userData, { color: mesh.material.color.getHex(), metalness: mesh.material.metalness });
  const select = (id: string | null) => {
    selected = id;
    paint();
    fly(id ? views[id] : home);
    wake();
  };

  const ray = new Raycaster();
  const hit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const found = ray.intersectObjects([parts, board], true)[0]?.object;
    const id = found?.parent?.name;
    return id && id in views ? id : null;
  };
  let down: [number, number] | null = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; flight = null; wake(); });
  canvas.addEventListener('pointerup', (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) {
      const id = hit(e);
      if (id) onPick(id);
    }
    down = null;
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointermove', (e) => { if (!down && e.pointerType === 'mouse') canvas.style.cursor = hit(e) ? 'pointer' : 'grab'; });
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D model of the power supply board. Use the arrow keys to turn it.');
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!step) return;
    e.preventDefault();
    const v = flight ? flight.to : current();
    fly({ ...v, azimuth: v.azimuth + step[0], polar: Math.min(1.42, Math.max(0.12, v.polar + step[1])) });
    wake();
  });

  // Draw only while something is moving.
  let frame = 0, idle = 0;
  const draw = () => {
    frame = 0;
    if (flight) {
      const t = Math.min(1, (performance.now() - flight.start) / 900);
      const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const { from, to } = flight;
      const mix = (a: number, b: number) => a + (b - a) * k;
      place({ target: from.target.clone().lerp(to.target, k), distance: mix(from.distance, to.distance), azimuth: mix(from.azimuth, to.azimuth), polar: mix(from.polar, to.polar) });
      if (t === 1) flight = null;
      idle = 0;
    } else if (controls.update()) idle = 0;
    renderer.render(scene, camera);
    if (down || flight || idle++ < 3) frame ||= requestAnimationFrame(draw);
  };
  const wake = () => { idle = 0; frame ||= requestAnimationFrame(draw); };
  controls.addEventListener('change', wake);
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    camera.aspect = w / h;
    // Below 3:2 keep the full width of the board in view, as on phones.
    camera.fov = (Math.atan(Math.tan((14 * Math.PI) / 180) * Math.max(1, 1.5 / camera.aspect)) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    wake();
  }).observe(host);

  place(home);
  return new Promise<{ select: typeof select }>((resolve, reject) => {
    new TextureLoader().load(surfaceUrl, (map) => {
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      face.map = map;
      face.needsUpdate = true;
      host.append(canvas);
      wake();
      resolve({ select });
    }, undefined, reject);
  });
}
