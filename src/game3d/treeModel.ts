import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function createBarkTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#3b281a';
  ctx.fillRect(0, 0, 256, 256);

  // Vertical bark furrows and natural ridges
  for (let i = 0; i < 180; i++) {
    const x = (i * 17) % 256;
    const w = 2 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? '#26180f' : i % 2 === 0 ? '#4d3524' : '#5b402c';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,12,6,0.28)' : 'rgba(115,82,58,0.18)';
    ctx.fillRect((i * 79) % 254, (i * 131) % 250, 2, 7);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createLeafClusterTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Draw overlapping individual leaf silhouettes in natural dark forest greens
  // Irregular outer silhouette + interior ambient shadow for realistic canopy depth
  const leafColors = ['#102514', '#16321a', '#1d3f22', '#234a27', '#2b552c', '#18361b'];
  const cx = size / 2;
  const cy = size / 2;

  for (let i = 0; i < 190; i++) {
    const t = i / 190;
    const angle = i * 2.39996; // golden angle phyllotaxis distribution
    const radius = Math.sqrt(t) * (size * 0.36);
    const lx = cx + Math.cos(angle) * radius;
    const ly = cy + Math.sin(angle) * radius;
    const leafRot = angle + Math.sin(i * 1.7) * 0.6;
    const lw = 11 + (i % 7) * 2.2;
    const lh = 22 + (i % 5) * 3.0;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(leafRot);
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.5);
    ctx.quadraticCurveTo(lw * 0.65, -lh * 0.1, 0, lh * 0.5);
    ctx.quadraticCurveTo(-lw * 0.65, -lh * 0.1, 0, -lh * 0.5);
    ctx.closePath();
    ctx.fill();

    // Subtle central leaf vein
    ctx.strokeStyle = 'rgba(54, 96, 52, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.42);
    ctx.lineTo(0, lh * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createPalmFrondTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Central stem
  ctx.strokeStyle = '#334d22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w / 2, h);
  ctx.lineTo(w / 2, 10);
  ctx.stroke();

  // Feathery pinnate palm leaflets fanning off both sides
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const y = h - 18 - t * (h - 32);
    const span = Math.sin(t * Math.PI * 0.92) * 108 + 14;
    const droop = 16 + t * 14;
    for (const side of [-1, 1]) {
      ctx.fillStyle = i % 3 === 0 ? '#1b401e' : i % 2 === 0 ? '#244f25' : '#2d5c2b';
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.quadraticCurveTo(w / 2 + side * span * 0.55, y - droop * 0.6, w / 2 + side * span, y + droop * 0.4);
      ctx.quadraticCurveTo(w / 2 + side * span * 0.55, y + 6, w / 2, y + 5);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function buildTrunkAndBranchesGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Main gnarled tapered trunk with flared root base
  const trunk = new THREE.CylinderGeometry(0.16, 0.34, 2.7, 9, 3);
  trunk.translate(0, 1.35, 0);
  parts.push(trunk);

  // 4 organic diverging primary branches reaching into the canopy
  const branchSpecs = [
    { rx: 0.55, ry: 0.2, rz: 0.42, len: 1.85, y: 2.35 },
    { rx: -0.48, ry: 1.7, rz: -0.52, len: 1.75, y: 2.25 },
    { rx: 0.42, ry: 3.3, rz: -0.45, len: 1.65, y: 2.45 },
    { rx: -0.50, ry: 4.8, rz: 0.48, len: 1.70, y: 2.30 },
  ];
  for (const b of branchSpecs) {
    const br = new THREE.CylinderGeometry(0.055, 0.13, b.len, 7);
    br.translate(0, b.len * 0.5, 0);
    br.rotateX(b.rx);
    br.rotateZ(b.rz);
    br.rotateY(b.ry);
    br.translate(0, b.y, 0);
    parts.push(br);
  }

  const merged = mergeGeometries(parts, false);
  merged.computeVertexNormals();
  return merged;
}

function buildOrganicCanopyGeo(): THREE.BufferGeometry {
  // Multi-angled organic foliage clusters arranged asymmetrically around the branch tips
  // (Not a sphere / lollipop! Each cluster uses intersecting irregular leaf cards)
  const parts: THREE.BufferGeometry[] = [];
  const clusters: Array<[number, number, number, number]> = [
    [0.0, 4.15, 0.0, 2.25],
    [-0.95, 3.65, 0.65, 1.85],
    [1.05, 3.55, 0.55, 1.80],
    [0.35, 3.70, -1.02, 1.85],
    [-0.75, 3.45, -0.82, 1.70],
    [0.15, 4.75, 0.15, 1.65],
    [0.82, 4.15, -0.45, 1.55],
    [-0.65, 4.25, 0.48, 1.55],
  ];

  const baseCard = new THREE.PlaneGeometry(1, 1);
  clusters.forEach(([cx, cy, cz, scale], idx) => {
    for (let k = 0; k < 3; k++) {
      const card = baseCard.clone();
      card.scale(scale, scale * 0.92, 1);
      card.rotateY((k * Math.PI) / 3 + idx * 0.55);
      card.rotateX((k === 1 ? 0.45 : -0.35) + (idx % 2 === 0 ? 0.15 : -0.15));
      card.translate(cx, cy, cz);
      parts.push(card);
    }
  });

  const merged = mergeGeometries(parts, false);
  merged.computeVertexNormals();
  return merged;
}

function buildCurvedPalmTrunkGeo(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 1.5, 0.04),
    new THREE.Vector3(0.24, 3.1, 0.10),
    new THREE.Vector3(0.36, 4.55, 0.14),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, 0.18, 8, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const taper = THREE.MathUtils.lerp(1.35, 0.62, THREE.MathUtils.clamp(y / 4.6, 0, 1));
    const center = curve.getPoint(THREE.MathUtils.clamp(y / 4.6, 0, 1));
    pos.setX(i, center.x + (pos.getX(i) - center.x) * taper);
    pos.setZ(i, center.z + (pos.getZ(i) - center.z) * taper);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPalmFrondGeo(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1.15, 2.75, 2, 7);
  geo.translate(0, 1.375, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 2.75;
    // Arched droop outward & downward along +Z
    const archZ = y * 0.92;
    const archY = Math.sin(t * Math.PI * 0.72) * 0.58 - t * t * 0.72;
    const vFold = Math.abs(pos.getX(i)) * 0.16;
    pos.setXYZ(i, pos.getX(i), archY - vFold, archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createRealisticTrees(
  scene: THREE.Scene,
  treePositions: Array<{ x: number; y: number; z: number; scale: number }>,
  palmPositions: Array<{ x: number; y: number; z: number; scale: number; rotY: number }>,
  maxAniso: number,
  castShadows: boolean
) {
  const dummy = new THREE.Object3D();

  if (treePositions.length > 0) {
    const barkTex = createBarkTexture(maxAniso);
    const leafTex = createLeafClusterTexture(maxAniso);

    const trunkGeo = buildTrunkAndBranchesGeo();
    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      roughness: 0.94,
      metalness: 0.02,
    });

    const canopyGeo = buildOrganicCanopyGeo();
    const canopyMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.01,
    });

    const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    trunkMesh.castShadow = castShadows;
    canopyMesh.castShadow = castShadows;
    canopyMesh.receiveShadow = true;

    const tint = new THREE.Color();
    treePositions.forEach((tp, i) => {
      const rotY = (i * 1.91) % (Math.PI * 2);
      dummy.position.set(tp.x, tp.y - 0.08, tp.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(
        tp.scale * (0.94 + (i % 3) * 0.08),
        tp.scale * (0.92 + ((i + 1) % 3) * 0.09),
        tp.scale * (0.94 + ((i + 2) % 3) * 0.08)
      );
      dummy.updateMatrix();
      canopyMesh.setMatrixAt(i, dummy.matrix);

      // Natural deep olive / forest leaf tint variation (never neon green!)
      tint.setHSL(0.29 + (i % 4) * 0.015, 0.32, 0.68 + (i % 3) * 0.10);
      canopyMesh.setColorAt(i, tint);
    });

    trunkMesh.instanceMatrix.needsUpdate = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    trunkMesh.computeBoundingSphere();
    canopyMesh.computeBoundingSphere();
    scene.add(trunkMesh, canopyMesh);
  }

  if (palmPositions.length > 0) {
    const barkTex = createBarkTexture(maxAniso);
    const frondTex = createPalmFrondTexture(maxAniso);

    const pTrunkGeo = buildCurvedPalmTrunkGeo();
    const pTrunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      color: 0x8a7058,
      roughness: 0.92,
    });
    const pTrunkMesh = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, palmPositions.length);
    pTrunkMesh.castShadow = castShadows;

    const frondGeo = buildPalmFrondGeo();
    const frondMat = new THREE.MeshStandardMaterial({
      map: frondTex,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.84,
    });
    const frondsPerPalm = 7;
    const frondMesh = new THREE.InstancedMesh(frondGeo, frondMat, palmPositions.length * frondsPerPalm);
    frondMesh.castShadow = castShadows;

    palmPositions.forEach((pp, idx) => {
      dummy.position.set(pp.x, pp.y - 0.06, pp.z);
      dummy.rotation.set(0, pp.rotY, 0);
      dummy.scale.setScalar(pp.scale);
      dummy.updateMatrix();
      pTrunkMesh.setMatrixAt(idx, dummy.matrix);

      const sinR = Math.sin(pp.rotY);
      const cosR = Math.cos(pp.rotY);
      const tipLocalX = 0.36 * pp.scale;
      const tipLocalZ = 0.14 * pp.scale;
      const topX = pp.x + tipLocalX * cosR + tipLocalZ * sinR;
      const topY = pp.y + 4.48 * pp.scale;
      const topZ = pp.z - tipLocalX * sinR + tipLocalZ * cosR;

      for (let f = 0; f < frondsPerPalm; f++) {
        dummy.position.set(topX, topY, topZ);
        dummy.rotation.set(
          (f % 2 === 0 ? 0.12 : -0.06),
          pp.rotY + (f / frondsPerPalm) * Math.PI * 2,
          0
        );
        dummy.scale.setScalar(pp.scale * (0.92 + (f % 3) * 0.06));
        dummy.updateMatrix();
        frondMesh.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
      }
    });

    pTrunkMesh.instanceMatrix.needsUpdate = true;
    frondMesh.instanceMatrix.needsUpdate = true;
    pTrunkMesh.computeBoundingSphere();
    frondMesh.computeBoundingSphere();
    scene.add(pTrunkMesh, frondMesh);
  }
}
