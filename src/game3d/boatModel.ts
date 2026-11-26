import * as THREE from 'three';
import { BoatKind } from '../game/types';

export interface BoatRig {
  root: THREE.Group;
  hullGroup: THREE.Group;
  wakeMesh: THREE.Mesh;
  beaconL?: THREE.MeshStandardMaterial;
  beaconR?: THREE.MeshStandardMaterial;
  sailMesh?: THREE.Mesh;
}

const MAT_TEAK = new THREE.MeshStandardMaterial({ color: 0x8c5832, roughness: 0.78 });
const MAT_GLASS = new THREE.MeshPhysicalMaterial({
  color: 0x0f172a,
  roughness: 0.08,
  metalness: 0.35,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.8,
});
const MAT_WHITE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
const MAT_DARK = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.4 });
const MAT_CHROME = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, roughness: 0.18, metalness: 0.9 });
const MAT_SAIL = new THREE.MeshStandardMaterial({
  color: 0xfefce8,
  roughness: 0.75,
  side: THREE.DoubleSide,
});
const MAT_WAKE = new THREE.MeshBasicMaterial({
  color: 0xe0f2fe,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  side: THREE.DoubleSide,
});

function createHullMesh(length: number, width: number, height: number, mat: THREE.Material): THREE.Mesh {
  const hw = width * 0.5;
  const hl = length * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw * 0.78, -hl); // transom stern
  shape.lineTo(hw * 0.78, -hl);
  shape.quadraticCurveTo(hw * 1.04, -hl * 0.1, hw * 0.72, hl * 0.45);
  shape.quadraticCurveTo(hw * 0.35, hl * 0.88, 0, hl); // pointed bow
  shape.quadraticCurveTo(-hw * 0.35, hl * 0.88, -hw * 0.72, hl * 0.45);
  shape.quadraticCurveTo(-hw * 1.04, -hl * 0.1, -hw * 0.78, -hl);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: height * 0.22,
    bevelSize: width * 0.06,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height * 0.35, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createBoatRig(kind: BoatKind, colorHex: string, accentHex: string): BoatRig {
  const root = new THREE.Group();
  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.9,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.3 });

  let length = 5.5;
  let width = 2.0;
  let beaconL: THREE.MeshStandardMaterial | undefined;
  let beaconR: THREE.MeshStandardMaterial | undefined;
  let sailMesh: THREE.Mesh | undefined;

  if (kind === 'JETSKI') {
    length = 2.9;
    width = 1.15;
    hullGroup.add(createHullMesh(length, width, 0.42, hullMat));
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.85, 5, 8), MAT_DARK);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(0, 0.42, -0.15);
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.55), accentMat);
    cowl.position.set(0, 0.52, 0.55);
    cowl.rotation.x = -0.35;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), MAT_CHROME);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 0.72, 0.42);
    hullGroup.add(seat, cowl, handle);
  } else if (kind === 'SPEEDBOAT') {
    length = 6.2;
    width = 2.2;
    hullGroup.add(createHullMesh(length, width, 0.68, hullMat));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 4.0), MAT_TEAK);
    deck.position.set(0, 0.42, -0.2);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 0.95), MAT_GLASS);
    windshield.position.set(0, 0.66, 0.7);
    windshield.rotation.x = -0.45;
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.9), MAT_WHITE);
    sofa.position.set(0, 0.55, -1.5);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), MAT_DARK);
    engine.position.set(0, 0.42, -length * 0.5 - 0.12);
    hullGroup.add(deck, windshield, sofa, engine);
  } else if (kind === 'YACHT') {
    length = 12.5;
    width = 3.8;
    hullGroup.add(createHullMesh(length, width, 1.35, MAT_WHITE));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, 0.24, length * 0.78), accentMat);
    stripe.position.set(0, 0.42, -0.4);
    const teakDeck = new THREE.Mesh(new THREE.BoxGeometry(width * 0.75, 0.1, length * 0.72), MAT_TEAK);
    teakDeck.position.set(0, 0.92, -0.2);
    const lowerCabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 1.15, length * 0.45), MAT_WHITE);
    lowerCabin.position.set(0, 1.5, -0.6);
    const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.55, length * 0.42), MAT_GLASS);
    glassWrap.position.set(0, 1.62, -0.45);
    const flybridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.54, 0.65, length * 0.28), MAT_WHITE);
    flybridge.position.set(0, 2.35, -0.8);
    const radar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 12), MAT_WHITE);
    radar.position.set(0, 3.05, -0.8);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.65, 6), MAT_CHROME);
    mast.position.set(0, 2.75, -0.8);
    hullGroup.add(stripe, teakDeck, lowerCabin, glassWrap, flybridge, radar, mast);
  } else if (kind === 'SAILBOAT') {
    length = 8.8;
    width = 2.7;
    hullGroup.add(createHullMesh(length, width, 0.95, hullMat));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 6.2), MAT_TEAK);
    deck.position.set(0, 0.62, -0.1);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 2.8), MAT_WHITE);
    cabin.position.set(0, 0.9, -0.4);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 7.6, 8), MAT_CHROME);
    mast.position.set(0, 4.4, 0.35);
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6), MAT_CHROME);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 1.65, -1.4);

    // Triangular billowing main sail
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(-3.4, 0);
    sailShape.quadraticCurveTo(-1.2, 3.4, 0, 6.4);
    sailShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sailShape, 8);
    sailGeo.rotateY(Math.PI / 2);
    sailMesh = new THREE.Mesh(sailGeo, MAT_SAIL);
    sailMesh.position.set(0, 1.68, 0.3);
    sailMesh.castShadow = true;

    // Jib sail at bow
    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0);
    jibShape.lineTo(2.4, 0);
    jibShape.lineTo(0, 5.2);
    jibShape.closePath();
    const jibGeo = new THREE.ShapeGeometry(jibShape, 6);
    jibGeo.rotateY(Math.PI / 2);
    const jib = new THREE.Mesh(jibGeo, MAT_SAIL);
    jib.position.set(0.02, 1.5, 0.42);
    hullGroup.add(deck, cabin, mast, boom, sailMesh, jib);
  } else if (kind === 'FISHING_BOAT') {
    length = 8.4;
    width = 3.0;
    hullGroup.add(createHullMesh(length, width, 1.05, hullMat));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 6.4), MAT_TEAK);
    deck.position.set(0, 0.68, -0.2);
    const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 2.2), MAT_WHITE);
    wheelhouse.position.set(0, 1.4, 0.7);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.55, 1.85), MAT_GLASS);
    glass.position.set(0, 1.65, 0.85);
    const gantry = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6), MAT_DARK);
    gantry.position.set(0, 2.2, -1.8);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.8), accentMat);
    crate1.position.set(-0.5, 1.0, -1.6);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.75), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 }));
    crate2.position.set(0.5, 1.0, -2.1);
    hullGroup.add(deck, wheelhouse, glass, gantry, crate1, crate2);
  } else if (kind === 'CARGO_SHIP') {
    length = 20.5;
    width = 5.4;
    hullGroup.add(createHullMesh(length, width, 2.1, hullMat));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.15, 16.5), MAT_DARK);
    deck.position.set(0, 1.4, -0.4);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.4), MAT_WHITE);
    bridge.position.set(0, 3.0, -6.4);
    const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.75, 1.6), MAT_GLASS);
    bridgeWin.position.set(0, 4.0, -5.8);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.8, 10), accentMat);
    funnel.position.set(0, 5.2, -7.2);
    // Stacked colorful shipping containers
    const cColors = [0xdc2626, 0x0284c7, 0xd97706, 0x16a34a, 0x4338ca, 0x0f766e];
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= 1; col += 2) {
        const cont = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 1.3, 3.6),
          new THREE.MeshStandardMaterial({ color: cColors[(row * 2 + (col > 0 ? 1 : 0)) % cColors.length], roughness: 0.65 })
        );
        cont.position.set(col * 0.95, 2.1, -1.6 + row * 4.0);
        cont.castShadow = true;
        hullGroup.add(cont);
      }
    }
    hullGroup.add(deck, bridge, bridgeWin, funnel);
  } else {
    // PATROL_BOAT (Harbor Coast Guard / LCPD)
    length = 7.6;
    width = 2.5;
    hullGroup.add(createHullMesh(length, width, 0.85, MAT_DARK));
    const collar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.98, 0.35, length * 0.8), MAT_WHITE);
    collar.position.set(0, 0.45, -0.3);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 2.4), MAT_WHITE);
    cabin.position.set(0, 1.05, 0.2);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.45, 2.0), MAT_GLASS);
    glass.position.set(0, 1.25, 0.35);
    beaconL = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 });
    beaconR = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.5 });
    const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), beaconL);
    lBar.position.set(-0.35, 1.68, 0.2);
    const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), beaconR);
    rBar.position.set(0.35, 1.68, 0.2);
    hullGroup.add(collar, cabin, glass, lBar, rBar);
  }

  // Animated white V-shaped water wake behind stern
  const wakeGeo = new THREE.PlaneGeometry(width * 1.4, length * 1.15);
  wakeGeo.rotateX(-Math.PI / 2);
  wakeGeo.translate(0, 0.06, -length * 0.82);
  const wakeMesh = new THREE.Mesh(wakeGeo, MAT_WAKE.clone());
  root.add(wakeMesh);

  return { root, hullGroup, wakeMesh, beaconL, beaconR, sailMesh };
}
