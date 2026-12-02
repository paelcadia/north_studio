// A small wooden pier studio surrounded by a gently animated teal ocean.
// All meshes live in a hideable theme group; no character or navigation data is touched.
import * as THREE from 'three';
import { PRO, HQ } from '../../core/env.js';
import { GY, potPlant } from '../terrace.js';
import { REACH } from '../layout.js';
import { addBeanBag, addStringLights } from './garden.js';

const wood = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
function skyTexture(top, middle, horizon) {
  const canvas = document.createElement('canvas'); canvas.width = 8; canvas.height = 256;
  const g = canvas.getContext('2d'), gradient = g.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, top); gradient.addColorStop(0.62, middle); gradient.addColorStop(1, horizon);
  g.fillStyle = gradient; g.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

function lantern(group, x, y, z, lights) {
  const frameMat = wood('#6F4E37'), glowMat = new THREE.MeshBasicMaterial({ color: '#FFB703' });
  const holder = new THREE.Group(); holder.position.set(x, y, z); group.add(holder);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 0.28), new THREE.MeshBasicMaterial({ color: '#FB8500', transparent: true, opacity: 0.52 }));
  glass.position.y = 0.22; holder.add(glass);
  for (const [px, pz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), frameMat); post.position.set(px, 0.21, pz); holder.add(post);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 4), frameMat); cap.position.y = 0.48; cap.rotation.y = Math.PI / 4; holder.add(cap);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat); flame.position.y = 0.22; holder.add(flame);
  const light = new THREE.PointLight('#FFB703', 1.4, 9, 1.7); light.position.set(x, y + 0.28, z); group.add(light); lights.push(light);
}

function createOcean(group) {
  const segments = 96, geometry = new THREE.PlaneGeometry(360, 360, segments, segments);
  const positions = geometry.attributes.position, rest = positions.array.slice(), colors = [];
  const deep = new THREE.Color('#143642'), mid = new THREE.Color('#1D4E68'), shallows = new THREE.Color('#468FAF');
  for (let i = 0; i < positions.count; i++) {
    const x = rest[i * 3], z = rest[i * 3 + 1];
    const shoreBlend = THREE.MathUtils.smoothstep(z, -40, 120);
    const c = shoreBlend < 0.5 ? deep.clone().lerp(mid, shoreBlend * 2) : mid.clone().lerp(shallows, (shoreBlend - 0.5) * 2);
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const water = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.18, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2; water.position.y = GY - 0.15; water.receiveShadow = true; group.add(water);
  return { geometry, positions, rest };
}

function makeBoat(group, x, z, y) {
  const boat = new THREE.Group(); boat.position.set(x, y, z); group.add(boat);
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.15, -2.3); hullShape.quadraticCurveTo(-1.15, -1.5, -1.2, 0.8);
  hullShape.lineTo(-0.7, 2.0); hullShape.quadraticCurveTo(0, 2.45, 0.7, 2.0);
  hullShape.lineTo(1.2, 0.8); hullShape.quadraticCurveTo(1.15, -1.5, 0.15, -2.3); hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.36, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.08, bevelThickness: 0.06 });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, wood('#9C6644')); hull.castShadow = true; boat.add(hull);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.32), wood('#B08968'));
  seat.position.set(0, 0.31, 0); boat.add(seat);
  const seat2 = seat.clone(); seat2.position.z = -1.05; boat.add(seat2);
  const tie = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.26, -1.8), new THREE.Vector3(-0.9, 0.12, -2.5), new THREE.Vector3(-2.4, -0.3, -1.1),
  ]), 18, 0.025, 5, false), wood('#D6C2A1'));
  boat.add(tie);
  return boat;
}

function cabinDetails(group) {
  const beam = wood('#582F0E'), beamAlt = wood('#6F4518'), post = wood('#3D2314'), roof = wood('#263238');
  const logRun = (axis, fixed, from, to, y, gaps = []) => {
    const intervals = []; let cursor = from;
    for (const [a, b] of gaps.sort((x, z) => x[0] - z[0])) { if (a > cursor) intervals.push([cursor, a]); cursor = Math.max(cursor, b); }
    if (cursor < to) intervals.push([cursor, to]);
    for (const [a, b] of intervals) if (b - a > 0.05) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? b - a : 0.22, 0.22, axis === 'x' ? 0.22 : b - a), ((Math.round(y * 5) + Math.round(a)) & 1) ? beam : beamAlt);
      mesh.position.set(axis === 'x' ? (a + b) / 2 : fixed, y, axis === 'x' ? fixed : (a + b) / 2); mesh.castShadow = true; group.add(mesh);
    }
  };
  // Horizontal log courses overlay existing wall faces. Window spans remain open; desks and walkable geometry stay intact.
  const backMin = PRO ? -8 : -8, backMax = PRO ? 14.3 : 8;
  const backWindows = PRO ? [[-6.65, -3.95], [7.0, 8.4], [12.0, 13.1]] : [[-1.35, 3.15]];
  for (let y = 0.16; y < 4.05; y += 0.27) logRun('x', PRO ? -7.94 : -5.94, backMin, backMax, y, y > 1.05 && y < 3.0 ? backWindows : []);
  const leftMin = PRO ? -8.1 : -6.15, leftMax = PRO && HQ ? 26.2 : (PRO ? 9.3 : 6.15);
  const leftWindows = PRO ? [[-6.8, -5.0], [6.6, 8.2], ...(HQ ? [[11.6, 13.2], [16.0, 17.6], [19.8, 21.4], [23.6, 25.2]] : [])] : [];
  for (let y = 0.16; y < 4.05; y += 0.27) logRun('z', PRO ? -7.94 : -7.94, leftMin, leftMax, y, y > 1.05 && y < 3.0 ? leftWindows : []);
  const corners = PRO ? [[-7.94, -7.94, 0.4], [14.1, -7.94, 0.4], [-7.94, 9.1, 0.4], ...(HQ ? [[-7.94, 26, 0.4]] : [])] : [[-7.94, -5.94, 0.4], [7.94, -5.94, 0.4], [-7.94, 6.0, 0.4]];
  for (const [x, z, size] of corners) { const p = new THREE.Mesh(new THREE.BoxGeometry(size, 4.15, size), post); p.position.set(x, 2.05, z); p.castShadow = true; group.add(p); }
  const trimBack = new THREE.Mesh(new THREE.BoxGeometry(backMax - backMin + 0.5, 0.22, 0.42), roof); trimBack.position.set((backMin + backMax) / 2, 4.23, PRO ? -8.08 : -6.08); group.add(trimBack);
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, leftMax - leftMin + 0.5), roof); trimLeft.position.set(-8.08, 4.23, (leftMin + leftMax) / 2); group.add(trimLeft);

  const signCanvas = document.createElement('canvas'); signCanvas.width = 768; signCanvas.height = 160;
  const ctx = signCanvas.getContext('2d'); ctx.fillStyle = '#3D2314'; ctx.fillRect(0, 0, 768, 160); ctx.fillStyle = '#FFE5B4'; ctx.font = 'bold 72px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NORTH STUDIO', 384, 82);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 0.16), wood('#6F4518')); sign.position.set(PRO ? 3 : 0.9, 3.65, PRO ? -7.78 : -5.78); group.add(sign);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.52), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas) })); face.position.set(sign.position.x, sign.position.y, sign.position.z + 0.09); group.add(face);
  addStringLights(group, PRO ? -7.72 : -5.72);
}

function makeLighthouse(group, x, z, y, beamLights) {
  const tower = new THREE.Group(); tower.position.set(x, y, z); group.add(tower);
  const stone = wood('#EDE0D4'), dark = wood('#263238');
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 5.4, 12), stone); base.position.y = 2.7; tower.add(base);
  for (let yy = 0.8; yy < 5; yy += 1.25) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.71 - yy * 0.035, 0.055, 6, 16), dark); band.rotation.x = Math.PI / 2; band.position.y = yy; tower.add(band); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.25, 12), dark); top.position.y = 5.45; tower.add(top);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 12), new THREE.MeshBasicMaterial({ color: '#FFB703', transparent: true, opacity: 0.75 })); lamp.position.y = 5.92; tower.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.67, 0.65, 12), wood('#3D2314')); roof.position.y = 6.62; tower.add(roof);
  const target = new THREE.Object3D(); target.position.set(x + 8, y + 5.8, z); group.add(target);
  const spot = new THREE.SpotLight('#FFB703', 3.2, 48, Math.PI / 10, 0.45, 1.2); spot.position.set(x, y + 5.9, z); spot.target = target; group.add(spot); beamLights.push({ spot, target, x, y, z });
}

export function buildSeaside(group) {
  const bounds = REACH(), centerX = (bounds.x0 + bounds.x1) / 2;
  const pierStart = bounds.z1 + 0.6, pierEnd = pierStart + 34, pierY = GY + 0.23;
  const ocean = createOcean(group), lights = [];
  const lighthouseBeams = [];
  const reflections = [];
  const sky = skyTexture('#2B2D42', '#4A5759', '#C28B65');
  const nightSky = skyTexture('#202236', '#2B2D42', '#4A5759');

  // Planked walkway and its pilings sit beyond the terrace edge, continuing the existing pier line.
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.38, 35), wood('#9C6644'));
  deck.position.set(centerX, pierY, pierStart + 17.5); deck.receiveShadow = true; group.add(deck);
  const plankMats = [wood('#9C6644'), wood('#B08968')];
  for (let i = 0; i < 34; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(7.95, 0.075, 0.92), plankMats[i % 2]);
    plank.position.set(centerX, pierY + 0.22, pierStart + 0.6 + i); plank.receiveShadow = true; group.add(plank);
  }
  const pilingMat = wood('#604834');
  for (const x of [centerX - 3.65, centerX + 3.65]) for (let z = pierStart + 1; z <= pierEnd; z += 5.5) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, 2.2, 9), pilingMat);
    piling.position.set(x, GY - 0.32, z); piling.castShadow = true; group.add(piling);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.32, 8), wood('#D6C2A1'));
    bollard.position.set(x, pierY + 0.49, z); group.add(bollard);
  }

  // Thin moving-looking foam lines trace the water where it meets the pier.
  for (const side of [-1, 1]) {
    const points = [];
    for (let i = 0; i <= 35; i++) points.push(new THREE.Vector3(centerX + side * (4.1 + Math.sin(i * 0.7) * 0.1), GY - 0.045, pierStart + i));
    const foam = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#D8F0E8', transparent: true, opacity: 0.68 }));
    group.add(foam);
  }

  // Small mossy rocks break the water around the studio's sides.
  const moss = [wood('#386641'), wood('#6A994E')], stone = wood('#657278');
  for (let i = 0; i < 15; i++) {
    const side = i % 2 ? -1 : 1, x = side * (Math.abs(side < 0 ? bounds.x0 : bounds.x1) + 7 + (i % 3));
    const z = bounds.z0 - 7 + (i * 11) % Math.max(12, bounds.z1 - bounds.z0 + 20);
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + (i % 3) * 0.25, 1), stone);
    rock.position.set(x, GY + 0.05, z); rock.scale.y = 0.7; group.add(rock);
    const algae = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), moss[i % 2]);
    algae.position.set(x + 0.15, GY + 0.55, z + 0.1); algae.scale.set(1.2, 0.45, 0.9); group.add(algae);
  }

  // A side branch of the pier reaches a separate rocky islet and lighthouse.
  const islandX = bounds.x1 + 33, islandZ = pierEnd - 6;
  const bridgeLen = islandX - centerX - 5;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.25, 2.4), wood('#7F4F24'));
  bridge.position.set((centerX + islandX) / 2, pierY, islandZ); group.add(bridge);
  for (let i = 0; i < Math.floor(bridgeLen / 0.9); i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 2.35), wood(i % 2 ? '#936639' : '#7F4F24'));
    plank.position.set(centerX + 2.7 + i * 0.9, pierY + 0.16, islandZ); group.add(plank);
  }
  for (const side of [-1, 1]) {
    for (let x = centerX + 2; x <= islandX - 2; x += 3.2) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 7), wood('#604834')); post.position.set(x, pierY + 0.52, islandZ + side * 1.2); group.add(post);
    }
    const ropeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(centerX + 2, pierY + 0.9, islandZ + side * 1.2), new THREE.Vector3((centerX + islandX) / 2, pierY + 0.62, islandZ + side * 1.2), new THREE.Vector3(islandX - 2, pierY + 0.9, islandZ + side * 1.2)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 36, 0.045, 6, false), wood('#D6C2A1')));
  }
  for (let i = 0; i < 13; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5 + (i % 3) * 0.35, 1), stone);
    const a = i / 13 * Math.PI * 2; rock.position.set(islandX + Math.cos(a) * 4.4, GY + 0.45, islandZ + Math.sin(a) * 3.6); rock.scale.y = 0.75; group.add(rock);
    const mossCap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), moss[i % moss.length]); mossCap.position.set(rock.position.x, GY + 1.25, rock.position.z); mossCap.scale.set(1.3, 0.38, 1); group.add(mossCap);
  }
  const islet = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 4.5, 0.65, 18), wood('#386641')); islet.position.set(islandX, GY + 0.35, islandZ); group.add(islet);
  makeLighthouse(group, islandX, islandZ, GY + 0.65, lighthouseBeams);

  const boat = makeBoat(group, centerX + 6.4, pierEnd - 5.2, GY - 0.38);
  lantern(group, centerX + 3.6, pierY + 0.5, pierEnd - 1.4, lights);
  // Warm cabin lanterns sit against the perimeter; they light the room without moving furniture.
  const roomLanterns = PRO
    ? [[-7.0, -6.8], [13.3, -6.8], [-7.0, HQ ? 24.5 : 7.5], [13.3, HQ ? 24.5 : 7.5]]
    : [[-7.0, -5.1], [7.0, -5.1], [-7.0, 5.0], [7.0, 5.0]];
  for (const [x, z] of roomLanterns) lantern(group, x, 2.0, z, lights);
  lantern(group, centerX - 3.6, pierY + 0.5, pierStart + 2, lights);
  for (let i = 0; i < 18; i++) {
    const shimmer = new THREE.Mesh(new THREE.PlaneGeometry(0.12 + (i % 4) * 0.07, 0.6 + (i % 5) * 0.28), new THREE.MeshBasicMaterial({ color: '#FFB703', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    shimmer.rotation.x = -Math.PI / 2; shimmer.position.set(centerX + Math.sin(i * 2.1) * 1.5, GY - 0.025, pierEnd - 3 + (i % 9) * 1.15); group.add(shimmer); reflections.push(shimmer);
  }

  // Seaside lounge rug and three low bean bags are positioned at the existing lounge edge.
  const rugCenter = PRO ? [11, 2.55] : [1.75, -3.9];
  const rugCanvas = document.createElement('canvas'); rugCanvas.width = rugCanvas.height = 256;
  const rg = rugCanvas.getContext('2d'); rg.fillStyle = '#FAF3E0'; rg.fillRect(0, 0, 256, 256);
  rg.strokeStyle = 'rgba(127,79,36,.34)'; rg.lineWidth = 3;
  for (let p = -256; p < 512; p += 16) { rg.beginPath(); rg.moveTo(p, 0); rg.lineTo(p + 256, 256); rg.stroke(); rg.beginPath(); rg.moveTo(p, 256); rg.lineTo(p + 256, 0); rg.stroke(); }
  const rugTexture = new THREE.CanvasTexture(rugCanvas); rugTexture.colorSpace = THREE.SRGBColorSpace;
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTexture, roughness: 1 });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), rugMat);
  rug.rotation.x = -Math.PI / 2; rug.position.set(rugCenter[0], 0.019, rugCenter[1]); group.add(rug);
  const beanSpots = PRO ? [[13.35, 1.55], [13.35, 2.75], [13.35, 3.95], [13.35, 5.15]] : [[0.0, -5.35], [1.25, -5.35], [0.0, -4.1], [1.25, -4.1]];
  ['#E07A5F', '#84A98C', '#E9C46A', '#D4A373'].forEach((color, i) => addBeanBag(group, beanSpots[i][0], beanSpots[i][1], color));

  // Additional trailing greenery climbs the rail-side posts and studio corners.
  const vines = new THREE.Group(); group.add(vines);
  const leafMats = ['#386641', '#6A994E'].map((color) => wood(color));
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = centerX + side * 3.55, z = pierStart + 4 + i * 3.4;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 9, 7), leafMats[i % 2]);
    leaf.position.set(x, GY + 0.25 + (i % 3) * 0.18, z); leaf.scale.set(0.7, 1.25, 0.5); vines.add(leaf);
  }
  const indoorPlants = PRO
    ? [[13.45, -6.5, 0.78, 'monstera'], [-7.1, 7.5, 0.72, 'snake'], [13.45, -0.2, 0.72, 'bush'], [8.8, -7.1, 0.65, 'monstera']]
    : [[4.8, 5.1, 0.78, 'monstera'], [-7.45, -2.7, 0.72, 'snake'], [6.8, -4.5, 0.62, 'bush'], [7.25, -5.35, 0.6, 'monstera']];
  for (const [x, z, s, kind] of indoorPlants) potPlant(x, z, s, kind, 0, group);

  cabinDetails(group);

  return {
    sky, nightSky,
    night(on) { lights.forEach((light) => { light.intensity = on ? 2.1 : 1.4; }); },
    update(dt, time) {
      const attr = ocean.positions, rest = ocean.rest;
      for (let i = 0; i < attr.count; i++) {
        const x = rest[i * 3], z = rest[i * 3 + 1];
        attr.array[i * 3 + 2] = 0.055 * Math.sin(x * 0.105 + time * 0.72) * Math.cos(z * 0.082 - time * 0.48)
          + 0.025 * Math.sin((x + z) * 0.16 + time * 0.92);
      }
      attr.needsUpdate = true; ocean.geometry.computeVertexNormals();
      boat.position.y = GY - 0.38 + Math.sin(time * 1.1) * 0.06;
      boat.rotation.z = Math.sin(time * 0.7) * 0.018;
      lights.forEach((light, i) => { light.intensity += (1.55 + Math.sin(time * 2.4 + i) * 0.12 - light.intensity) * Math.min(1, dt * 2); });
      lighthouseBeams.forEach(({ spot, target, x, y, z }) => { const a = time * 0.42; target.position.set(x + Math.cos(a) * 40, y + 2.6, z + Math.sin(a) * 40); spot.intensity = 2.7 + Math.sin(time * 2) * 0.3; });
      reflections.forEach((mesh, i) => { mesh.material.opacity = 0.12 + (0.5 + 0.5 * Math.sin(time * 2.1 + i * 1.7)) * 0.26; mesh.position.x = centerX + Math.sin(time * 0.23 + i) * 1.6; });
    },
  };
}
