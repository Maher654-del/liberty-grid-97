import * as THREE from 'three';
import { CitizenRoutine, PowerActionKind, RiderPosture, WeaponId } from '../game/types';
import { CharacterDef } from '../game/characters';

export interface HumanRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chestGroup: THREE.Group;
  head: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightAnkle: THREE.Group;
  weaponGroup: THREE.Group;
  weaponMeshes: Record<WeaponId, THREE.Object3D | null>;
  coffeeCup: THREE.Group | null;
  phoneProp?: THREE.Group | null;
  cameraProp?: THREE.Group | null;
  cricketBatProp?: THREE.Group | null;
  jacketMat: THREE.MeshPhysicalMaterial;
  shirtMat: THREE.MeshPhysicalMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  hairMat?: THREE.MeshPhysicalMaterial;
  skinMat?: THREE.MeshPhysicalMaterial;
  limbSkinMat?: THREE.MeshPhysicalMaterial;
  capeMesh?: THREE.Mesh;
  capeMat?: THREE.MeshStandardMaterial;
  chestEmblemMesh?: THREE.Mesh;
  chestEmblemMat?: THREE.MeshStandardMaterial;
  helmetGroup?: THREE.Group;
  helmetMat?: THREE.MeshPhysicalMaterial;
  helmetVisorMat?: THREE.MeshStandardMaterial;
  eyeGlowL?: THREE.Mesh;
  eyeGlowR?: THREE.Mesh;
  eyeGlowMat?: THREE.MeshBasicMaterial;
  hammerMesh?: THREE.Group;
  hairGroup?: THREE.Group;
}

export const PLAYER_OUTFITS = [
  { name: 'Black Leather Jacket', jacket: '#16171b', shirt: '#374151', pants: '#1e3a5f' },
  { name: 'Crimson Turbo Bomber', jacket: '#991b1b', shirt: '#d6d3d1', pants: '#18181b' },
  { name: 'Ocean Surf Hoodie', jacket: '#0369a1', shirt: '#ca8a04', pants: '#334155' },
  { name: 'Liberty Gold VIP', jacket: '#a16207', shirt: '#18181b', pants: '#0f172a' },
  { name: 'Emerald Street Track', jacket: '#15803d', shirt: '#cbd5e1', pants: '#1e293b' },
] as const;

export function applyPlayerOutfit(rig: HumanRig, outfitIndex: number) {
  const preset = PLAYER_OUTFITS[((outfitIndex % PLAYER_OUTFITS.length) + PLAYER_OUTFITS.length) % PLAYER_OUTFITS.length];
  rig.jacketMat.map = getJacketTexture(preset.jacket);
  rig.jacketMat.color.set('#ffffff');
  rig.jacketMat.needsUpdate = true;
  rig.shirtMat.color.set(preset.shirt);
  rig.pantsMat.map = getDenimTexture(preset.pants);
  rig.pantsMat.color.set('#ffffff');
  rig.pantsMat.needsUpdate = true;
}

export function applyCharacterAppearance(rig: HumanRig, def: CharacterDef) {
  rig.jacketMat.map = getJacketTexture(def.suitColor);
  rig.jacketMat.color.set('#ffffff');
  rig.jacketMat.needsUpdate = true;

  rig.shirtMat.color.set(def.accentColor);
  rig.shirtMat.needsUpdate = true;

  rig.pantsMat.map = getDenimTexture(def.pantsColor);
  rig.pantsMat.color.set('#ffffff');
  rig.pantsMat.needsUpdate = true;

  if (rig.skinMat) {
    rig.skinMat.map = getSkinTexture(def.skinColor);
    rig.skinMat.needsUpdate = true;
  }
  if (rig.limbSkinMat) {
    rig.limbSkinMat.color.set(def.skinColor);
  }
  if (rig.hairMat) {
    rig.hairMat.map = getHairTexture(def.hairColor);
    rig.hairMat.needsUpdate = true;
  }
  if (rig.hairGroup) {
    rig.hairGroup.visible = def.hairStyle !== 'BALD' && def.hairStyle !== 'HELMET';
  }
  if (rig.helmetGroup && rig.helmetMat && rig.helmetVisorMat) {
    const showHelmet = def.hairStyle === 'HELMET';
    rig.helmetGroup.visible = showHelmet;
    if (showHelmet) {
      rig.helmetMat.color.set(def.suitColor);
      rig.helmetVisorMat.color.set(def.helmetVisorColor || def.accentColor);
      rig.helmetVisorMat.emissive.set(def.helmetVisorColor || def.accentColor);
      rig.helmetVisorMat.emissiveIntensity = def.helmetVisorColor ? 0.9 : 0.15;
    }
  }
  if (rig.capeMesh && rig.capeMat) {
    rig.capeMesh.visible = Boolean(def.hasCape);
    if (def.hasCape) {
      rig.capeMat.color.set(def.capeColor || def.accentColor);
    }
  }
  if (rig.chestEmblemMesh && rig.chestEmblemMat) {
    const showEmblem = Boolean(def.chestEmblem && def.chestEmblem !== 'NONE');
    rig.chestEmblemMesh.visible = showEmblem;
    if (showEmblem) {
      const col = def.chestGlowColor || def.accentColor;
      rig.chestEmblemMat.color.set(col);
      rig.chestEmblemMat.emissive.set(col);
      rig.chestEmblemMat.emissiveIntensity = def.chestGlowColor ? 1.6 : 0.45;
    }
  }
  if (rig.eyeGlowL && rig.eyeGlowR && rig.eyeGlowMat) {
    const showEyes = Boolean(def.eyeGlowColor);
    rig.eyeGlowL.visible = showEyes;
    rig.eyeGlowR.visible = showEyes;
    if (showEyes && def.eyeGlowColor) {
      rig.eyeGlowMat.color.set(def.eyeGlowColor);
    }
  }
  if (rig.hammerMesh) {
    rig.hammerMesh.visible = Boolean(def.hammerProp);
  }
  const hScale = def.heightScale ?? 1.0;
  const bScale = def.bulkScale ?? 1.0;
  rig.root.scale.set(hScale * bScale, hScale, hScale * bScale);
}

// ---------- Procedural PBR Canvas Textures (Cached per key, SRGBColorSpace) ----------

const skinTexCache = new Map<string, THREE.CanvasTexture>();
function getSkinTexture(baseHex: string): THREE.CanvasTexture {
  const existing = skinTexCache.get(baseHex);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseCol = new THREE.Color(baseHex);
  const r = Math.round(baseCol.r * 255);
  const g = Math.round(baseCol.g * 255);
  const b = Math.round(baseCol.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  // Subtle dermal micro-variation & pores
  for (let i = 0; i < 1600; i++) {
    const px = ((i * 73) % 251) * (size / 251);
    const py = ((i * 137) % 253) * (size / 253);
    const delta = (i % 3 === 0 ? 5 : -5);
    ctx.fillStyle = `rgba(${Math.max(0, Math.min(255, r + delta))},${Math.max(0, Math.min(255, g + delta))},${Math.max(0, Math.min(255, b + delta))},0.16)`;
    ctx.fillRect(px, py, 2, 2);
  }

  // Facial UV zones (u=0.5 front center, v=0.5 eye line):
  // Subtle orbital socket shadow for realistic eye depth
  const drawRadial = (cx: number, cy: number, rx: number, ry: number, colStr: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, colStr);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Eye socket ambient shading (v ~ 0.52 -> cy ~ 0.48 * size)
  drawRadial(size * 0.448, size * 0.472, 16, 10, 'rgba(55, 28, 22, 0.24)');
  drawRadial(size * 0.552, size * 0.472, 16, 10, 'rgba(55, 28, 22, 0.24)');

  // Warm zygomatic cheek flush (subsurface scattering hint)
  drawRadial(size * 0.415, size * 0.545, 22, 14, 'rgba(205, 92, 82, 0.18)');
  drawRadial(size * 0.585, size * 0.545, 22, 14, 'rgba(205, 92, 82, 0.18)');

  // Subtle nose bridge warmth & under-nose ambient occlusion
  drawRadial(size * 0.5, size * 0.54, 10, 18, 'rgba(225, 130, 105, 0.14)');
  drawRadial(size * 0.5, size * 0.618, 12, 6, 'rgba(70, 35, 28, 0.18)');

  // Sculpted natural lips tint (upper & lower lip + lip line crease at v ~ 0.26 -> cy ~ 0.74 * size)
  drawRadial(size * 0.5, size * 0.728, 16, 6, 'rgba(178, 76, 72, 0.52)');
  drawRadial(size * 0.5, size * 0.748, 15, 7, 'rgba(188, 86, 82, 0.48)');
  ctx.strokeStyle = 'rgba(78, 28, 28, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(size * 0.452, size * 0.738);
  ctx.quadraticCurveTo(size * 0.5, size * 0.742, size * 0.548, size * 0.738);
  ctx.stroke();

  // Subtle jaw / under-chin shadow
  drawRadial(size * 0.5, size * 0.90, 48, 20, 'rgba(45, 24, 18, 0.20)');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  skinTexCache.set(baseHex, tex);
  return tex;
}

const irisTexCache = new Map<string, THREE.CanvasTexture>();
function getIrisTexture(irisHex: string): THREE.CanvasTexture {
  const existing = irisTexCache.get(irisHex);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Sclera white border with subtle soft shade
  ctx.fillStyle = '#e8edf2';
  ctx.fillRect(0, 0, size, size);

  // Outer limbal ring
  const irisR = size * 0.45;
  const baseCol = new THREE.Color(irisHex);
  const darkCol = baseCol.clone().multiplyScalar(0.32);
  const lightCol = baseCol.clone().lerp(new THREE.Color('#d9f99d'), 0.35);

  const grad = ctx.createRadialGradient(cx, cy, irisR * 0.28, cx, cy, irisR);
  grad.addColorStop(0, `#${lightCol.getHexString()}`);
  grad.addColorStop(0.55, `#${baseCol.getHexString()}`);
  grad.addColorStop(0.88, `#${darkCol.getHexString()}`);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(10,15,20,0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * irisR * 0.34, cy + Math.sin(a) * irisR * 0.34);
    ctx.lineTo(cx + Math.cos(a) * irisR * 0.90, cy + Math.sin(a) * irisR * 0.90);
    ctx.stroke();
  }

  // Deep pupil + crisp specular catchlight
  ctx.fillStyle = '#05070a';
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.40, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.22, cy - irisR * 0.24, irisR * 0.13, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  irisTexCache.set(irisHex, tex);
  return tex;
}

const hairTexCache = new Map<string, THREE.CanvasTexture>();
function getHairTexture(hairHex: string): THREE.CanvasTexture {
  const existing = hairTexCache.get(hairHex);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const col = new THREE.Color(hairHex);
  const dark = col.clone().multiplyScalar(0.62);
  const bright = col.clone().lerp(new THREE.Color('#fb923c'), 0.22);

  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = (i / 160) * size;
    ctx.strokeStyle = i % 3 === 0 ? `#${bright.getHexString()}` : `#${dark.getHexString()}`;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + ((i % 5) - 2) * 2, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  hairTexCache.set(hairHex, tex);
  return tex;
}

let cachedArmorTex: THREE.CanvasTexture | null = null;
function getBrushedArmorTexture(): THREE.CanvasTexture {
  if (cachedArmorTex) return cachedArmorTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#c2cbd4');
  grad.addColorStop(0.5, '#9ea8b4');
  grad.addColorStop(1, '#7c8794');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Brushed metal micro-grain & battle wear scratches
  for (let i = 0; i < 360; i++) {
    const y = (i * 19) % size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(25,32,42,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + ((i % 7) - 3));
    ctx.stroke();
  }

  // Subtle armor panel seam lines
  ctx.strokeStyle = 'rgba(20, 26, 34, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cachedArmorTex = tex;
  return tex;
}

const denimTexCache = new Map<string, THREE.CanvasTexture>();
function getDenimTexture(baseHex: string): THREE.CanvasTexture {
  const existing = denimTexCache.get(baseHex);
  if (existing) return existing;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  const dark = col.clone().multiplyScalar(0.75);
  const light = col.clone().lerp(new THREE.Color('#93c5fd'), 0.22);

  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  // Diagonal denim twill weave & subtle faded thigh wear
  for (let i = 0; i < 180; i++) {
    ctx.strokeStyle = i % 2 === 0 ? `#${dark.getHexString()}` : `#${light.getHexString()}`;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, (i * 6) % size);
    ctx.lineTo(size, ((i * 6) + 90) % size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  denimTexCache.set(baseHex, tex);
  return tex;
}

const jacketTexCache = new Map<string, THREE.CanvasTexture>();
function getJacketTexture(baseHex: string): THREE.CanvasTexture {
  const existing = jacketTexCache.get(baseHex);
  if (existing) return existing;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  const hi = col.clone().lerp(new THREE.Color('#64748b'), 0.16);
  const lo = col.clone().multiplyScalar(0.68);

  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  // Subtle leather/canvas micro-pebble grain
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? `#${hi.getHexString()}` : `#${lo.getHexString()}`;
    ctx.globalAlpha = 0.16;
    ctx.fillRect((i * 53) % size, (i * 97) % size, 2, 2);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  jacketTexCache.set(baseHex, tex);
  return tex;
}

// ---------- Anatomical & Organic Procedural Geometry Builders ----------

function makeSmoothLathe(radii: Array<[number, number]>, segs = 18): THREE.LatheGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Vertex-sculpted adult humanoid head with genuine cranial vault, brow ridge,
 * recessed orbital eye sockets, sculpted nasal bridge & wings, cheekbones,
 * tapered jawline, chin, and subtle lip contour + calibrated cylindrical-face UVs.
 */
function makeSculptedHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 44, 34);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  const gauss = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number) =>
    Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy) - (dz * dz) / (2 * sz * sz));

  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i);
    const ny = pos.getY(i);
    const nz = pos.getZ(i);

    // Base adult human head proportions (~15.2cm wide, ~22.4cm tall, ~19.4cm deep)
    let x = nx * 0.076;
    let y = ny * 0.112;
    let z = nz * 0.097;

    // 1. Cranium & occiput (slightly fuller upper-back skull, narrower forehead front)
    if (ny > 0) {
      x *= 1.0 - ny * 0.04;
      if (nz < 0) z -= ny * 0.008;
    }

    // 2. Jawline & tapered chin (lower half narrows organically into a clean human jaw & chin)
    if (y < 0) {
      const t = Math.min(1, -y / 0.112);
      // Narrow jaw laterally as y drops toward chin
      const jawPinch = 1.0 - Math.pow(t, 1.35) * 0.44;
      x *= jawPinch;
      // Bring back of neck/jaw underside forward cleanly
      if (z < 0.01) {
        z += t * 0.028;
      }
      // Taper chin forward subtly at bottom center
      if (z > 0.02) {
        z += gauss(x, y + 0.092, z - 0.078, 0.020, 0.018, 0.035) * 0.012;
      }
    }

    // 3. Forehead slope & subtle brow ridge
    if (z > 0.03) {
      z -= Math.max(0, y - 0.038) * 0.16;
      z += gauss(x, y - 0.025, z - 0.088, 0.042, 0.012, 0.03) * 0.007;
    }

    // 4. Recessed orbital eye sockets (left & right) so eyes sit deep & natural
    if (z > 0.05) {
      const leftEyeSocket = gauss(x + 0.030, y - 0.006, z - 0.084, 0.017, 0.013, 0.03);
      const rightEyeSocket = gauss(x - 0.030, y - 0.006, z - 0.084, 0.017, 0.013, 0.03);
      z -= (leftEyeSocket + rightEyeSocket) * 0.016;
    }

    // 5. Zygomatic cheekbones + temple / sub-cheek hollows
    if (z > 0.02) {
      const cheekL = gauss(x + 0.044, y + 0.010, z - 0.072, 0.018, 0.016, 0.03);
      const cheekR = gauss(x - 0.044, y + 0.010, z - 0.072, 0.018, 0.016, 0.03);
      z += (cheekL + cheekR) * 0.009;
      x += (cheekL > cheekR ? -cheekL : cheekR) * 0.004;

      // Subtle hollow under cheekbones for realistic adult facial planes
      const hollowL = gauss(x + 0.045, y + 0.038, z - 0.062, 0.015, 0.018, 0.03);
      const hollowR = gauss(x - 0.045, y + 0.038, z - 0.062, 0.015, 0.018, 0.03);
      x += (hollowL - hollowR) * 0.004;
    }

    // 6. Sculpted Nasal Bridge, Tip & Alar Wings (smooth continuous nose, NOT a cone!)
    if (z > 0.06) {
      const bridge = gauss(x, y + 0.003, z - 0.090, 0.0075, 0.020, 0.035);
      const tip = gauss(x, y + 0.021, z - 0.092, 0.0085, 0.009, 0.035);
      const wingL = gauss(x + 0.010, y + 0.024, z - 0.088, 0.006, 0.006, 0.03);
      const wingR = gauss(x - 0.010, y + 0.024, z - 0.088, 0.006, 0.006, 0.03);
      z += bridge * 0.014 + tip * 0.016 + (wingL + wingR) * 0.005;
    }

    // 7. Sculpted Upper & Lower Lips + Lip Crease + Philtrum
    if (z > 0.06) {
      const upperLip = gauss(x, y + 0.047, z - 0.088, 0.016, 0.0055, 0.03);
      const crease = gauss(x, y + 0.053, z - 0.088, 0.018, 0.0028, 0.03);
      const lowerLip = gauss(x, y + 0.059, z - 0.086, 0.014, 0.006, 0.03);
      z += upperLip * 0.0075 - crease * 0.0045 + lowerLip * 0.0075;
    }

    pos.setXYZ(i, x, y, z);

    // Calibrated cylindrical-face UV mapping so skin CanvasTexture aligns accurately
    const u = 0.5 + Math.atan2(x, Math.max(-0.2, z)) / (2 * Math.PI);
    const v = THREE.MathUtils.clamp(0.5 + y / 0.228, 0.01, 0.99);
    uv.setXY(i, u, v);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth flowing tapered hair ribbon/strand along a 3D CatmullRomCurve3.
 * Eliminates cartoon cones & produces organic layered hair locks.
 */
function makeHairLockGeo(
  points: Array<[number, number, number]>,
  rootRadius = 0.022,
  tipRadius = 0.003,
  flatness = 0.45,
  tubularSegs = 16,
  radialSegs = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth swell near upper-mid lock, fine feather taper at tip
    const profile = (1 - t * 0.85) * (0.75 + Math.sin(t * Math.PI) * 0.35);
    const rMain = THREE.MathUtils.lerp(rootRadius, tipRadius, Math.pow(t, 1.35)) * profile / 0.75;
    const rFlat = rMain * flatness;

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = Math.cos(v);
      const vx = pt.x + rMain * cos * N.x + rFlat * sin * B.x;
      const vy = pt.y + rMain * cos * N.y + rFlat * sin * B.y;
      const vz = pt.z + rMain * cos * N.z + rFlat * sin * B.z;
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  const ringStride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeArmorChestPlateGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.078, 0.435);
  shape.lineTo(-0.155, 0.385);
  shape.lineTo(-0.145, 0.285);
  shape.lineTo(-0.112, 0.215);
  shape.lineTo(-0.048, 0.175);
  shape.lineTo(0.048, 0.175);
  shape.lineTo(0.112, 0.215);
  shape.lineTo(0.145, 0.285);
  shape.lineTo(0.155, 0.385);
  shape.lineTo(0.078, 0.435);
  shape.lineTo(0.042, 0.415);
  shape.lineTo(-0.042, 0.415);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}

function makeArmorBracerGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.036, -0.02);
  shape.lineTo(-0.044, -0.11);
  shape.lineTo(-0.032, -0.22);
  shape.lineTo(0.032, -0.22);
  shape.lineTo(0.044, -0.11);
  shape.lineTo(0.036, -0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.021);
  geo.computeVertexNormals();
  return geo;
}

function makeBootUpperGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.042, -0.060);
  shape.quadraticCurveTo(0, -0.070, 0.042, -0.060);
  shape.lineTo(0.039, 0.105);
  shape.quadraticCurveTo(0.031, 0.158, 0, 0.164);
  shape.quadraticCurveTo(-0.031, 0.158, -0.039, 0.105);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.009,
    bevelSegments: 3,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeBootSoleGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.045, -0.065);
  shape.quadraticCurveTo(0, -0.075, 0.045, -0.065);
  shape.lineTo(0.043, 0.110);
  shape.quadraticCurveTo(0.034, 0.166, 0, 0.174);
  shape.quadraticCurveTo(-0.034, 0.166, -0.043, 0.110);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Shared Geometry Pool (Realistic 7.5-Head Adult Anatomy) ----------

const GEO = {
  // Athletic natural torso (slim waist, contoured ribcage, clavicle transition)
  torsoBase: makeSmoothLathe([
    [0.001, 0.0],
    [0.115, 0.02],
    [0.106, 0.12], // slim athletic waist
    [0.136, 0.25], // ribcage
    [0.162, 0.37], // chest / lats
    [0.150, 0.44], // upper traps / clavicle
    [0.062, 0.49], // neck base
    [0.001, 0.50],
  ], 22),

  innerShirt: makeSmoothLathe([
    [0.104, 0.04],
    [0.132, 0.25],
    [0.156, 0.38],
    [0.064, 0.48],
  ], 18),

  pelvis: makeSmoothLathe([
    [0.001, -0.07],
    [0.125, -0.04],
    [0.136, 0.02],
    [0.118, 0.08],
    [0.001, 0.09],
  ], 20),

  collarArc: new THREE.TorusGeometry(0.076, 0.020, 8, 18, Math.PI * 1.35),
  beltRing: new THREE.TorusGeometry(0.122, 0.015, 8, 22),
  beltBuckle: new THREE.BoxGeometry(0.042, 0.056, 0.022),
  beltPouch: new THREE.BoxGeometry(0.046, 0.062, 0.026),
  hipCore: new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12),
  holsterStrap: new THREE.TorusGeometry(0.080, 0.009, 6, 16),
  vestPlate: new THREE.CylinderGeometry(0.140, 0.122, 0.27, 16),
  hoodFold: new THREE.TorusGeometry(0.094, 0.036, 10, 18, Math.PI * 1.15),

  // Tactical Armor plates
  armorChestPlate: makeArmorChestPlateGeo(),
  armorCollarRing: new THREE.TorusGeometry(0.072, 0.016, 8, 18),
  armorPauldron: new THREE.SphereGeometry(0.082, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  armorSpike: new THREE.ConeGeometry(0.011, 0.055, 8),
  armorBracer: makeArmorBracerGeo(),
  armCommPad: new THREE.BoxGeometry(0.032, 0.058, 0.024),
  thighPlate: new THREE.CylinderGeometry(0.082, 0.068, 0.24, 14, 1, true, -0.9, 1.8),

  // Naturalistic articulated limbs (sleek muscle taper)
  deltoid: new THREE.SphereGeometry(0.064, 16, 14),
  jointSphere: new THREE.SphereGeometry(0.040, 12, 10),
  kneeSphere: new THREE.SphereGeometry(0.052, 14, 12),
  upperArm: makeSmoothLathe([
    [0.052, 0.0],
    [0.056, -0.09],
    [0.046, -0.20],
    [0.038, -0.27],
  ], 16),
  forearm: makeSmoothLathe([
    [0.039, 0.0],
    [0.044, -0.06],
    [0.032, -0.18],
    [0.026, -0.25],
  ], 16),
  handPalm: new THREE.SphereGeometry(0.036, 12, 10),
  fingerCluster: new THREE.CapsuleGeometry(0.017, 0.040, 5, 8),
  thumb: new THREE.CapsuleGeometry(0.009, 0.022, 4, 6),

  thigh: makeSmoothLathe([
    [0.078, 0.0],
    [0.084, -0.10],
    [0.070, -0.27],
    [0.051, -0.43],
  ], 16),
  calf: makeSmoothLathe([
    [0.050, 0.0],
    [0.058, -0.12],
    [0.043, -0.27],
    [0.033, -0.42],
  ], 16),
  bootUpper: makeBootUpperGeo(),
  bootSole: makeBootSoleGeo(),
  bootCuff: new THREE.TorusGeometry(0.038, 0.012, 8, 16),

  // Sculpted Realistic Head & Anatomical Facial Parts
  neck: makeSmoothLathe([
    [0.054, 0.0],
    [0.045, 0.05],
    [0.047, 0.10],
  ], 14),
  sculptedHead: makeSculptedHeadGeo(),
  ear: new THREE.SphereGeometry(0.017, 10, 10),

  // Realistic Recessed Almond Eye Assembly
  sclera: new THREE.SphereGeometry(0.0145, 16, 12),
  irisDisc: new THREE.CircleGeometry(0.0085, 18),
  corneaDome: new THREE.SphereGeometry(0.0148, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
  eyelid: new THREE.SphereGeometry(0.0155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
  lashArc: new THREE.TorusGeometry(0.0145, 0.0022, 6, 14, Math.PI * 0.85),
  eyebrowCurve: makeHairLockGeo(
    [
      [-0.016, -0.001, 0.0],
      [-0.004, 0.0035, 0.002],
      [0.008, 0.003, 0.0015],
      [0.018, -0.002, -0.003],
    ],
    0.0034,
    0.0012,
    0.65,
    10,
    6
  ),

  // Layered Realistic Hair Strands & Caps (zero cartoon cones!)
  hairCapBase: new THREE.SphereGeometry(0.080, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hairPartBack: makeHairLockGeo(
    [
      [0, 0.105, 0.01],
      [0, 0.07, -0.085],
      [0, -0.04, -0.108],
      [0, -0.18, -0.115],
    ],
    0.055,
    0.022,
    0.38,
    16,
    10
  ),
  hairLockLeftBack: makeHairLockGeo(
    [
      [-0.028, 0.102, 0.015],
      [-0.068, 0.068, -0.045],
      [-0.086, -0.035, -0.072],
      [-0.105, -0.155, -0.078],
    ],
    0.032,
    0.007,
    0.42,
    16,
    8
  ),
  hairLockRightBack: makeHairLockGeo(
    [
      [0.028, 0.102, 0.015],
      [0.068, 0.068, -0.045],
      [0.086, -0.035, -0.072],
      [0.105, -0.155, -0.078],
    ],
    0.032,
    0.007,
    0.42,
    16,
    8
  ),
  // Sweeping side-parted front locks framing cheeks & shoulders (matches attached heroine portrait!)
  hairSweepRight: makeHairLockGeo(
    [
      [-0.012, 0.104, 0.048],
      [0.042, 0.088, 0.062],
      [0.078, 0.028, 0.038],
      [0.086, -0.068, 0.025],
      [0.112, -0.155, -0.005],
    ],
    0.026,
    0.005,
    0.40,
    18,
    8
  ),
  hairSweepLeft: makeHairLockGeo(
    [
      [-0.015, 0.104, 0.048],
      [-0.058, 0.082, 0.054],
      [-0.078, 0.018, 0.025],
      [-0.076, -0.072, 0.005],
      [-0.085, -0.145, -0.035],
    ],
    0.024,
    0.005,
    0.40,
    18,
    8
  ),
  hairTempleStrandL: makeHairLockGeo(
    [
      [-0.042, 0.088, 0.055],
      [-0.065, 0.038, 0.064],
      [-0.062, -0.022, 0.055],
      [-0.055, -0.075, 0.042],
    ],
    0.011,
    0.0025,
    0.45,
    12,
    6
  ),
  hairTempleStrandR: makeHairLockGeo(
    [
      [0.040, 0.088, 0.055],
      [0.068, 0.035, 0.062],
      [0.074, -0.028, 0.052],
      [0.095, -0.095, 0.032],
    ],
    0.012,
    0.0025,
    0.45,
    12,
    6
  ),
  hairShortTop: makeHairLockGeo(
    [
      [0, 0.098, -0.045],
      [0, 0.112, 0.015],
      [0.012, 0.098, 0.065],
      [0.024, 0.072, 0.082],
    ],
    0.034,
    0.010,
    0.45,
    12,
    8
  ),
  hairPonytail: makeHairLockGeo(
    [
      [0, 0.035, -0.098],
      [0, -0.015, -0.132],
      [0, -0.095, -0.142],
      [0, -0.185, -0.135],
    ],
    0.028,
    0.006,
    0.72,
    14,
    8
  ),
  hairBun: new THREE.SphereGeometry(0.038, 14, 12),
  bandana: new THREE.TorusGeometry(0.084, 0.012, 8, 22),
  capCrown: new THREE.SphereGeometry(0.086, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
  capBrim: new THREE.CylinderGeometry(0.088, 0.098, 0.013, 16, 1, false, -0.78, 1.56),
  sunglassLens: new THREE.CapsuleGeometry(0.014, 0.015, 4, 8),
  sunglassBridge: new THREE.CylinderGeometry(0.003, 0.003, 0.034, 6),
};

// Shared Static Materials
const MAT_CORNEA = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.18,
  roughness: 0.04,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  depthWrite: false,
});
const MAT_SCLERA = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.18 });
const MAT_LASH = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.45 });
const MAT_SHOE_SOLE = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.72 });
const MAT_SHOE_DARK = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.18 });
const MAT_BELT = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.44 });
const MAT_LEATHER_TAN = new THREE.MeshStandardMaterial({ color: 0x785535, roughness: 0.58, metalness: 0.05 });
const MAT_BUCKLE = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.90, roughness: 0.22 });
const MAT_CYAN_GLOW = new THREE.MeshStandardMaterial({
  color: 0x22d3ee,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.4,
  roughness: 0.15,
});
const MAT_RED_ACCENT = new THREE.MeshStandardMaterial({
  color: 0xdc2626,
  emissive: 0x991b1b,
  emissiveIntensity: 0.45,
  roughness: 0.35,
});
const MAT_UNDERSUIT = new THREE.MeshPhysicalMaterial({
  color: 0x1d2026,
  roughness: 0.70,
  metalness: 0.08,
  sheen: 0.35,
  sheenColor: new THREE.Color(0x475569),
});
const MAT_ARMOR_PLATE = new THREE.MeshStandardMaterial({
  color: 0xd1d8e0,
  map: getBrushedArmorTexture(),
  metalness: 0.78,
  roughness: 0.28,
});
const MAT_ARMOR_DARK = new THREE.MeshStandardMaterial({
  color: 0x3b424d,
  metalness: 0.72,
  roughness: 0.34,
});
const MAT_BRASS_COMM = new THREE.MeshStandardMaterial({
  color: 0x926b3f,
  metalness: 0.65,
  roughness: 0.35,
});
const MAT_GUN_METAL = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.24 });
const MAT_WOOD = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
const MAT_CUP = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
const MAT_CUP_LID = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
const MAT_GLASSES = new THREE.MeshPhysicalMaterial({
  color: 0x09090b,
  metalness: 0.85,
  roughness: 0.1,
  clearcoat: 1.0,
});
const MAT_VEST = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.80, metalness: 0.16 });
const MAT_BANDANA = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 });

export function createHumanRig(opts: {
  shirtColor: string;
  jacketColor?: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor: string;
  eyeColor?: string;
  hairStyle?: 0 | 1 | 2 | 3 | 4 | 5;
  hasSunglasses?: boolean;
  outfitStyle?: 'JACKET' | 'VEST' | 'HOODIE' | 'ARMOR' | 'SWIMWEAR' | 'HERO_SUIT';
  heightScale?: number;
  isPlayer?: boolean;
  isPolice?: boolean;
  isMale?: boolean;
  bikiniTopColor?: string;
}): HumanRig {
  const root = new THREE.Group();
  const hScale = opts.heightScale || 1.0;
  root.scale.set(hScale, hScale, hScale);

  const skinColor = opts.skinColor || (opts.isPlayer ? '#d49a74' : '#c98f69');
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getSkinTexture(skinColor),
    roughness: 0.64,
    metalness: 0.0,
    sheen: 0.08,
    sheenColor: new THREE.Color('#c97a63'),
  });
  const limbSkinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.66,
    metalness: 0.0,
    sheen: 0.08,
    sheenColor: new THREE.Color('#c97a63'),
  });

  const oStyle = opts.outfitStyle || 'JACKET';
  const isArmored = oStyle === 'ARMOR';
  const isSwimwear = oStyle === 'SWIMWEAR';
  const isMale = opts.isMale ?? (oStyle !== 'ARMOR');

  const jColor = opts.jacketColor || opts.shirtColor;
  const jacketMat = isArmored
    ? MAT_UNDERSUIT
    : new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: getJacketTexture(jColor),
        roughness: 0.54,
        metalness: 0.08,
        sheen: 0.24,
      });

  const shirtMat = isArmored
    ? MAT_UNDERSUIT
    : new THREE.MeshPhysicalMaterial({
        color: opts.shirtColor,
        roughness: 0.78,
        metalness: 0.02,
        sheen: 0.22,
      });

  const pColor = opts.pantsColor || (opts.isPolice ? '#172554' : '#1e3a5f');
  const pantsMat = isArmored
    ? MAT_UNDERSUIT
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: getDenimTexture(pColor),
        roughness: 0.84,
        metalness: 0.03,
      });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: getHairTexture(opts.hairColor),
    roughness: 0.48,
    metalness: 0.06,
    sheen: 0.55,
    sheenColor: new THREE.Color(opts.hairColor).lerp(new THREE.Color('#fde68a'), 0.25),
  });

  const eyeHex = opts.eyeColor || (opts.isPlayer ? '#4a3525' : '#523828');
  const irisMat = new THREE.MeshStandardMaterial({
    map: getIrisTexture(eyeHex),
    roughness: 0.16,
  });

  const bikiniMat = isSwimwear
    ? new THREE.MeshStandardMaterial({ color: opts.bikiniTopColor || opts.shirtColor, roughness: 0.48 })
    : shirtMat;

  // 1. Realistic Adult Pelvis (y = 0.92m for exact floor alignment)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  root.add(pelvis);

  const pelvisMesh = new THREE.Mesh(GEO.pelvis, isSwimwear ? bikiniMat : pantsMat);
  pelvisMesh.scale.set(isMale ? 1.07 : 1.06, 1, 0.76);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  if (!isSwimwear) {
    const belt = new THREE.Mesh(GEO.beltRing, isArmored ? MAT_LEATHER_TAN : MAT_BELT);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.068;
    belt.scale.set(1.03, 0.79, 1);
    pelvis.add(belt);

    if (isArmored) {
      // Sleek Sci-Fi/Tactical Utility Belt (cyan holo-buckle + leather pouch + hip reactor core)
      const buckleFrame = new THREE.Mesh(GEO.beltBuckle, MAT_BUCKLE);
      buckleFrame.position.set(0, 0.066, 0.104);
      const buckleCore = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.038, 0.008), MAT_CYAN_GLOW);
      buckleCore.position.set(0, 0.066, 0.114);
      const pouch = new THREE.Mesh(GEO.beltPouch, MAT_LEATHER_TAN);
      pouch.position.set(-0.088, 0.062, 0.072);
      pouch.rotation.y = -0.55;
      const reactor = new THREE.Mesh(GEO.hipCore, MAT_ARMOR_DARK);
      reactor.rotation.z = Math.PI / 2;
      reactor.position.set(-0.132, 0.068, -0.025);
      const reactorGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.028, 10), MAT_CYAN_GLOW);
      reactorGlow.rotation.z = Math.PI / 2;
      reactorGlow.position.set(-0.135, 0.068, -0.025);
      pelvis.add(buckleFrame, buckleCore, pouch, reactor, reactorGlow);
    } else {
      const buckle = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.020, 4, 8), MAT_BUCKLE);
      buckle.rotation.z = Math.PI / 2;
      buckle.position.set(0, 0.068, 0.102);
      pelvis.add(buckle);
    }
  }

  // 2. Spine & Contoured Athletic Torso
  const spine = new THREE.Group();
  spine.position.set(0, 0.07, 0);
  pelvis.add(spine);

  const chestGroup = new THREE.Group();
  spine.add(chestGroup);

  const torsoMesh = new THREE.Mesh(
    GEO.torsoBase,
    isSwimwear ? limbSkinMat : oStyle === 'VEST' ? shirtMat : jacketMat
  );
  torsoMesh.scale.set(isMale ? 1.12 : 1.02, 1, isMale ? 0.76 : 0.72);
  torsoMesh.castShadow = true;
  chestGroup.add(torsoMesh);

  if (isSwimwear && !isMale) {
    // PG-13 2-piece swimwear bikini top band & halter strap across upper chest
    const bikiniBand = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.148, 0.115, 18), bikiniMat);
    bikiniBand.scale.set(1.03, 1, 0.75);
    bikiniBand.position.set(0, 0.34, 0.012);
    const halterStrap = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.010, 6, 16, Math.PI * 1.25), bikiniMat);
    halterStrap.rotation.x = Math.PI / 2 - 0.35;
    halterStrap.rotation.z = Math.PI * 0.88;
    halterStrap.position.set(0, 0.44, 0.01);
    chestGroup.add(bikiniBand, halterStrap);
  }

  // Optional Superhero Cape, Chest Emblem, Helmet & Glowing Eyes (toggled dynamically on Player)
  let capeMesh: THREE.Mesh | undefined;
  let capeMat: THREE.MeshStandardMaterial | undefined;
  let chestEmblemMesh: THREE.Mesh | undefined;
  let chestEmblemMat: THREE.MeshStandardMaterial | undefined;
  if (opts.isPlayer) {
    capeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, side: THREE.DoubleSide });
    capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.025), capeMat);
    capeMesh.position.set(0, -0.02, -0.155);
    capeMesh.rotation.x = 0.08;
    capeMesh.visible = false;
    chestGroup.add(capeMesh);

    chestEmblemMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    chestEmblemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.024, 16), chestEmblemMat);
    chestEmblemMesh.rotation.x = Math.PI / 2;
    chestEmblemMesh.position.set(0, 0.33, 0.118);
    chestEmblemMesh.visible = false;
    chestGroup.add(chestEmblemMesh);
  }

  if (isArmored) {
    // Brushed Titanium Front + Back Chest Armor Cuirass (matching reference image!)
    const frontPlate = new THREE.Mesh(GEO.armorChestPlate, MAT_ARMOR_PLATE);
    frontPlate.position.set(0, -0.01, 0.086);
    frontPlate.castShadow = true;
    chestGroup.add(frontPlate);

    const backPlate = new THREE.Mesh(GEO.armorChestPlate, MAT_ARMOR_DARK);
    backPlate.rotation.y = Math.PI;
    backPlate.position.set(0, -0.01, -0.082);
    backPlate.castShadow = true;
    chestGroup.add(backPlate);

    // Armored collar + dual red emblems + chest power beacon
    const armorCollar = new THREE.Mesh(GEO.armorCollarRing, MAT_ARMOR_PLATE);
    armorCollar.rotation.x = Math.PI / 2 + 0.12;
    armorCollar.position.set(0, 0.44, 0.008);
    chestGroup.add(armorCollar);

    const emblemL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.010, 0.008), MAT_RED_ACCENT);
    emblemL.position.set(-0.018, 0.395, 0.140);
    const emblemR = emblemL.clone();
    emblemR.position.x = 0.018;
    const chestStrip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.042, 0.006), MAT_CYAN_GLOW);
    chestStrip.position.set(0.046, 0.275, 0.142);
    const leftBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.024, 12), MAT_ARMOR_DARK);
    leftBeacon.rotation.x = Math.PI / 2 - 0.25;
    leftBeacon.position.set(0.082, 0.345, 0.132);
    chestGroup.add(emblemL, emblemR, chestStrip, leftBeacon);
  } else if (oStyle === 'JACKET' || oStyle === 'HERO_SUIT') {
    const innerShirt = new THREE.Mesh(GEO.innerShirt, shirtMat);
    innerShirt.scale.set(0.84, 1, 0.77);
    innerShirt.position.set(0, 0, 0.022);
    chestGroup.add(innerShirt);

    const collar = new THREE.Mesh(GEO.collarArc, jacketMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = Math.PI * 0.82;
    collar.position.set(0, 0.46, -0.008);
    chestGroup.add(collar);
  } else if (oStyle === 'VEST') {
    const vest = new THREE.Mesh(GEO.vestPlate, MAT_VEST);
    vest.scale.set(1.06, 1, 0.74);
    vest.position.set(0, 0.27, 0.006);
    vest.castShadow = true;
    chestGroup.add(vest);
  } else if (!isSwimwear) {
    const hood = new THREE.Mesh(GEO.hoodFold, jacketMat);
    hood.rotation.x = Math.PI / 2.2;
    hood.rotation.z = Math.PI * 0.92;
    hood.position.set(0, 0.445, -0.045);
    chestGroup.add(hood);
  }

  // 3. Neck & Sculpted Realistic Humanoid Head
  const head = new THREE.Group();
  head.position.set(0, 0.47, 0);
  chestGroup.add(head);

  const neck = new THREE.Mesh(GEO.neck, limbSkinMat);
  head.add(neck);

  const skullGroup = new THREE.Group();
  skullGroup.position.set(0, 0.145, 0.006);
  head.add(skullGroup);

  const sculptedHead = new THREE.Mesh(GEO.sculptedHead, skinMat);
  if (isMale) {
    sculptedHead.scale.set(1.05, 1.01, 1.03);
  }
  sculptedHead.castShadow = true;
  skullGroup.add(sculptedHead);

  // Subtle sculpted ears tucked cleanly beside cheekbones
  const earL = new THREE.Mesh(GEO.ear, limbSkinMat);
  earL.scale.set(0.38, 1.12, 0.68);
  earL.position.set(-0.076, -0.003, -0.008);
  const earR = earL.clone();
  earR.position.x = 0.076;
  skullGroup.add(earL, earR);

  // Realistic Recessed Almond Eyes (Sclera + Textured Iris + Clearcoat Cornea + Lash Line + Eyebrow + Lid)
  const buildEye = (xOffset: number, side: -1 | 1) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(xOffset, 0.006, 0.073);
    eyeGrp.rotation.y = side * 0.10;
    skullGroup.add(eyeGrp);

    const sclera = new THREE.Mesh(GEO.sclera, MAT_SCLERA);
    sclera.scale.set(0.95, 0.80, 0.88);
    eyeGrp.add(sclera);

    const iris = new THREE.Mesh(GEO.irisDisc, irisMat);
    iris.position.set(0, 0, 0.0128);
    eyeGrp.add(iris);

    const cornea = new THREE.Mesh(GEO.corneaDome, MAT_CORNEA);
    cornea.rotation.x = Math.PI / 2;
    eyeGrp.add(cornea);

    // Dark upper lash arc framing the almond eye
    const lash = new THREE.Mesh(GEO.lashArc, MAT_LASH);
    lash.rotation.z = Math.PI * 0.075;
    lash.rotation.x = 0.12;
    lash.position.set(0, 0.001, 0.004);
    eyeGrp.add(lash);

    // Expressive tapered eyebrow curve
    const eb = new THREE.Mesh(GEO.eyebrowCurve, hairMat);
    eb.position.set(xOffset, 0.025, 0.088);
    if (side === -1) eb.scale.x = -1;
    skullGroup.add(eb);

    // Blinking upper eyelid
    const lid = new THREE.Mesh(GEO.eyelid, limbSkinMat);
    lid.position.set(0, 0.001, 0);
    lid.scale.set(0.98, 0.86, 0.92);
    lid.rotation.x = -0.58;
    eyeGrp.add(lid);
    return lid;
  };
  const eyelidL = buildEye(-0.029, -1);
  const eyelidR = buildEye(0.029, 1);

  // Optional Sunglasses (only when explicitly requested, never blocking the heroine's emerald eyes!)
  if (opts.hasSunglasses) {
    const lensL = new THREE.Mesh(GEO.sunglassLens, MAT_GLASSES);
    lensL.rotation.z = Math.PI / 2;
    lensL.scale.set(0.85, 1.15, 0.45);
    lensL.position.set(-0.030, 0.007, 0.094);

    const lensR = lensL.clone();
    lensR.position.x = 0.030;

    const bridge = new THREE.Mesh(GEO.sunglassBridge, MAT_BUCKLE);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.011, 0.096);
    skullGroup.add(lensL, lensR, bridge);
  }

  let eyeGlowL: THREE.Mesh | undefined;
  let eyeGlowR: THREE.Mesh | undefined;
  let eyeGlowMat: THREE.MeshBasicMaterial | undefined;
  if (opts.isPlayer) {
    eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const glowGeo = new THREE.SphereGeometry(0.011, 10, 8);
    eyeGlowL = new THREE.Mesh(glowGeo, eyeGlowMat);
    eyeGlowL.position.set(-0.029, 0.006, 0.086);
    eyeGlowL.visible = false;
    eyeGlowR = new THREE.Mesh(glowGeo, eyeGlowMat);
    eyeGlowR.position.set(0.029, 0.006, 0.086);
    eyeGlowR.visible = false;
    skullGroup.add(eyeGlowL, eyeGlowR);
  }

  let helmetGroup: THREE.Group | undefined;
  let helmetMat: THREE.MeshPhysicalMaterial | undefined;
  let helmetVisorMat: THREE.MeshStandardMaterial | undefined;
  if (opts.isPlayer) {
    helmetGroup = new THREE.Group();
    helmetGroup.visible = false;
    helmetMat = new THREE.MeshPhysicalMaterial({ color: 0x991b1b, metalness: 0.78, roughness: 0.22, clearcoat: 1.0 });
    helmetVisorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.15 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), helmetMat);
    shell.scale.set(0.95, 1.18, 1.15);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.042, 0.036), helmetVisorMat);
    visor.position.set(0, 0.008, 0.092);
    const chinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.058, 0.035), helmetMat);
    chinPlate.position.set(0, -0.056, 0.085);
    helmetGroup.add(shell, visor, chinPlate);
    skullGroup.add(helmetGroup);
  }

  const hairGroup = new THREE.Group();
  skullGroup.add(hairGroup);

  // Layered Realistic Hair Styles / Police Cap (smooth curved locks, zero cartoon cone spikes!)
  const hStyle = opts.hairStyle ?? 0;
  if (opts.isPolice) {
    const policeMat = new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.65 });
    const cap = new THREE.Mesh(GEO.capCrown, policeMat);
    cap.position.set(0, 0.030, -0.008);
    cap.scale.set(0.95, 0.90, 1.12);
    const brim = new THREE.Mesh(GEO.capBrim, MAT_BELT);
    brim.position.set(0, 0.036, 0.038);
    brim.rotation.x = 0.14;
    hairGroup.add(cap, brim);
  } else if (hStyle === 0) {
    // Flowing layered long hair (copper-auburn swept heroine style from reference image!)
    const cap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    cap.position.set(0, 0.020, -0.010);
    cap.scale.set(0.99, 1.18, 1.24);

    const backCenter = new THREE.Mesh(GEO.hairPartBack, hairMat);
    const backL = new THREE.Mesh(GEO.hairLockLeftBack, hairMat);
    const backR = new THREE.Mesh(GEO.hairLockRightBack, hairMat);
    const sweepR = new THREE.Mesh(GEO.hairSweepRight, hairMat);
    const sweepL = new THREE.Mesh(GEO.hairSweepLeft, hairMat);
    const strandL = new THREE.Mesh(GEO.hairTempleStrandL, hairMat);
    const strandR = new THREE.Mesh(GEO.hairTempleStrandR, hairMat);

    backCenter.castShadow = true;
    sweepR.castShadow = true;
    sweepL.castShadow = true;
    hairGroup.add(cap, backCenter, backL, backR, sweepR, sweepL, strandL, strandR);
  } else if (hStyle === 1) {
    // Realistic side-parted textured short male hair with clean back taper
    const cap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    cap.position.set(0, 0.018, -0.012);
    cap.scale.set(1.02, 1.18, 1.26);
    const backCap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    backCap.rotation.x = -0.68;
    backCap.position.set(0, 0.008, -0.022);
    backCap.scale.set(0.96, 0.92, 1.12);
    const top1 = new THREE.Mesh(GEO.hairShortTop, hairMat);
    const top2 = new THREE.Mesh(GEO.hairShortTop, hairMat);
    top2.position.set(-0.024, 0, 0);
    top2.rotation.y = -0.18;
    const top3 = new THREE.Mesh(GEO.hairShortTop, hairMat);
    top3.position.set(0.024, -0.003, 0);
    top3.rotation.y = 0.16;
    hairGroup.add(cap, backCap, top1, top2, top3);
  } else if (hStyle === 2) {
    // Realistic tied-back ponytail + temple framing strands
    const cap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    cap.position.set(0, 0.020, -0.010);
    cap.scale.set(0.97, 1.14, 1.20);
    const bun = new THREE.Mesh(GEO.hairBun, hairMat);
    bun.position.set(0, 0.036, -0.098);
    const tail = new THREE.Mesh(GEO.hairPonytail, hairMat);
    const tL = new THREE.Mesh(GEO.hairTempleStrandL, hairMat);
    const tR = new THREE.Mesh(GEO.hairTempleStrandR, hairMat);
    hairGroup.add(cap, bun, tail, tL, tR);
  } else if (hStyle === 3) {
    // Tactical headband + layered swept hair
    const cap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    cap.position.set(0, 0.022, -0.010);
    cap.scale.set(0.98, 1.14, 1.22);
    const band = new THREE.Mesh(GEO.bandana, MAT_BANDANA);
    band.rotation.x = Math.PI / 2 - 0.16;
    band.position.set(0, 0.042, -0.006);
    band.scale.set(0.93, 1.18, 1);
    const top1 = new THREE.Mesh(GEO.hairShortTop, hairMat);
    hairGroup.add(cap, band, top1);
  } else if (hStyle === 4) {
    // Fitted street cap + back hair
    const capColor = opts.shirtColor;
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.72 });
    const cap = new THREE.Mesh(GEO.capCrown, capMat);
    cap.position.set(0, 0.032, -0.008);
    cap.scale.set(0.96, 0.92, 1.14);
    const brim = new THREE.Mesh(GEO.capBrim, capMat);
    brim.position.set(0, 0.038, 0.040);
    brim.rotation.x = 0.12;
    hairGroup.add(cap, brim);
  } else {
    // Natural clean layered crop
    const cap = new THREE.Mesh(GEO.hairCapBase, hairMat);
    cap.position.set(0, 0.022, -0.010);
    cap.scale.set(0.97, 1.14, 1.20);
    hairGroup.add(cap);
  }

  // 4. Articulated Realistic Arms + Armor Pauldron/Bracers + Sculpted Hands
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isMale ? 0.208 : 0.194), 0.415, 0);
    chestGroup.add(shoulder);

    const armUpperMat = isSwimwear ? limbSkinMat : oStyle === 'VEST' ? shirtMat : jacketMat;
    const deltoid = new THREE.Mesh(GEO.deltoid, armUpperMat);
    deltoid.scale.set(isMale ? 1.02 : 0.94, 1.04, 0.92);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    if (isArmored) {
      if (side === -1) {
        const pauldron = new THREE.Mesh(GEO.armorPauldron, MAT_ARMOR_PLATE);
        pauldron.rotation.z = 0.32;
        pauldron.position.set(-0.015, 0.018, 0);
        pauldron.scale.set(1.12, 0.92, 1.15);
        pauldron.castShadow = true;
        shoulder.add(pauldron);

        const spike1 = new THREE.Mesh(GEO.armorSpike, MAT_ARMOR_PLATE);
        spike1.rotation.z = 1.25;
        spike1.position.set(-0.102, 0.008, 0.018);
        const spike2 = new THREE.Mesh(GEO.armorSpike, MAT_ARMOR_PLATE);
        spike2.rotation.z = 1.32;
        spike2.position.set(-0.100, -0.005, -0.020);
        shoulder.add(spike1, spike2);
      }

      const comm = new THREE.Mesh(GEO.armCommPad, MAT_BRASS_COMM);
      comm.position.set(side * 0.052, -0.145, 0.010);
      const commLed = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.010), MAT_CYAN_GLOW);
      commLed.position.set(side * 0.068, -0.145, 0.012);
      shoulder.add(comm, commLed);
    }

    const upperArm = new THREE.Mesh(GEO.upperArm, armUpperMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    // Full-length jacket/hoodie sleeves down to the wrist cuff
    const forearmMat =
      !isSwimwear && (isArmored || oStyle === 'JACKET' || oStyle === 'HERO_SUIT' || oStyle === 'HOODIE' || opts.isPolice)
        ? jacketMat
        : limbSkinMat;
    const elbowJoint = new THREE.Mesh(GEO.jointSphere, forearmMat);
    elbowJoint.scale.setScalar(0.92);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(GEO.forearm, forearmMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (isArmored) {
      const bracer = new THREE.Mesh(GEO.armorBracer, MAT_ARMOR_DARK);
      bracer.position.set(side * 0.006, -0.015, 0);
      bracer.castShadow = true;
      elbow.add(bracer);
    }

    // Articulated Hand / Tactical Glove
    const gloveMat = isArmored ? MAT_ARMOR_DARK : limbSkinMat;
    const fingerMat = isArmored ? MAT_UNDERSUIT : limbSkinMat;
    const palm = new THREE.Mesh(GEO.handPalm, gloveMat);
    palm.scale.set(0.54, 1.04, 0.84);
    palm.position.set(0, -0.270, 0.003);
    const fingers = new THREE.Mesh(GEO.fingerCluster, fingerMat);
    fingers.scale.set(0.62, 0.94, 0.95);
    fingers.position.set(0, -0.308, 0.007);
    const thumb = new THREE.Mesh(GEO.thumb, fingerMat);
    thumb.position.set(-side * 0.018, -0.270, 0.026);
    thumb.rotation.x = 0.38;
    elbow.add(palm, fingers, thumb);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Citizen Life Props: Coffee Cup, Smartphone, Zoo Camera & Park Cricket Bat
  let coffeeCup: THREE.Group | null = null;
  let phoneProp: THREE.Group | null = null;
  let cameraProp: THREE.Group | null = null;
  let cricketBatProp: THREE.Group | null = null;
  if (!opts.isPlayer) {
    coffeeCup = new THREE.Group();
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.10, 12), MAT_CUP);
    const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.016, 12), MAT_CUP_LID);
    cupLid.position.y = 0.055;
    coffeeCup.add(cupBody, cupLid);
    coffeeCup.position.set(0, -0.295, 0.042);
    coffeeCup.visible = false;
    rightArm.elbow.add(coffeeCup);

    phoneProp = new THREE.Group();
    const phBody = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.095, 0.052), MAT_GLASSES);
    const phScreen = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.082, 0.044), MAT_CYAN_GLOW);
    phoneProp.add(phBody, phScreen);
    phoneProp.position.set(0.015, -0.295, 0.032);
    phoneProp.visible = false;
    rightArm.elbow.add(phoneProp);

    cameraProp = new THREE.Group();
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.068, 0.058), MAT_SHOE_DARK);
    const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.065, 10), MAT_GUN_METAL);
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(0, 0, 0.045);
    cameraProp.add(camBody, camLens);
    cameraProp.position.set(0.02, -0.295, 0.055);
    cameraProp.visible = false;
    rightArm.elbow.add(cameraProp);

    cricketBatProp = new THREE.Group();
    const batGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 8), MAT_SHOE_DARK);
    batGrip.position.set(0, 0.08, 0);
    const batBlade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.44, 0.028), MAT_WOOD);
    batBlade.position.set(0, -0.20, 0);
    cricketBatProp.add(batGrip, batBlade);
    cricketBatProp.position.set(0, -0.30, 0.035);
    cricketBatProp.rotation.x = Math.PI * 0.48;
    cricketBatProp.visible = false;
    rightArm.elbow.add(cricketBatProp);
  }

  // Weapon mount on Player's right hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.285, 0.042);
  rightArm.elbow.add(weaponGroup);

  const weaponMeshes: Record<WeaponId, THREE.Object3D | null> = {
    FISTS: null,
    PISTOL: null,
    UZI: null,
    SHOTGUN: null,
  };

  if (opts.isPlayer) {
    const pistol = new THREE.Group();
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.038, 0.21), MAT_GUN_METAL);
    slide.position.set(0, 0.035, 0.08);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.085, 0.034), MAT_UNDERSUIT);
    grip.position.set(0, -0.02, 0.01);
    grip.rotation.x = 0.22;
    pistol.add(slide, grip);
    weaponGroup.add(pistol);
    weaponMeshes.PISTOL = pistol;

    const uzi = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.055, 0.26), MAT_GUN_METAL);
    body.position.set(0, 0.035, 0.10);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.030), MAT_ARMOR_DARK);
    mag.position.set(0, -0.06, 0.06);
    uzi.add(body, mag);
    weaponGroup.add(uzi);
    weaponMeshes.UZI = uzi;

    const sg = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.56, 12), MAT_GUN_METAL);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.035, 0.25);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.058, 0.22), MAT_ARMOR_DARK);
    receiver.position.set(0, 0.028, 0.07);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.055, 0.20), isArmored ? MAT_ARMOR_DARK : MAT_WOOD);
    stock.position.set(0, 0.015, -0.09);
    sg.add(barrel, receiver, stock);
    weaponGroup.add(sg);
    weaponMeshes.SHOTGUN = sg;
  }

  let hammerMesh: THREE.Group | undefined;
  if (opts.isPlayer) {
    hammerMesh = new THREE.Group();
    const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 8), MAT_LEATHER_TAN);
    hHandle.rotation.x = Math.PI / 2;
    hHandle.position.set(0, 0.035, 0.06);
    const hHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.10, 0.17),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    hHead.position.set(0, 0.035, 0.22);
    hammerMesh.add(hHandle, hHead);
    hammerMesh.visible = false;
    weaponGroup.add(hammerMesh);
  }

  // 5. Articulated Realistic Legs + Thigh Armor Guards + Combat Boots / Sandals
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.03, 0);
    pelvis.add(hip);

    const legMat = isSwimwear ? limbSkinMat : pantsMat;
    const thigh = new THREE.Mesh(GEO.thigh, legMat);
    thigh.castShadow = true;
    hip.add(thigh);

    if (isSwimwear && isMale) {
      const boardShortSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.084, 0.24, 14), bikiniMat);
      boardShortSleeve.position.set(0, -0.11, 0);
      hip.add(boardShortSleeve);
    }

    if (isArmored) {
      const thighGuard = new THREE.Mesh(GEO.thighPlate, MAT_ARMOR_PLATE);
      thighGuard.position.set(0, -0.22, 0.008);
      thighGuard.castShadow = true;
      hip.add(thighGuard);
    } else if (side === -1 && opts.isPolice) {
      const holsterStrap = new THREE.Mesh(GEO.holsterStrap, MAT_BELT);
      holsterStrap.rotation.x = Math.PI / 2;
      holsterStrap.position.set(0, -0.16, 0);
      hip.add(holsterStrap);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(GEO.kneeSphere, isArmored ? MAT_ARMOR_DARK : legMat);
    knee.add(kneeCap);

    const calf = new THREE.Mesh(GEO.calf, legMat);
    calf.castShadow = true;
    knee.add(calf);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.42, 0);
    knee.add(ankle);

    // Casual sneakers or beach sandals in swimwear
    const shoeUpperMat = isSwimwear
      ? limbSkinMat
      : isArmored
        ? MAT_SHOE_DARK
        : new THREE.MeshStandardMaterial({ color: 0x202227, roughness: 0.62 });
    const shoeCollar = new THREE.Mesh(GEO.bootCuff, shoeUpperMat);
    shoeCollar.rotation.x = Math.PI / 2;
    shoeCollar.position.set(0, 0.008, 0);

    const shoeUpper = new THREE.Mesh(GEO.bootUpper, shoeUpperMat);
    shoeUpper.position.set(0, 0.006, 0);
    shoeUpper.scale.set(1, 0.85, 1.02);
    shoeUpper.castShadow = true;

    const shoeSole = new THREE.Mesh(GEO.bootSole, isArmored ? MAT_ARMOR_DARK : MAT_SHOE_SOLE);
    shoeSole.position.set(0, -0.04, 0);

    ankle.add(shoeCollar, shoeUpper, shoeSole);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    root,
    pelvis,
    spine,
    chestGroup,
    head,
    eyelidL,
    eyelidR,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightAnkle: rightLeg.ankle,
    weaponGroup,
    weaponMeshes,
    coffeeCup,
    phoneProp,
    cameraProp,
    cricketBatProp,
    jacketMat,
    shirtMat,
    pantsMat,
    hairMat,
    skinMat,
    limbSkinMat,
    capeMesh,
    capeMat,
    chestEmblemMesh,
    chestEmblemMat,
    helmetGroup,
    helmetMat,
    helmetVisorMat,
    eyeGlowL,
    eyeGlowR,
    eyeGlowMat,
    hammerMesh,
    hairGroup,
  };
}

export function updateHumanAnimation(
  rig: HumanRig,
  opts: {
    timeSec: number;
    walkCycle: number;
    isMoving: boolean;
    sprinting: boolean;
    moveSpeedNorm?: number;
    isGrounded?: boolean;
    jumpVelY?: number;
    landingBounce?: number;
    aiming: boolean;
    weapon: WeaponId;
    routine?: CitizenRoutine;
    ridingPose?: RiderPosture;
    pedalPhase?: number;
    steerAngle?: number;
    isSwimming?: boolean;
    isFlying?: boolean;
    meleeKind?: 'PUNCH' | 'SUPER_PUNCH' | 'SUPER_KICK' | null;
    meleeTimer?: number;
    powerCastKind?: PowerActionKind | null;
    powerCastTimer?: number;
    isDying?: boolean;
    deathProgress?: number;
    phaseOffset: number;
  }
) {
  // 1. Continuous Physiological Breathing + Natural Eye Blinking
  const breathRate = opts.isDying ? 0 : opts.isMoving ? (opts.sprinting ? 4.8 : 3.4) : 1.9;
  const breath = opts.isDying ? 0 : Math.sin(opts.timeSec * breathRate + opts.phaseOffset);
  const breathAmp = opts.isMoving ? 0.024 : 0.015;
  rig.chestGroup.scale.set(
    1 + breath * breathAmp,
    1 + breath * 0.008,
    1 + breath * breathAmp * 1.35
  );

  const blinkCycle = (opts.timeSec + opts.phaseOffset * 1.7) % 4.1;
  const blinkAmt = opts.isDying ? 0.65 : blinkCycle < 0.14 ? Math.sin((blinkCycle / 0.14) * Math.PI) * 0.62 : 0;
  rig.eyelidL.rotation.x = -0.58 + blinkAmt;
  rig.eyelidR.rotation.x = -0.58 + blinkAmt;

  if (rig.coffeeCup) {
    rig.coffeeCup.visible = opts.routine === 'COFFEE_BREAK';
  }
  if (rig.phoneProp) {
    rig.phoneProp.visible = opts.routine === 'PHONE_CALL' || opts.routine === 'WITNESS_CALL';
  }
  if (rig.cameraProp) {
    rig.cameraProp.visible = opts.routine === 'ZOO_PHOTO';
  }
  if (rig.cricketBatProp) {
    rig.cricketBatProp.visible = opts.routine === 'PARK_CRICKET';
  }

  const isRiding = Boolean(opts.ridingPose && opts.ridingPose !== 'NONE');
  (['PISTOL', 'UZI', 'SHOTGUN'] as WeaponId[]).forEach((wid) => {
    const m = rig.weaponMeshes[wid];
    if (m) m.visible = !isRiding && !opts.isSwimming && !opts.isDying && opts.weapon === wid;
  });

  // Reset hip flare / pelvis offsets before computing pose
  rig.pelvis.position.x = 0;
  rig.pelvis.position.z = 0;
  rig.pelvis.rotation.x = 0;
  rig.pelvis.rotation.y = 0;
  rig.pelvis.rotation.z = 0;
  rig.leftHip.rotation.z = 0;
  rig.rightHip.rotation.z = 0;

  if (rig.capeMesh) {
    rig.capeMesh.rotation.x = opts.isFlying ? 0.52 + Math.sin(opts.timeSec * 12) * 0.08 : opts.isMoving ? 0.25 + Math.sin(opts.timeSec * 7) * 0.05 : 0.08;
  }

  // 0A. Character Death Collapse Animation (WASTED)
  if (opts.isDying) {
    const dp = THREE.MathUtils.clamp(opts.deathProgress ?? 1, 0, 1);
    const ease = 1 - Math.pow(1 - dp, 2.5);
    rig.pelvis.position.set(0, THREE.MathUtils.lerp(0.92, 0.20, ease), 0);
    rig.pelvis.rotation.set(-ease * Math.PI * 0.48, 0, ease * 0.18);
    rig.spine.rotation.set(ease * 0.16, 0, -ease * 0.08);
    rig.head.rotation.set(ease * 0.25, ease * 0.28, 0);

    rig.leftShoulder.rotation.set(-0.18 * ease, 0, 0.72 * ease);
    rig.leftElbow.rotation.set(-0.45 * ease, 0, 0);
    rig.rightShoulder.rotation.set(-0.32 * ease, 0, -0.82 * ease);
    rig.rightElbow.rotation.set(-0.38 * ease, 0, 0);

    rig.leftHip.rotation.set(0.08 * ease, 0, 0.22 * ease);
    rig.leftKnee.rotation.set(0.28 * ease, 0, 0);
    rig.leftAnkle.rotation.set(0, 0, 0);
    rig.rightHip.rotation.set(-0.10 * ease, 0, -0.18 * ease);
    rig.rightKnee.rotation.set(0.18 * ease, 0, 0);
    rig.rightAnkle.rotation.set(0, 0, 0);
    return;
  }

  // 0AA. Superhero Melee & Signature Power Cast Poses
  if (opts.meleeTimer && opts.meleeTimer > 0 && opts.meleeKind) {
    const t = Math.sin(Math.min(1, opts.meleeTimer * 3.5) * Math.PI);
    if (opts.meleeKind === 'SUPER_KICK') {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.pelvis.rotation.set(-0.22 * t, -0.85 * t, -0.35 * t);
      rig.spine.rotation.set(-0.15 * t, 0.45 * t, 0);
      rig.head.rotation.set(0.1 * t, 0.35 * t, 0);
      rig.rightHip.rotation.set(-1.55 * t, 0, -0.42 * t);
      rig.rightKnee.rotation.set(0.15, 0, 0);
      rig.leftHip.rotation.set(0.18 * t, 0, 0);
      rig.leftKnee.rotation.set(0.12, 0, 0);
      rig.leftShoulder.rotation.set(-0.5 * t, 0, 0.65 * t);
      rig.rightShoulder.rotation.set(0.4 * t, 0, -0.55 * t);
      return;
    } else {
      // SUPER_PUNCH / PUNCH forward lunge
      rig.pelvis.position.set(0, 0.90, 0);
      rig.pelvis.rotation.set(0.12 * t, -0.55 * t, 0);
      rig.spine.rotation.set(0.24 * t, -0.35 * t, 0);
      rig.head.rotation.set(-0.10 * t, 0.50 * t, 0);
      rig.rightShoulder.rotation.set(-1.58 * t, -0.1, -0.15);
      rig.rightElbow.rotation.set(-0.08, 0, 0);
      rig.leftShoulder.rotation.set(0.55 * t, 0, 0.25);
      rig.leftElbow.rotation.set(-1.1, 0, 0);
      rig.leftHip.rotation.set(-0.45 * t, 0, 0);
      rig.leftKnee.rotation.set(0.55 * t, 0, 0);
      rig.rightHip.rotation.set(0.42 * t, 0, 0);
      rig.rightKnee.rotation.set(0.22 * t, 0, 0);
      return;
    }
  }

  if (opts.powerCastTimer && opts.powerCastTimer > 0 && opts.powerCastKind && opts.powerCastKind !== 'NONE') {
    const t = Math.sin(Math.min(1, opts.powerCastTimer * 3.0) * Math.PI);
    rig.pelvis.position.set(0, 0.92, 0);
    rig.spine.rotation.set(opts.powerCastKind === 'SEISMIC_SLAM' ? 0.55 * t : -0.12 * t, 0, 0);
    rig.leftShoulder.rotation.set(-1.50 * t, 0.08, 0.14);
    rig.leftElbow.rotation.set(-0.12, 0, 0);
    rig.rightShoulder.rotation.set(-1.50 * t, -0.08, -0.14);
    rig.rightElbow.rotation.set(-0.12, 0, 0);
    rig.leftHip.rotation.set(-0.20 * t, 0, 0.10);
    rig.rightHip.rotation.set(0.18 * t, 0, -0.10);
    rig.leftKnee.rotation.set(0.25 * t, 0, 0);
    rig.rightKnee.rotation.set(0.20 * t, 0, 0);
    return;
  }

  // 0AB. Superhero Aerial Hover / Supersonic Flight Pose
  if (opts.isFlying && !isRiding) {
    const hoverBob = Math.sin(opts.timeSec * 3.4) * 0.05;
    if (opts.isMoving) {
      // Superman / Iron Man horizontal forward flight pose
      rig.pelvis.position.set(0, 0.96 + hoverBob, 0);
      rig.pelvis.rotation.set(opts.sprinting ? 1.18 : 0.86, 0, 0);
      rig.spine.rotation.set(-0.18, 0, 0);
      rig.head.rotation.set(-0.78, 0, 0);
      rig.leftShoulder.rotation.set(-2.65, 0.08, 0.16);
      rig.leftElbow.rotation.set(-0.15, 0, 0);
      rig.rightShoulder.rotation.set(-2.65, -0.08, -0.16);
      rig.rightElbow.rotation.set(-0.15, 0, 0);
      rig.leftHip.rotation.set(0.14, 0, 0.04);
      rig.rightHip.rotation.set(0.06, 0, -0.04);
      rig.leftKnee.rotation.set(0.18, 0, 0);
      rig.rightKnee.rotation.set(0.10, 0, 0);
    } else {
      // Heroic upright hover pose
      rig.pelvis.position.set(0, 0.95 + hoverBob, 0);
      rig.pelvis.rotation.set(0.08, 0, 0);
      rig.spine.rotation.set(-0.06, 0, 0);
      rig.head.rotation.set(0.06, Math.sin(opts.timeSec * 0.9) * 0.15, 0);
      rig.leftShoulder.rotation.set(-0.22, 0.08, 0.28);
      rig.leftElbow.rotation.set(-0.32, 0, 0);
      rig.rightShoulder.rotation.set(-0.22, -0.08, -0.28);
      rig.rightElbow.rotation.set(-0.32, 0, 0);
      rig.leftHip.rotation.set(-0.12, 0, 0.08);
      rig.leftKnee.rotation.set(0.32, 0, 0);
      rig.rightHip.rotation.set(0.06, 0, -0.08);
      rig.rightKnee.rotation.set(0.12, 0, 0);
    }
    return;
  }

  // 0B. 3D Ocean Swimming Animation (Freestyle Crawl + Treading Water)
  if (opts.isSwimming) {
    const t = opts.timeSec;
    if (opts.isMoving) {
      const sc = opts.walkCycle * 1.15;
      const bodyRoll = Math.sin(sc) * 0.24;
      rig.pelvis.position.set(0, 0.14 + Math.sin(sc * 2) * 0.04, 0);
      rig.pelvis.rotation.set(Math.PI * 0.44, 0, bodyRoll);
      rig.spine.rotation.set(-0.16, -bodyRoll * 0.4, 0);
      rig.head.rotation.set(-0.72, Math.sin(sc) * 0.22, 0);

      // Alternating full overhead freestyle crawl strokes
      rig.leftShoulder.rotation.set(-sc, 0.12, 0.24);
      rig.leftElbow.rotation.set(-0.35 - Math.max(0, Math.sin(sc)) * 0.55, 0, 0);
      rig.rightShoulder.rotation.set(-sc - Math.PI, -0.12, -0.24);
      rig.rightElbow.rotation.set(-0.35 - Math.max(0, -Math.sin(sc)) * 0.55, 0, 0);

      // Rapid flutter kicks
      const fk = Math.sin(sc * 2.1) * 0.46;
      rig.leftHip.rotation.set(fk, 0, 0.08);
      rig.rightHip.rotation.set(-fk, 0, -0.08);
      rig.leftKnee.rotation.set(Math.max(0.08, 0.28 - Math.cos(sc * 2.1) * 0.24), 0, 0);
      rig.rightKnee.rotation.set(Math.max(0.08, 0.28 + Math.cos(sc * 2.1) * 0.24), 0, 0);
      rig.leftAnkle.rotation.set(0.35, 0, 0);
      rig.rightAnkle.rotation.set(0.35, 0, 0);
    } else {
      // Treading water upright at chest depth
      const bob = Math.sin(t * 2.8) * 0.05;
      rig.pelvis.position.set(0, -0.14 + bob, 0);
      rig.pelvis.rotation.set(0.12, 0, 0);
      rig.spine.rotation.set(0.05, 0, 0);
      rig.head.rotation.set(-0.08, Math.sin(t * 0.9) * 0.22, 0);

      const scull = Math.sin(t * 3.4);
      rig.leftShoulder.rotation.set(-0.85, 0.25 + scull * 0.35, 0.55 + scull * 0.22);
      rig.leftElbow.rotation.set(-0.65, 0, 0);
      rig.rightShoulder.rotation.set(-0.85, -0.25 - scull * 0.35, -0.55 - scull * 0.22);
      rig.rightElbow.rotation.set(-0.65, 0, 0);

      const kick = Math.sin(t * 4.2) * 0.38;
      rig.leftHip.rotation.set(-0.35 + kick, 0, 0.10);
      rig.rightHip.rotation.set(-0.35 - kick, 0, -0.10);
      rig.leftKnee.rotation.set(0.65 - kick * 0.5, 0, 0);
      rig.rightKnee.rotation.set(0.65 + kick * 0.5, 0, 0);
      rig.leftAnkle.rotation.set(0.25, 0, 0);
      rig.rightAnkle.rotation.set(0.25, 0, 0);
    }
    return;
  }

  if (isRiding && opts.ridingPose) {
    const steer = opts.steerAngle ?? 0;
    const ped = opts.pedalPhase ?? 0;

    if (opts.ridingPose === 'HORSE_RIDE') {
      // Saddle riding pose: upright with gallop bounce, knees gripping flank, hands on reins
      const gallopBob = opts.isMoving ? Math.sin(opts.walkCycle * 1.4) * 0.05 : Math.sin(opts.timeSec * 2.0) * 0.012;
      const forwardLean = opts.sprinting ? 0.24 : opts.isMoving ? 0.12 : 0.02;
      rig.pelvis.position.set(0, 0.04 + gallopBob, 0);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.spine.rotation.set(forwardLean, steer * 0.12, 0);
      rig.head.rotation.set(-forwardLean * 0.5, steer * 0.38, 0);

      rig.leftShoulder.rotation.set(-0.72, 0.12, 0.16);
      rig.leftElbow.rotation.set(-0.58, 0, 0);
      rig.rightShoulder.rotation.set(-0.72, -0.12, -0.16);
      rig.rightElbow.rotation.set(-0.58, 0, 0);

      rig.leftHip.rotation.set(-0.72, 0, 0.36);
      rig.leftKnee.rotation.set(0.92, 0, 0);
      rig.leftAnkle.rotation.set(-0.14, 0, 0);

      rig.rightHip.rotation.set(-0.72, 0, -0.36);
      rig.rightKnee.rotation.set(0.92, 0, 0);
      rig.rightAnkle.rotation.set(-0.14, 0, 0);
      return;
    }

    if (opts.ridingPose === 'BICYCLE') {
      // Cyclist leaning onto handlebars with animated leg crank pedaling
      rig.pelvis.position.set(0, 0.82, -0.25);
      rig.pelvis.rotation.set(0, 0, Math.sin(ped) * 0.03);
      rig.spine.rotation.set(0.32, 0, 0);
      rig.head.rotation.set(-0.24, steer * 0.45, 0);

      rig.leftShoulder.rotation.set(-0.98, 0.06, 0.14);
      rig.leftElbow.rotation.set(-0.28, 0, 0);
      rig.rightShoulder.rotation.set(-0.98, -0.06, -0.14);
      rig.rightElbow.rotation.set(-0.28, 0, 0);

      const lp = ped;
      const rp = ped + Math.PI;
      rig.leftHip.rotation.set(-0.82 + Math.sin(lp) * 0.44, 0, 0.08);
      rig.leftKnee.rotation.set(1.06 - Math.sin(lp) * 0.50, 0, 0);
      rig.leftAnkle.rotation.set(-0.18 + Math.cos(lp) * 0.22, 0, 0);

      rig.rightHip.rotation.set(-0.82 + Math.sin(rp) * 0.44, 0, -0.08);
      rig.rightKnee.rotation.set(1.06 - Math.sin(rp) * 0.50, 0, 0);
      rig.rightAnkle.rotation.set(-0.18 + Math.cos(rp) * 0.22, 0, 0);
      return;
    }

    if (opts.ridingPose === 'SPORT_BIKE') {
      // Aggressive Hayabusa aerodynamic crouch
      rig.pelvis.position.set(0, 0.78, -0.32);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.spine.rotation.set(0.46, steer * 0.14, 0);
      rig.head.rotation.set(-0.34, steer * 0.55, 0);

      rig.leftShoulder.rotation.set(-1.08, 0.05, 0.18);
      rig.leftElbow.rotation.set(-0.34, 0, 0);
      rig.rightShoulder.rotation.set(-1.08, -0.05, -0.18);
      rig.rightElbow.rotation.set(-0.34, 0, 0);

      rig.leftHip.rotation.set(-1.02, 0, 0.22);
      rig.leftKnee.rotation.set(1.68, 0, 0);
      rig.leftAnkle.rotation.set(-0.25, 0, 0);

      rig.rightHip.rotation.set(-1.02, 0, -0.22);
      rig.rightKnee.rotation.set(1.68, 0, 0);
      rig.rightAnkle.rotation.set(-0.25, 0, 0);
      return;
    }

    if (opts.ridingPose === 'CRUISER_BIKE') {
      // Relaxed Harley cruiser upright / laid-back posture
      rig.pelvis.position.set(0, 0.62, -0.32);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.spine.rotation.set(-0.08, steer * 0.12, 0);
      rig.head.rotation.set(0.08, steer * 0.50, 0);

      rig.leftShoulder.rotation.set(-0.86, 0.08, 0.24);
      rig.leftElbow.rotation.set(-0.36, 0, 0);
      rig.rightShoulder.rotation.set(-0.86, -0.08, -0.24);
      rig.rightElbow.rotation.set(-0.36, 0, 0);

      rig.leftHip.rotation.set(-0.78, 0, 0.20);
      rig.leftKnee.rotation.set(0.84, 0, 0);
      rig.leftAnkle.rotation.set(-0.10, 0, 0);

      rig.rightHip.rotation.set(-0.78, 0, -0.20);
      rig.rightKnee.rotation.set(0.84, 0, 0);
      rig.rightAnkle.rotation.set(-0.10, 0, 0);
      return;
    }

    if (opts.ridingPose === 'SCOOTER') {
      // Upright Vespa commuter stance with knees tucked onto floorboard
      rig.pelvis.position.set(0, 0.68, -0.26);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.spine.rotation.set(0.08, steer * 0.10, 0);
      rig.head.rotation.set(-0.04, steer * 0.45, 0);

      rig.leftShoulder.rotation.set(-0.80, 0.06, 0.14);
      rig.leftElbow.rotation.set(-0.42, 0, 0);
      rig.rightShoulder.rotation.set(-0.80, -0.06, -0.14);
      rig.rightElbow.rotation.set(-0.42, 0, 0);

      rig.leftHip.rotation.set(-1.18, 0, 0.08);
      rig.leftKnee.rotation.set(1.36, 0, 0);
      rig.leftAnkle.rotation.set(-0.12, 0, 0);

      rig.rightHip.rotation.set(-1.18, 0, -0.08);
      rig.rightKnee.rotation.set(1.36, 0, 0);
      rig.rightAnkle.rotation.set(-0.12, 0, 0);
      return;
    }

    if (opts.ridingPose === 'DIRT_BIKE') {
      // Motocross attack stance with wide elbows
      rig.pelvis.position.set(0, 0.84, -0.22);
      rig.pelvis.rotation.set(0, 0, 0);
      rig.spine.rotation.set(0.24, steer * 0.16, 0);
      rig.head.rotation.set(-0.18, steer * 0.55, 0);

      rig.leftShoulder.rotation.set(-0.92, 0.08, 0.28);
      rig.leftElbow.rotation.set(-0.56, 0, 0);
      rig.rightShoulder.rotation.set(-0.92, -0.08, -0.28);
      rig.rightElbow.rotation.set(-0.56, 0, 0);

      rig.leftHip.rotation.set(-0.88, 0, 0.24);
      rig.leftKnee.rotation.set(1.32, 0, 0);
      rig.leftAnkle.rotation.set(-0.18, 0, 0);

      rig.rightHip.rotation.set(-0.88, 0, -0.24);
      rig.rightKnee.rotation.set(1.32, 0, 0);
      rig.rightAnkle.rotation.set(-0.18, 0, 0);
      return;
    }

    // SEATED_CAR / SEATED_TRUCK / CONVERTIBLE (root positioned at vehicle driverSeatOffset)
    const isTruckPose = opts.ridingPose === 'SEATED_TRUCK';
    const isCarPose = opts.ridingPose === 'SEATED_CAR';
    rig.pelvis.position.set(0, 0, 0);
    rig.pelvis.rotation.set(0, 0, 0);
    rig.spine.rotation.set(isCarPose ? -0.16 : isTruckPose ? -0.05 : -0.08, steer * 0.10, 0);
    rig.head.rotation.set(isCarPose ? 0.14 : 0.04, steer * 0.35, 0);

    // Hands gripping steering wheel directly in front of chest
    rig.leftShoulder.rotation.set(-0.92, 0.10, 0.12 - steer * 0.22);
    rig.leftElbow.rotation.set(-0.48, 0, 0);
    rig.rightShoulder.rotation.set(-0.92, -0.10, -0.12 - steer * 0.22);
    rig.rightElbow.rotation.set(-0.48, 0, 0);

    rig.leftHip.rotation.set(isTruckPose ? -1.25 : -1.38, 0, 0.08);
    rig.leftKnee.rotation.set(isTruckPose ? 1.25 : 1.32, 0, 0);
    rig.leftAnkle.rotation.set(0, 0, 0);

    rig.rightHip.rotation.set(isTruckPose ? -1.25 : -1.38, 0, -0.08);
    rig.rightKnee.rotation.set(isTruckPose ? 1.25 : 1.32, 0, 0);
    rig.rightAnkle.rotation.set(0, 0, 0);
    return;
  }

  const grounded = opts.isGrounded !== false;
  const landingDip = opts.landingBounce ? Math.sin((opts.landingBounce / 0.18) * Math.PI) : 0;

  // 2. Airborne Jump / Fall Pose (Takeoff -> Apex -> Descent Prep)
  if (!grounded) {
    const vy = opts.jumpVelY ?? 0;
    const ascendT = THREE.MathUtils.clamp((vy + 2.0) / 8.0, 0, 1); // 1 = rising takeoff, 0 = falling prep

    rig.pelvis.position.y = 0.90;
    rig.pelvis.rotation.y = THREE.MathUtils.lerp(0, 0.10, ascendT);
    rig.pelvis.rotation.z = 0;
    rig.spine.rotation.y = THREE.MathUtils.lerp(0, -0.10, ascendT);
    rig.spine.rotation.x = THREE.MathUtils.lerp(0.16, -0.04, ascendT);

    // Asymmetric athletic jump stride on takeoff -> balanced landing tuck on descent
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(-0.42, -0.82, ascendT);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(-0.28, 0.36, ascendT);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(0.68, 1.16, ascendT);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(0.55, 0.24, ascendT);
    rig.leftAnkle.rotation.x = THREE.MathUtils.lerp(-0.18, 0.25, ascendT);
    rig.rightAnkle.rotation.x = THREE.MathUtils.lerp(-0.18, 0.35, ascendT);

    // Arms counter-swing upward on launch, flare outward for balance on drop
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(-0.45, -1.05, ascendT);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(0.38, 0.16, ascendT);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(-0.65, -0.95, ascendT);

    if (opts.aiming && opts.weapon !== 'FISTS') {
      rig.rightShoulder.rotation.x = -1.45;
      rig.rightShoulder.rotation.z = -0.04;
      rig.rightElbow.rotation.x = -0.14;
    } else {
      rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(-0.45, -0.58, ascendT);
      rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(-0.38, -0.20, ascendT);
      rig.rightElbow.rotation.x = THREE.MathUtils.lerp(-0.65, -0.80, ascendT);
    }

    rig.head.rotation.y = 0;
    rig.head.rotation.x = THREE.MathUtils.lerp(0.08, -0.08, ascendT);
    return;
  }

  // 3. Grounded Walk / Athletic Sprint Run / Idle
  if (opts.isMoving) {
    const c = opts.walkCycle;
    const speedBlend = opts.moveSpeedNorm ?? (opts.sprinting ? 1.0 : 0.55);
    const runT = opts.sprinting ? 1.0 : THREE.MathUtils.clamp((speedBlend - 0.55) / 0.45, 0, 0.35);
    const strideAmp = THREE.MathUtils.lerp(0.46, 0.78, runT);
    const armAmp = THREE.MathUtils.lerp(0.38, 0.74, runT);

    rig.pelvis.position.y =
      0.91 + Math.abs(Math.sin(c)) * THREE.MathUtils.lerp(0.022, 0.055, runT) - landingDip * 0.10;
    rig.pelvis.rotation.y = Math.sin(c) * THREE.MathUtils.lerp(0.07, 0.11, runT);
    rig.pelvis.rotation.z = Math.cos(c) * THREE.MathUtils.lerp(0.022, 0.036, runT);
    rig.spine.rotation.y = -Math.sin(c) * THREE.MathUtils.lerp(0.08, 0.13, runT);
    rig.spine.rotation.x = THREE.MathUtils.lerp(0.04, 0.22, runT) + landingDip * 0.12;

    const lHip = Math.sin(c) * strideAmp;
    const rHip = -Math.sin(c) * strideAmp;
    rig.leftHip.rotation.x = lHip;
    rig.rightHip.rotation.x = rHip;

    const kneeAmp = THREE.MathUtils.lerp(0.50, 1.04, runT);
    rig.leftKnee.rotation.x = Math.max(0.05, -Math.cos(c) * kneeAmp) + landingDip * 0.42;
    rig.rightKnee.rotation.x = Math.max(0.05, Math.cos(c) * kneeAmp) + landingDip * 0.42;
    rig.leftAnkle.rotation.x = Math.sin(c + 0.5) * THREE.MathUtils.lerp(0.14, 0.24, runT);
    rig.rightAnkle.rotation.x = -Math.sin(c + 0.5) * THREE.MathUtils.lerp(0.14, 0.24, runT);

    rig.leftShoulder.rotation.x = -lHip * armAmp;
    rig.leftShoulder.rotation.z = 0.09;
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(
      -0.28 - Math.max(0, Math.sin(c)) * 0.22,
      -1.18 - Math.max(0, Math.sin(c)) * 0.28,
      runT
    );

    if (opts.aiming && opts.weapon !== 'FISTS') {
      rig.rightShoulder.rotation.x = -1.45;
      rig.rightShoulder.rotation.z = -0.04;
      rig.rightElbow.rotation.x = -0.14;
    } else if (opts.routine === 'COFFEE_BREAK') {
      rig.rightShoulder.rotation.x = -0.45;
      rig.rightShoulder.rotation.z = -0.08;
      rig.rightElbow.rotation.x = -0.95;
    } else if (opts.routine === 'PHONE_CALL' || opts.routine === 'WITNESS_CALL') {
      rig.rightShoulder.rotation.x = -0.95;
      rig.rightShoulder.rotation.z = -0.18;
      rig.rightElbow.rotation.x = -1.85;
    } else {
      rig.rightShoulder.rotation.x = -rHip * armAmp;
      rig.rightShoulder.rotation.z = -0.09;
      rig.rightElbow.rotation.x = THREE.MathUtils.lerp(
        -0.28 - Math.max(0, -Math.sin(c)) * 0.22,
        -1.18 - Math.max(0, -Math.sin(c)) * 0.28,
        runT
      );
    }

    rig.head.rotation.y = Math.sin(c * 0.5) * 0.035;
    rig.head.rotation.x = -THREE.MathUtils.lerp(0, 0.08, runT);
  } else {
    rig.pelvis.position.y = 0.92 + breath * 0.004 - landingDip * 0.12;
    rig.pelvis.rotation.y = 0;
    rig.pelvis.rotation.z = Math.sin(opts.timeSec * 0.6 + opts.phaseOffset) * 0.012;
    rig.spine.rotation.y = 0;
    rig.spine.rotation.x = 0.015 + breath * 0.010 + landingDip * 0.14;

    rig.leftHip.rotation.x = 0.025 - landingDip * 0.24;
    rig.rightHip.rotation.x = -0.025 - landingDip * 0.24;
    rig.leftKnee.rotation.x = 0.035 + landingDip * 0.52;
    rig.rightKnee.rotation.x = 0.045 + landingDip * 0.52;
    rig.leftAnkle.rotation.x = -landingDip * 0.22;
    rig.rightAnkle.rotation.x = -landingDip * 0.22;

    if (opts.routine === 'TAXI_WAITING') {
      rig.leftShoulder.rotation.x = 0.04;
      rig.leftShoulder.rotation.z = 0.09;
      rig.leftElbow.rotation.x = -0.2;
      rig.rightShoulder.rotation.x = -2.2 + Math.sin(opts.timeSec * 6 + opts.phaseOffset) * 0.35;
      rig.rightShoulder.rotation.z = -0.22;
      rig.rightElbow.rotation.x = -0.35;
      rig.head.rotation.y = Math.sin(opts.timeSec * 1.6 + opts.phaseOffset) * 0.25;
    } else if (opts.routine === 'WITNESS_CALL' || opts.routine === 'PHONE_CALL') {
      rig.leftShoulder.rotation.x = -0.20 + Math.sin(opts.timeSec * 2.8 + opts.phaseOffset) * 0.12;
      rig.leftShoulder.rotation.z = 0.12;
      rig.leftElbow.rotation.x = -0.65;
      rig.rightShoulder.rotation.x = -0.95;
      rig.rightShoulder.rotation.z = -0.18;
      rig.rightElbow.rotation.x = -1.88;
      rig.head.rotation.y = Math.sin(opts.timeSec * 2.2 + opts.phaseOffset) * 0.26;
    } else if (opts.routine === 'ZOO_PHOTO') {
      // Holding camera with both hands up to eye level & snapping photos
      const snap = Math.max(0, Math.sin(opts.timeSec * 1.6 + opts.phaseOffset));
      rig.leftShoulder.rotation.x = -1.15 - snap * 0.15;
      rig.leftShoulder.rotation.z = -0.15;
      rig.leftElbow.rotation.x = -1.35;
      rig.rightShoulder.rotation.x = -1.18 - snap * 0.15;
      rig.rightShoulder.rotation.z = 0.15;
      rig.rightElbow.rotation.x = -1.38;
      rig.head.rotation.y = Math.sin(opts.timeSec * 0.9 + opts.phaseOffset) * 0.22;
      rig.head.rotation.x = 0.08;
    } else if (opts.routine === 'PARK_CRICKET') {
      // Park batsman stance & rhythmic bat swing
      const swing = Math.max(0, Math.sin(opts.timeSec * 2.6 + opts.phaseOffset));
      rig.spine.rotation.x = 0.14;
      rig.spine.rotation.y = 0.35 - swing * 0.65;
      rig.leftHip.rotation.x = -0.22;
      rig.leftKnee.rotation.x = 0.28;
      rig.rightHip.rotation.x = 0.18;
      rig.rightKnee.rotation.x = 0.20;
      rig.leftShoulder.rotation.x = -0.75 - swing * 0.55;
      rig.leftShoulder.rotation.z = 0.12;
      rig.leftElbow.rotation.x = -0.85;
      rig.rightShoulder.rotation.x = -0.82 - swing * 0.65;
      rig.rightShoulder.rotation.z = -0.12;
      rig.rightElbow.rotation.x = -0.90;
      rig.head.rotation.y = -0.25 + swing * 0.3;
    } else if (opts.routine === 'BENCH_REST') {
      // Relaxed seated/park resting stance
      rig.pelvis.position.y = 0.64;
      rig.spine.rotation.x = -0.06;
      rig.leftHip.rotation.x = -1.25;
      rig.leftKnee.rotation.x = 1.25;
      rig.rightHip.rotation.x = -1.25;
      rig.rightKnee.rotation.x = 1.25;
      rig.leftShoulder.rotation.x = -0.15;
      rig.leftShoulder.rotation.z = 0.14;
      rig.leftElbow.rotation.x = -0.42;
      rig.rightShoulder.rotation.x = -0.15;
      rig.rightShoulder.rotation.z = -0.14;
      rig.rightElbow.rotation.x = -0.42;
      rig.head.rotation.y = Math.sin(opts.timeSec * 0.7 + opts.phaseOffset) * 0.25;
    } else if (opts.routine === 'KIDS_PLAY') {
      // Bouncy playful kid hop & wave
      const hop = Math.abs(Math.sin(opts.timeSec * 4.5 + opts.phaseOffset));
      rig.pelvis.position.y = 0.92 + hop * 0.08;
      rig.leftShoulder.rotation.x = -0.55 - hop * 0.6;
      rig.leftShoulder.rotation.z = 0.25;
      rig.rightShoulder.rotation.x = -0.55 - hop * 0.6;
      rig.rightShoulder.rotation.z = -0.25;
      rig.leftKnee.rotation.x = hop * 0.35;
      rig.rightKnee.rotation.x = hop * 0.35;
    } else if (opts.routine === 'BEACH_RELAX') {
      rig.leftShoulder.rotation.x = 0.05;
      rig.leftShoulder.rotation.z = 0.09;
      rig.leftElbow.rotation.x = -0.25;
      rig.rightShoulder.rotation.x = -1.25;
      rig.rightShoulder.rotation.z = -0.20;
      rig.rightElbow.rotation.x = -1.65;
      rig.head.rotation.y = Math.sin(opts.timeSec * 0.55 + opts.phaseOffset) * 0.32;
      rig.head.rotation.x = -0.05;
    } else if (opts.routine === 'CHATTING') {
      const g = Math.sin(opts.timeSec * 3.5 + opts.phaseOffset);
      rig.leftShoulder.rotation.x = -0.45 + g * 0.18;
      rig.leftShoulder.rotation.z = 0.14;
      rig.leftElbow.rotation.x = -0.95 + g * 0.25;
      rig.rightShoulder.rotation.x = -0.55 - g * 0.22;
      rig.rightShoulder.rotation.z = -0.16;
      rig.rightElbow.rotation.x = -1.05 - g * 0.25;
      rig.head.rotation.y = Math.sin(opts.timeSec * 1.4 + opts.phaseOffset) * 0.15;
      rig.head.rotation.x = Math.sin(opts.timeSec * 2.8 + opts.phaseOffset) * 0.05;
    } else if (opts.routine === 'COFFEE_BREAK') {
      const sip = Math.max(0, Math.sin(opts.timeSec * 1.1 + opts.phaseOffset));
      rig.leftShoulder.rotation.x = 0.02;
      rig.leftShoulder.rotation.z = 0.09;
      rig.leftElbow.rotation.x = -0.22;
      rig.rightShoulder.rotation.x = -0.55 - sip * 0.45;
      rig.rightShoulder.rotation.z = -0.10;
      rig.rightElbow.rotation.x = -1.1 - sip * 0.55;
      rig.head.rotation.y = Math.sin(opts.timeSec * 0.7 + opts.phaseOffset) * 0.14;
    } else if (opts.aiming && opts.weapon !== 'FISTS') {
      rig.leftShoulder.rotation.x = breath * 0.02;
      rig.leftShoulder.rotation.z = 0.09;
      rig.leftElbow.rotation.x = -0.18;
      rig.rightShoulder.rotation.x = -1.48;
      rig.rightShoulder.rotation.z = -0.04;
      rig.rightElbow.rotation.x = -0.12;
      rig.head.rotation.y = 0;
    } else {
      rig.leftShoulder.rotation.x = breath * 0.02;
      rig.leftShoulder.rotation.z = 0.09;
      rig.leftElbow.rotation.x = -0.20;
      rig.rightShoulder.rotation.x = breath * 0.02;
      rig.rightShoulder.rotation.z = -0.09;
      rig.rightElbow.rotation.x = -0.20;
      rig.head.rotation.y = Math.sin(opts.timeSec * 0.8 + opts.phaseOffset) * 0.20;
      rig.head.rotation.x = 0;
    }
  }
}
