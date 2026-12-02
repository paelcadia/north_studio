// Gen-Z Homey Studio decor. This backdrop group owns only visual props; desks, seats,
// navigation waypoints and the office floor plan remain in their original modules.
import * as THREE from 'three';
import { HQ, PRO } from '../../core/env.js';
import { GY, potPlant } from '../terrace.js';
import { LAY, REACH } from '../layout.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });

function addMoodboard(group, x, z) {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 384;
  const c = canvas.getContext('2d');
  c.fillStyle = '#F5EBE0'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#386641'; c.font = 'bold 42px system-ui'; c.fillText('NORTH / IDEAS', 30, 62);
  const swatches = ['#E07A5F', '#84A98C', '#E9C46A', '#BDB2FF', '#A7C957', '#FFD166'];
  swatches.forEach((color, i) => {
    const sx = 30 + (i % 3) * 230, sy = 100 + Math.floor(i / 3) * 112;
    c.fillStyle = '#FFFFFF'; c.fillRect(sx, sy, 204, 86); c.fillStyle = color; c.fillRect(sx + 12, sy + 12, 62, 62);
    c.fillStyle = '#594B42'; c.font = '600 20px system-ui'; c.fillText(['MOOD', 'GROW', 'MAKE', 'PLAY', 'REST', 'SHARE'][i], sx + 88, sy + 49);
  });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.82, 0.09), mat('#A47755'));
  frame.position.set(x, 2.42, z); group.add(frame);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.67), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(x, 2.42, z + 0.052); group.add(board);
}

function addNeon(group, x, z) {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 192;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, canvas.width, canvas.height); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 92px system-ui'; c.shadowColor = '#FFD166'; c.shadowBlur = 24; c.fillStyle = '#FFF1C9';
  c.fillText('NORTH STUDIO', 512, 98);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.72), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  sign.position.set(x, 3.0, z); group.add(sign);
}

export function addBeanBag(group, x, z, color) {
  const bag = new THREE.Group(); bag.position.set(x, 0.02, z); group.add(bag);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14), mat(color));
  body.scale.set(1.05, 0.68, 0.92); body.position.y = 0.36; body.castShadow = true; bag.add(body);
  const seat = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 12), mat(color, { roughness: 1 }));
  seat.scale.set(1.1, 0.24, 0.92); seat.position.set(0, 0.64, 0.02); bag.add(seat);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 5, 24), mat('#FFF3DA'));
  seam.rotation.x = Math.PI / 2; seam.position.y = 0.67; bag.add(seam);
}

export function addStringLights(group, wallZ) {
  const wire = new THREE.LineCurve3(new THREE.Vector3(-4.0, 3.95, wallZ), new THREE.Vector3(4.0, 3.95, wallZ));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 32, 0.018, 5, false), mat('#806447')));
  const bulb = new THREE.MeshBasicMaterial({ color: '#FFD166' });
  for (let i = 0; i < 11; i++) {
    const x = -4 + i * 0.8, y = 3.95 - Math.sin((i / 10) * Math.PI) * 0.12;
    const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 6), mat('#806447'));
    drop.position.set(x, y - 0.065, wallZ); group.add(drop);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), bulb);
    light.position.set(x, y - 0.13, wallZ); group.add(light);
  }
}

function addCoffeeBarAccent(group) {
  const signGroup = new THREE.Group();
  signGroup.position.set(LAY.coffee[0], 1.95, LAY.coffee[1]); signGroup.rotation.y = LAY.coffee[2]; group.add(signGroup);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.34), mat('#D4A373'));
  shelf.position.y = 0.23; signGroup.add(shelf);
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
  const c = canvas.getContext('2d'); c.fillStyle = '#386641'; c.fillRect(0, 0, 512, 128);
  c.fillStyle = '#FAF3E0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 46px system-ui'; c.fillText('COFFEE + CREATE', 256, 64);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.34), new THREE.MeshBasicMaterial({ map: tex }));
  plaque.position.set(0, 0.64, 0.19); signGroup.add(plaque);
  for (let i = 0; i < 3; i++) {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.2, 12), mat(['#E07A5F', '#84A98C', '#E9C46A'][i]));
    mug.position.set(-0.42 + i * 0.42, 0.39, 0.01); signGroup.add(mug);
  }
}

export function buildGarden(group) {
  const bounds = REACH(), front = bounds.z1 + 2;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), mat('#588157', { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, GY - 0.01, 0); grass.receiveShadow = true; group.add(grass);

  // Sunlit grass patches soften the large lawn and use the second garden green in the palette.
  const brightGrass = mat('#A7C957', { roughness: 1 });
  for (let i = 0; i < 18; i++) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(2.8 + (i % 3) * 0.8, 20), brightGrass);
    patch.rotation.x = -Math.PI / 2; patch.scale.set(1.8, 1, 0.7);
    patch.position.set(bounds.x0 - 20 + ((i * 17) % Math.max(24, bounds.x1 - bounds.x0 + 40)), GY + 0.005, bounds.z0 - 18 + ((i * 23) % Math.max(32, bounds.z1 - bounds.z0 + 60)));
    group.add(patch);
  }

  // A low timber fence frames the garden sides and rear while leaving the approach open.
  const wood = mat('#A47755'), fenceX = [bounds.x0 - 3, bounds.x1 + 3], fenceZ = bounds.z0 - 3;
  for (const x of fenceX) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, bounds.z1 - bounds.z0 + 8), wood);
    rail.position.set(x, GY + 0.52, (bounds.z0 + bounds.z1) / 2); group.add(rail);
    for (let z = bounds.z0 - 4; z <= bounds.z1 + 4; z += 2.4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), wood);
      post.position.set(x, GY + 0.45, z); group.add(post);
    }
  }
  const rearRail = new THREE.Mesh(new THREE.BoxGeometry(bounds.x1 - bounds.x0 + 6, 0.16, 0.12), wood);
  rearRail.position.set((bounds.x0 + bounds.x1) / 2, GY + 0.52, fenceZ); group.add(rearRail);
  for (let x = bounds.x0 - 3; x <= bounds.x1 + 3; x += 2.4) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), wood);
    post.position.set(x, GY + 0.45, fenceZ); group.add(post);
  }

  const pathMat = mat('#C8B99A', { roughness: 0.95 });
  for (let i = 0; i < 24; i++) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.15), pathMat);
    stone.position.set(Math.sin(i * 0.28) * 0.55, GY + 0.04, front + i * 2.25);
    stone.rotation.y = Math.sin(i * 0.7) * 0.08; group.add(stone);
  }

  const trunkMat = mat('#74533B'), canopyMats = ['#386641', '#6A994E', '#588157'].map((color) => mat(color));
  const flowerMats = ['#E07A5F', '#E9C46A', '#BDB2FF', '#FAF3E0'].map((color) => mat(color));
  const trees = [];
  for (const [x, side] of [[bounds.x0 - 10, -1], [bounds.x1 + 10, 1]]) {
    for (let i = 0; i < 6; i++) trees.push([x + side * (i % 2) * 4, bounds.z0 + 3 + i * ((bounds.z1 - bounds.z0 - 6) / 5), 1.35 + (i % 3) * 0.2]);
  }
  for (let i = 0; i < 8; i++) trees.push([bounds.x0 - 12 + i * ((bounds.x1 - bounds.x0 + 24) / 7), bounds.z1 + 15 + (i % 2) * 10, 1.5 + (i % 3) * 0.2]);
  for (let i = 0; i < 6; i++) trees.push([bounds.x0 - 10 + i * ((bounds.x1 - bounds.x0 + 20) / 5), bounds.z0 - 12, 1.15 + (i % 3) * 0.15]);
  for (const [x, z, s] of trees) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.48 * s, 3.2 * s, 8), trunkMat);
    trunk.position.set(x, GY + 1.55 * s, z); trunk.castShadow = true; group.add(trunk);
    for (let j = 0; j < 4; j++) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 1), canopyMats[(j + Math.abs(Math.round(x))) % canopyMats.length]);
      crown.position.set(x + Math.sin(j * 1.7) * 0.85 * s, GY + (3.3 + (j % 2) * 0.55) * s, z + Math.cos(j * 1.7) * 0.75 * s);
      crown.scale.set(1.15, 0.9, 1); crown.castShadow = true; group.add(crown);
    }
  }
  for (const side of [-1, 1]) for (let i = 0; i < 13; i++) {
    const x = side * (3.8 + (i % 3) * 0.45), z = front + 2.5 + i * 4.2;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + (i % 2) * 0.13, 1), canopyMats[i % canopyMats.length]);
    bush.position.set(x, GY + 0.38, z); bush.scale.y = 0.72; group.add(bush);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), flowerMats[i % flowerMats.length]);
    flower.position.set(x + side * 0.28, GY + 0.72, z + 0.16); group.add(flower);
  }

  // Extra indoor greenery is tucked against window edges and room corners, outside aisle lines.
  const indoorPlants = PRO
    ? [[13.45, -6.7, 0.78, 'monstera'], [-7.1, 7.5, 0.72, 'snake'], [13.45, 1.8, 0.76, 'bush'], [8.8, -7.1, 0.7, 'monstera']]
    : [[4.8, 5.1, 0.78, 'monstera'], [-7.45, -2.7, 0.75, 'snake'], [6.8, -4.5, 0.62, 'bush'], [3.4, -5.4, 0.6, 'monstera']];
  for (const [x, z, scale, kind] of indoorPlants) potPlant(x, z, scale, kind, 0, group);
  // Terrace planters sit at the outside edge, away from the studio entrance and walking line.
  potPlant(bounds.x1 - 0.6, front + 1, 0.9, 'monstera', GY, group);
  potPlant(bounds.x0 + 0.6, front + 1, 0.8, 'snake', GY, group);

  const rugCenter = PRO ? [11, 2.55] : [1.75, -3.9];
  const roundRug = new THREE.Mesh(new THREE.CircleGeometry(2.05, 48), mat('#FAF3E0'));
  roundRug.rotation.x = -Math.PI / 2; roundRug.position.set(rugCenter[0], 0.018, rugCenter[1]); group.add(roundRug);
  const beanColors = ['#E07A5F', '#84A98C', '#E9C46A', '#BDB2FF'];
  const beanSpots = PRO
    ? [[13.15, 1.1], [13.15, 2.25], [13.15, 3.4], [13.15, 4.55]]
    : [[0.7, -4.7], [2.0, -4.7], [0.7, -3.4], [2.0, -3.4]];
  beanSpots.forEach(([x, z], i) => addBeanBag(group, x, z, beanColors[i]));

  const wallZ = PRO ? -7.96 : -5.96;
  addMoodboard(group, PRO ? -0.1 : -1.2, wallZ);
  addNeon(group, PRO ? 3.7 : 3.0, wallZ);
  addStringLights(group, wallZ + 0.12);
  addCoffeeBarAccent(group);

  const vines = new THREE.Group();
  const vineSpots = PRO
    ? [[-7.65, -7.75], [13.5, -7.75], [-7.65, HQ ? 25 : 8.2], [13.5, HQ ? 25 : 8.2]]
    : [[-7.6, -5.7], [7.35, -5.7], [-7.65, 5.4], [7.65, 5.3]];
  for (const [x, z] of vineSpots) {
    const vine = new THREE.Group(); vine.position.set(x, 3.45, z); vines.add(vine);
    for (let j = 0; j < 7; j++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), canopyMats[j % canopyMats.length]);
      leaf.position.set((j % 2 ? 1 : -1) * 0.12, -0.2 * j, 0); leaf.scale.set(0.8, 1.2, 0.5); vine.add(leaf);
    }
  }
  group.add(vines);
  return { night() { vines.visible = true; } };
}
