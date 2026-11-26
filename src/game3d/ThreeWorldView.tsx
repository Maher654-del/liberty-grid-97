import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getCharacterDef } from '../game/characters';
import { getCoastalTerrainHeight, GRID_SIZE, SIDEWALK_WIDTH, TILE_SIZE, VEHICLE_SPECS, WORLD_SIZE } from '../game/cityGen';
import { soundEngine } from '../game/audio';
import { GameEngine } from '../game/engine';
import { Pickup } from '../game/types';
import { BoatRig, createBoatRig } from './boatModel';
import { createBuildingMaterials, createBuildingMesh, createCoastalProps } from './buildingModel';
import { applyCharacterAppearance, applyPlayerOutfit, createHumanRig, HumanRig, updateHumanAnimation } from './humanModel';
import { createInteriorVisuals } from './interiorScene';
import { createAtmosphericSky, createWaveOcean, getWaveHeightAt } from './oceanAndSky';
import { createCityTextures } from './textures';
import { createRealisticTrees } from './treeModel';
import { createVehicleRig, VehicleRig } from './vehicleModel';
import { createWorldArenas } from './worldArenas';
import { createWorldLifeView } from './worldLifeView';

export const SCALE_3D = 0.08; // 160px tile = 12.8m, 5760px world = 460.8m

interface SpeechTag {
  id: string;
  text: string;
  x: number;
  y: number;
}

interface ThreeWorldViewProps {
  engine: GameEngine;
  paused: boolean;
  onHudTick: () => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _v3Seat = new THREE.Vector3();
const _v3Proj = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _sunDir = new THREE.Vector3(0.4, 0.7, 0.3);
const _skyHorizon = new THREE.Color('#c8d9e8');

export function ThreeWorldView({ engine, paused, onHudTick }: ThreeWorldViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const onHudTickRef = useRef(onHudTick);
  onHudTickRef.current = onHudTick;

  const [webglLost, setWebglLost] = useState(false);
  const [speechTags, setSpeechTags] = useState<SpeechTag[]>([]);
  const [closeCam, setCloseCam] = useState(false);
  const closeCamRef = useRef(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyV' && !e.repeat) {
        closeCamRef.current = !closeCamRef.current;
        setCloseCam(closeCamRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // 1. Software WebGL probe per Three.js skill directives
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    mount.appendChild(canvas);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // 2. Scene, Camera, Environment Map, True 3D Atmospheric Sky & Fog
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#d8e8f5', 0.0024);
    const exteriorGroup = new THREE.Group();
    scene.add(exteriorGroup);

    const camera = new THREE.PerspectiveCamera(
      62,
      (mount.clientWidth || window.innerWidth) / (mount.clientHeight || window.innerHeight),
      0.2,
      1350
    );

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3. Balanced Real-World Outdoor Sunlight Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f3f46, 0.62);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    sunLight.position.set(45, 72, 35);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 200;
      const d = 58;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Player Vehicle Headlight SpotLight (active at night)
    const carSpotLight = new THREE.SpotLight(0xfef9c3, 0, 44, Math.PI / 4.5, 0.45, 1.4);
    scene.add(carSpotLight);
    scene.add(carSpotLight.target);

    // 4. Procedural Textures, 3D Sky Dome + Volumetric Clouds & Animated Wave Ocean
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createCityTextures(maxAniso);

    const worldMeters = WORLD_SIZE * SCALE_3D; // 307.2m
    const tileMeters = TILE_SIZE * SCALE_3D; // 12.8m
    const sidewalkMeters = SIDEWALK_WIDTH * SCALE_3D; // 1.92m

    const skySystem = createAtmosphericSky(exteriorGroup as unknown as THREE.Scene);
    const oceanSystem = createWaveOcean(exteriorGroup as unknown as THREE.Scene, worldMeters / 2, worldMeters / 2);

    // 5. Continuous Organic Coastal Terrain Mesh (4 Islands, Hills, Beaches, Seabed)
    const terrainSize = worldMeters + 160;
    const terrainSegs = 192;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(worldMeters / 2, 0, worldMeters / 2);

    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const terrainColors = new Float32Array(posAttr.count * 3);
    const _colSand = new THREE.Color('#dec08b');
    const _colWetSand = new THREE.Color('#b69766');
    const _colGrass = new THREE.Color('#19341d');
    const _colHillHigh = new THREE.Color('#234525');
    const _colRock = new THREE.Color('#5a5650');
    const _colUrban = new THREE.Color('#23252a');
    const _colSeafloor = new THREE.Color('#144e63');
    const _colGolf = new THREE.Color('#1e5c2b');
    const _colStadium = new THREE.Color('#1b5e28');
    const _colTrack = new THREE.Color('#262930');
    const _colDirt = new THREE.Color('#5c3d24');
    const _cTmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x3 = posAttr.getX(i);
      const z3 = posAttr.getZ(i);
      const wx = x3 / SCALE_3D;
      const wy = z3 / SCALE_3D;
      const h = getCoastalTerrainHeight(engine.map, wx, wy);
      posAttr.setY(i, h);

      const colIdx = Math.floor(wx / TILE_SIZE);
      const rowIdx = Math.floor(wy / TILE_SIZE);
      const tile = engine.map.tiles[rowIdx]?.[colIdx];

      if (h < -0.55) {
        _cTmp.copy(_colSeafloor);
      } else if (tile === 'GOLF') {
        _cTmp.copy(_colGolf);
      } else if (tile === 'STADIUM') {
        _cTmp.copy(_colStadium);
      } else if (tile === 'RACETRACK' || tile === 'AIRPORT') {
        _cTmp.copy(_colTrack);
      } else if (tile === 'OFFROAD_TRACK') {
        _cTmp.copy(_colDirt);
      } else if (tile === 'BEACH' || (h >= -0.55 && h < 0.65 && (tile === 'WATER' || tile === 'PIER' || !tile))) {
        const wetT = THREE.MathUtils.clamp((h + 0.3) / 0.55, 0, 1);
        _cTmp.lerpColors(_colWetSand, _colSand, wetT);
      } else if (tile === 'HILL' || tile === 'PARK') {
        const elevT = THREE.MathUtils.clamp((h - 0.2) / 4.2, 0, 1);
        _cTmp.lerpColors(_colGrass, _colHillHigh, elevT);
        if (h > 3.6) _cTmp.lerp(_colRock, THREE.MathUtils.clamp((h - 3.6) / 1.5, 0, 0.75));
      } else {
        _cTmp.copy(_colUrban);
      }

      terrainColors[i * 3] = _cTmp.r;
      terrainColors[i * 3 + 1] = _cTmp.g;
      terrainColors[i * 3 + 2] = _cTmp.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        map: textures.terrainDetail,
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    terrainMesh.receiveShadow = true;
    exteriorGroup.add(terrainMesh);

    // 6. Per-Tile Roads, Sidewalks, Parks, Piers, Palm Trees, Beach Umbrellas & Hill Pines
    const roadMat = new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: 0.88, metalness: 0.04 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.85 });
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 });
    const pierMat = new THREE.MeshStandardMaterial({ map: textures.pierWood, roughness: 0.85 });

    const tilePadGeo = new THREE.BoxGeometry(tileMeters, 0.14, tileMeters);
    const roadTileGeo = new THREE.BoxGeometry(tileMeters, 0.06, tileMeters);

    const roadMatrices: THREE.Matrix4[] = [];
    const sidewalkMatrices: THREE.Matrix4[] = [];
    const parkMatrices: THREE.Matrix4[] = [];
    const pierMatrices: THREE.Matrix4[] = [];
    const pilingMatrices: THREE.Matrix4[] = [];
    const dashMatrices: THREE.Matrix4[] = [];
    const crosswalkMatrices: THREE.Matrix4[] = [];
    const treePositions: Array<{ x: number; y: number; z: number; scale: number }> = [];
    const palmPositions: Array<{ x: number; y: number; z: number; scale: number; rotY: number }> = [];
    const umbrellaPositions: Array<{ x: number; y: number; z: number; colorIdx: number }> = [];
    const benchPositions: Array<{ x: number; z: number; rotY: number }> = [];
    const lampPositions: Array<{ x: number; z: number }> = [];

    const dummy = new THREE.Object3D();

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const t = engine.map.tiles[r][c];
        const cx = (c + 0.5) * tileMeters;
        const cz = (r + 0.5) * tileMeters;

        if (
          t === 'WATER' ||
          t === 'BRIDGE_NS' ||
          t === 'BRIDGE_EW' ||
          t === 'STADIUM' ||
          t === 'GOLF' ||
          t === 'RACETRACK' ||
          t === 'OFFROAD_TRACK' ||
          t === 'AIRPORT'
        ) {
          continue;
        }

        if (t === 'BEACH') {
          if ((c + r) % 2 === 0) {
            const px = cx + ((c * 3 + r) % 3 - 1) * 2.2;
            const pz = cz + ((r * 2 + c) % 3 - 1) * 2.2;
            const py = getCoastalTerrainHeight(engine.map, px / SCALE_3D, pz / SCALE_3D);
            if (py > 0.02) {
              palmPositions.push({
                x: px,
                y: py,
                z: pz,
                scale: 0.88 + ((c + r) % 4) * 0.12,
                rotY: (c * 1.7 + r * 0.9) % (Math.PI * 2),
              });
            }
          }
          if ((c * 5 + r * 3) % 3 === 0) {
            const ux = cx + 2.4;
            const uz = cz - 1.6;
            const uy = getCoastalTerrainHeight(engine.map, ux / SCALE_3D, uz / SCALE_3D);
            if (uy > 0.06) {
              umbrellaPositions.push({ x: ux, y: uy, z: uz, colorIdx: c + r });
            }
          }
          continue;
        }

        if (t === 'HILL') {
          const tx1 = cx - 3.1;
          const tz1 = cz - 2.6;
          const ty1 = getCoastalTerrainHeight(engine.map, tx1 / SCALE_3D, tz1 / SCALE_3D);
          treePositions.push({ x: tx1, y: ty1, z: tz1, scale: 1.05 + ((c + r) % 3) * 0.16 });
          if ((c + r) % 2 === 0) {
            const tx2 = cx + 3.4;
            const tz2 = cz + 2.9;
            const ty2 = getCoastalTerrainHeight(engine.map, tx2 / SCALE_3D, tz2 / SCALE_3D);
            treePositions.push({ x: tx2, y: ty2, z: tz2, scale: 0.92 + ((c * 2 + r) % 3) * 0.14 });
          }
          continue;
        }

        if (t === 'PIER') {
          dummy.position.set(cx, 0.24, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pierMatrices.push(dummy.matrix.clone());

          [-4.8, 4.8].forEach((ox) => {
            [-4.8, 4.8].forEach((oz) => {
              dummy.position.set(cx + ox, -0.85, cz + oz);
              dummy.scale.set(1, 1, 1);
              dummy.updateMatrix();
              pilingMatrices.push(dummy.matrix.clone());
            });
          });
          continue;
        }

        if (t === 'PARK') {
          dummy.position.set(cx, 0.07, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          parkMatrices.push(dummy.matrix.clone());

          const py1 = getCoastalTerrainHeight(engine.map, (cx - 3.6) / SCALE_3D, (cz - 3.6) / SCALE_3D);
          const py2 = getCoastalTerrainHeight(engine.map, (cx + 3.6) / SCALE_3D, (cz + 3.6) / SCALE_3D);
          treePositions.push(
            { x: cx - 3.6, y: py1, z: cz - 3.6, scale: 0.9 + ((c * 3 + r) % 4) * 0.1 },
            { x: cx + 3.6, y: py2, z: cz + 3.6, scale: 0.85 + ((c + r * 2) % 4) * 0.12 }
          );
          if ((c + r) % 2 === 0) {
            benchPositions.push({ x: cx - 1.5, z: cz + 2.2, rotY: 0 });
          } else {
            benchPositions.push({ x: cx + 1.8, z: cz - 1.8, rotY: Math.PI / 2 });
          }
          continue;
        }

        if (t === 'BUILDING' || t === 'ALLEY') {
          dummy.position.set(cx, 0.07, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          sidewalkMatrices.push(dummy.matrix.clone());
        } else if (t === 'ROAD_NS' || t === 'ROAD_EW' || t === 'INTERSECTION') {
          dummy.position.set(cx, 0.04, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          roadMatrices.push(dummy.matrix.clone());

          if (t === 'ROAD_NS') {
            [-1, 1].forEach((side) => {
              dummy.position.set(cx + side * (tileMeters / 2 - sidewalkMeters / 2), 0.09, cz);
              dummy.scale.set(sidewalkMeters / tileMeters, 1, 1);
              dummy.updateMatrix();
              sidewalkMatrices.push(dummy.matrix.clone());
            });
            for (let d = -4.5; d <= 4.5; d += 3) {
              dummy.position.set(cx, 0.08, cz + d);
              dummy.rotation.set(0, 0, 0);
              dummy.scale.set(0.14, 1, 1.4);
              dummy.updateMatrix();
              dashMatrices.push(dummy.matrix.clone());
            }
          } else if (t === 'ROAD_EW') {
            [-1, 1].forEach((side) => {
              dummy.position.set(cx, 0.09, cz + side * (tileMeters / 2 - sidewalkMeters / 2));
              dummy.scale.set(1, 1, sidewalkMeters / tileMeters);
              dummy.updateMatrix();
              sidewalkMatrices.push(dummy.matrix.clone());
            });
            for (let d = -4.5; d <= 4.5; d += 3) {
              dummy.position.set(cx + d, 0.08, cz);
              dummy.rotation.set(0, 0, 0);
              dummy.scale.set(1.4, 1, 0.14);
              dummy.updateMatrix();
              dashMatrices.push(dummy.matrix.clone());
            }
          } else {
            [-1, 1].forEach((sx) => {
              [-1, 1].forEach((sz) => {
                dummy.position.set(
                  cx + sx * (tileMeters / 2 - sidewalkMeters / 2),
                  0.09,
                  cz + sz * (tileMeters / 2 - sidewalkMeters / 2)
                );
                dummy.scale.set(sidewalkMeters / tileMeters, 1, sidewalkMeters / tileMeters);
                dummy.updateMatrix();
                sidewalkMatrices.push(dummy.matrix.clone());
              });
            });
            for (let s = -3.4; s <= 3.4; s += 1.35) {
              [-1, 1].forEach((edge) => {
                dummy.position.set(cx + s, 0.08, cz + edge * (tileMeters / 2 - 1.1));
                dummy.scale.set(0.55, 1, 1.35);
                dummy.updateMatrix();
                crosswalkMatrices.push(dummy.matrix.clone());
                dummy.position.set(cx + edge * (tileMeters / 2 - 1.1), 0.08, cz + s);
                dummy.scale.set(1.35, 1, 0.55);
                dummy.updateMatrix();
                crosswalkMatrices.push(dummy.matrix.clone());
              });
            }
            lampPositions.push({ x: cx - tileMeters / 2 + 1.1, z: cz - tileMeters / 2 + 1.1 });
          }
        }
      }
    }

    const addInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, matrices: THREE.Matrix4[], shadow = true) => {
      if (matrices.length === 0) return;
      const im = new THREE.InstancedMesh(geo, mat, matrices.length);
      im.receiveShadow = shadow;
      matrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      exteriorGroup.add(im);
    };

    addInstanced(roadTileGeo, roadMat, roadMatrices, true);
    addInstanced(tilePadGeo, sidewalkMat, sidewalkMatrices, true);
    addInstanced(tilePadGeo, grassMat, parkMatrices, true);
    addInstanced(new THREE.BoxGeometry(tileMeters, 0.42, tileMeters), pierMat, pierMatrices, true);
    addInstanced(
      new THREE.CylinderGeometry(0.24, 0.28, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }),
      pilingMatrices,
      false
    );
    addInstanced(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1 }),
      dashMatrices,
      false
    );
    addInstanced(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe5e7eb, polygonOffset: true, polygonOffsetFactor: -1 }),
      crosswalkMatrices,
      false
    );

    // Instanced Realistic Branching Trees & Curved Coastal Palms
    createRealisticTrees(exteriorGroup as unknown as THREE.Scene, treePositions, palmPositions, maxAniso, !isSoftwareGl);

    // Instanced Beach Umbrellas & Loungers on Sunset Beach
    if (umbrellaPositions.length > 0) {
      const uPoleMesh = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 }),
        umbrellaPositions.length
      );
      const uCanopyMesh = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1.35, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }),
        umbrellaPositions.length
      );
      const uColors = [new THREE.Color('#ef4444'), new THREE.Color('#0284c7'), new THREE.Color('#f59e0b'), new THREE.Color('#10b981')];
      umbrellaPositions.forEach((up, i) => {
        dummy.position.set(up.x, up.y + 1.05, up.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        uPoleMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(up.x, up.y + 2.15, up.z);
        dummy.updateMatrix();
        uCanopyMesh.setMatrixAt(i, dummy.matrix);
        uCanopyMesh.setColorAt(i, uColors[up.colorIdx % uColors.length]);
      });
      uPoleMesh.instanceMatrix.needsUpdate = true;
      uCanopyMesh.instanceMatrix.needsUpdate = true;
      if (uCanopyMesh.instanceColor) uCanopyMesh.instanceColor.needsUpdate = true;
      uPoleMesh.computeBoundingSphere();
      uCanopyMesh.computeBoundingSphere();
      exteriorGroup.add(uPoleMesh, uCanopyMesh);
    }

    // Instanced Central Park Wooden Benches
    if (benchPositions.length > 0) {
      const seatMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.5, 0.1, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }),
        benchPositions.length
      );
      const backMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.5, 0.44, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }),
        benchPositions.length
      );
      const legMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.36, 0.36, 0.44),
        new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.6, roughness: 0.4 }),
        benchPositions.length
      );
      seatMesh.castShadow = !isSoftwareGl;
      backMesh.castShadow = !isSoftwareGl;
      benchPositions.forEach((bp, i) => {
        const by = getCoastalTerrainHeight(engine.map, bp.x / SCALE_3D, bp.z / SCALE_3D);
        dummy.position.set(bp.x, by + 0.38, bp.z);
        dummy.rotation.set(0, bp.rotY, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        seatMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bp.x - Math.sin(bp.rotY) * 0.22, by + 0.62, bp.z - Math.cos(bp.rotY) * 0.22);
        dummy.updateMatrix();
        backMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(bp.x, by + 0.20, bp.z);
        dummy.updateMatrix();
        legMesh.setMatrixAt(i, dummy.matrix);
      });
      seatMesh.instanceMatrix.needsUpdate = true;
      backMesh.instanceMatrix.needsUpdate = true;
      legMesh.instanceMatrix.needsUpdate = true;
      seatMesh.computeBoundingSphere();
      backMesh.computeBoundingSphere();
      legMesh.computeBoundingSphere();
      exteriorGroup.add(seatMesh, backMesh, legMesh);
    }

    // Instanced Streetlamp Poles + Night Glow Bulbs
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4,
    });
    if (lampPositions.length > 0) {
      const poleMesh = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.08, 0.11, 5.2, 7),
        new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.35 }),
        lampPositions.length
      );
      const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 8), lampBulbMat, lampPositions.length);
      lampPositions.forEach((lp, i) => {
        dummy.position.set(lp.x, 2.6, lp.z);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        poleMesh.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lp.x, 5.25, lp.z);
        dummy.updateMatrix();
        bulbMesh.setMatrixAt(i, dummy.matrix);
      });
      poleMesh.instanceMatrix.needsUpdate = true;
      bulbMesh.instanceMatrix.needsUpdate = true;
      poleMesh.computeBoundingSphere();
      bulbMesh.computeBoundingSphere();
      exteriorGroup.add(poleMesh, bulbMesh);
    }

    // 7. 7 Distinct Architectural 3D Building Archetypes + Offshore Rotating Lighthouse
    const buildingMats = createBuildingMaterials(textures);
    for (const b of engine.map.buildings) {
      const bGroup = createBuildingMesh(b, SCALE_3D, buildingMats, !isSoftwareGl);
      exteriorGroup.add(bGroup);
    }
    const coastalProps = createCoastalProps(exteriorGroup as unknown as THREE.Scene, isSoftwareGl);
    const worldArenas = createWorldArenas(exteriorGroup, engine, isSoftwareGl);
    const worldLifeView = createWorldLifeView(exteriorGroup, engine, isSoftwareGl, lampPositions);

    // 8. 3D Traffic Lights at Intersections
    const trafficLightVisuals: Array<{
      nsMat: THREE.MeshStandardMaterial;
      ewMat: THREE.MeshStandardMaterial;
      lightRef: (typeof engine.map.intersections)[number];
    }> = [];
    const tlPoleGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6);
    const tlPoleMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.6, roughness: 0.4 });
    const tlBulbGeo = new THREE.SphereGeometry(0.24, 8, 8);

    for (const inter of engine.map.intersections) {
      const ix = inter.x * SCALE_3D;
      const iz = inter.y * SCALE_3D;
      const nsMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 });
      const ewMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 });

      const pole1 = new THREE.Mesh(tlPoleGeo, tlPoleMat);
      pole1.position.set(ix - 4.4, 2.1, iz - 4.4);
      const bulb1 = new THREE.Mesh(tlBulbGeo, nsMat);
      bulb1.position.set(ix - 4.4, 4.15, iz - 4.4);

      const pole2 = new THREE.Mesh(tlPoleGeo, tlPoleMat);
      pole2.position.set(ix + 4.4, 2.1, iz + 4.4);
      const bulb2 = new THREE.Mesh(tlBulbGeo, ewMat);
      bulb2.position.set(ix + 4.4, 4.15, iz + 4.4);

      exteriorGroup.add(pole1, bulb1, pole2, bulb2);
      trafficLightVisuals.push({ nsMat, ewMat, lightRef: inter });
    }

    // 9. Pay 'n' Spray Garage Bays, Stunt Ramps, Ringing Payphones & Pickups
    const hvacMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.6, metalness: 0.4 });
    for (const g of engine.map.garages) {
      const gx = (g.x + g.w / 2) * SCALE_3D;
      const gz = (g.y + g.h / 2) * SCALE_3D;
      const gw = g.w * SCALE_3D;
      const gd = g.h * SCALE_3D;
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(gw, 0.12, gd),
        new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.7 })
      );
      pad.position.set(gx, 0.16, gz);
      const arch = new THREE.Mesh(
        new THREE.BoxGeometry(gw * 0.9, 0.6, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.45 })
      );
      arch.position.set(gx, 3.6, gz - gd * 0.42);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, 0.6), hvacMat);
      pL.position.set(gx - gw * 0.42, 1.8, gz - gd * 0.42);
      const pR = pL.clone();
      pR.position.x = gx + gw * 0.42;
      exteriorGroup.add(pad, arch, pL, pR);
    }

    for (const r of engine.map.ramps) {
      const rampMesh = new THREE.Mesh(
        new THREE.BoxGeometry(r.w * SCALE_3D, 0.7, r.h * SCALE_3D),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 })
      );
      rampMesh.position.set((r.x + r.w / 2) * SCALE_3D, 0.35, (r.y + r.h / 2) * SCALE_3D);
      rampMesh.rotation.y = Math.PI / 2 - r.angle;
      rampMesh.rotation.x = -0.22;
      exteriorGroup.add(rampMesh);
    }

    const payphoneVisuals: Array<{ booth: THREE.Group; ring: THREE.Mesh; id: string }> = [];
    for (const ph of engine.map.payphones) {
      const grp = new THREE.Group();
      grp.position.set(ph.x * SCALE_3D, 0.14, ph.y * SCALE_3D);
      const booth = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 2.2, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 })
      );
      booth.position.y = 1.1;
      booth.castShadow = !isSoftwareGl;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.08, 8, 24).rotateX(Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
      );
      ring.position.y = 0.2;
      grp.add(booth, ring);
      exteriorGroup.add(grp);
      payphoneVisuals.push({ booth: grp, ring, id: ph.id });
    }

    // Architectural 3D Mall / Mart & Safehouse Street Entrances
    const doorPortals: Array<{ ring: THREE.Mesh; pillar: THREE.Mesh; ringMat: THREE.MeshBasicMaterial }> = [];
    const portalRingGeo = new THREE.RingGeometry(0.68, 0.94, 24).rotateX(-Math.PI / 2);
    const portalPillarGeo = new THREE.CylinderGeometry(0.14, 0.26, 2.5, 12, 1, true);
    const portalStoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.78, metalness: 0.08 });
    const portalColumnMat = new THREE.MeshStandardMaterial({ color: 0x525864, roughness: 0.72, metalness: 0.12 });
    const portalBronzeMat = new THREE.MeshStandardMaterial({ color: 0x332c24, roughness: 0.36, metalness: 0.72 });
    const portalChromeMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.20, metalness: 0.88 });
    const portalGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x6ea8c9,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const portalShrubMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.88 });
    const warmLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });

    for (const place of engine.map.openPlaces) {
      const colHex = place.kind === 'HOUSE' ? 0x38bdf8 : place.kind === 'PUB' ? 0xec4899 : 0x22c55e;
      const dx = place.doorX * SCALE_3D;
      const dz = place.doorY * SCALE_3D;

      const parentBld = engine.map.buildings.find((b) => b.id === place.buildingId);
      const bCenterX = parentBld ? (parentBld.x + parentBld.w / 2) * SCALE_3D : dx;
      const bCenterZ = parentBld ? (parentBld.y + parentBld.h / 2) * SCALE_3D : dz;
      const dirX = dx - bCenterX;
      const dirZ = dz - bCenterZ;
      const facingRotY = Math.hypot(dirX, dirZ) > 0.1 ? Math.atan2(dirX, dirZ) : 0;

      const portalGrp = new THREE.Group();
      portalGrp.position.set(dx, 0.14, dz);
      portalGrp.rotation.y = facingRotY;

      // Granite entry step & ribbed dark welcome mat
      const stepPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.6), portalStoneMat);
      stepPad.position.set(0, 0.06, 0.45);
      stepPad.receiveShadow = true;
      const doormat = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.04, 1.1),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.94 })
      );
      doormat.position.set(0, 0.13, 0.55);

      // Recessed bronze-framed double glass storefront doors + chrome pull handles + illuminated transom
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.25, 0.42), portalBronzeMat);
      doorFrame.position.set(0, 1.66, -0.35);
      const glassPaneL = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.48, 0.05), portalGlassMat);
      glassPaneL.position.set(-0.62, 1.38, -0.14);
      const glassPaneR = glassPaneL.clone();
      glassPaneR.position.x = 0.62;
      const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.55, 0.10), portalBronzeMat);
      centerMullion.position.set(0, 1.40, -0.14);
      const handleL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.58, 8), portalChromeMat);
      handleL.position.set(-0.15, 1.24, -0.08);
      const handleR = handleL.clone();
      handleR.position.x = 0.15;
      const transomGlass = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.44, 0.06), warmLightMat);
      transomGlass.position.set(0, 2.94, -0.14);

      // Flanking architectural stone pilasters + warm glowing wall sconces
      for (const side of [-1, 1]) {
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.76), portalStoneMat);
        colBase.position.set(side * 2.05, 0.28, 0.05);
        const colShaft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.10, 0.62), portalColumnMat);
        colShaft.position.set(side * 2.05, 1.98, 0.05);
        colShaft.castShadow = !isSoftwareGl;
        const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.16), warmLightMat);
        sconce.position.set(side * 2.05, 2.15, 0.40);

        // Concrete planter box + sculpted shrub beside entrance
        const planter = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.84), portalStoneMat);
        planter.position.set(side * 2.42, 0.32, 1.05);
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), portalShrubMat);
        shrub.position.set(side * 2.42, 0.78, 1.05);
        shrub.castShadow = !isSoftwareGl;

        // Brushed stainless steel safety bollards
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.84, 10), portalChromeMat);
        bollard.position.set(side * 1.45, 0.46, 1.52);

        portalGrp.add(colBase, colShaft, sconce, planter, shrub, bollard);
      }

      // Cantilevered Architectural Entrance Canopy + Fascia + Illuminated Marquee Sign + Downlights
      const canopyBody = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.34, 2.15), portalBronzeMat);
      canopyBody.position.set(0, 3.55, 0.72);
      canopyBody.castShadow = !isSoftwareGl;
      const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.06, 1.85), portalStoneMat);
      canopySoffit.position.set(0, 3.36, 0.72);
      const marqueeMat = new THREE.MeshStandardMaterial({
        color: colHex,
        emissive: colHex,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const marqueeFront = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.26, 0.08), marqueeMat);
      marqueeFront.position.set(0, 3.56, 1.81);
      for (const lx of [-1.2, 0, 1.2]) {
        const downlight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), warmLightMat);
        downlight.position.set(lx, 3.34, 0.92);
        portalGrp.add(downlight);
      }

      // Subtle animated ground entry ring & soft beacon
      const ringMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(portalRingGeo, ringMat);
      ring.position.set(0, 0.14, 1.15);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: colHex,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(portalPillarGeo, pillarMat);
      pillar.position.set(0, 1.4, 1.15);

      portalGrp.add(
        stepPad,
        doormat,
        doorFrame,
        glassPaneL,
        glassPaneR,
        centerMullion,
        handleL,
        handleR,
        transomGlass,
        canopyBody,
        canopySoffit,
        marqueeFront,
        ring,
        pillar
      );
      exteriorGroup.add(portalGrp);
      doorPortals.push({ ring, pillar, ringMat });
    }

    // Realistic 3D Pickup Models (Medi Kits, Money Notes, Tactical Armor, Bribe Badges, Briefcases, Ammo Crates)
    const pickupMeshes = new Map<string, THREE.Group>();
    const moneyTopTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#4d7c4f';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, 118, 54);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(64, 32, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dcfce7';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 64, 33);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('100', 22, 17);
      ctx.fillText('100', 106, 48);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();

    const pkMats = {
      medWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.08 }),
      medRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.38, roughness: 0.28 }),
      medGrip: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }),
      cashTop: new THREE.MeshStandardMaterial({ map: moneyTopTex, emissive: 0x166534, emissiveIntensity: 0.25, roughness: 0.55 }),
      cashEdge: new THREE.MeshStandardMaterial({ color: 0xdcfce7, roughness: 0.72 }),
      cashBand: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.15 }),
      armorVest: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, emissive: 0x0284c7, emissiveIntensity: 0.22, roughness: 0.52, metalness: 0.22 }),
      armorPlate: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.45 }),
      goldStar: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.85 }),
      badgeEnamel: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.35 }),
      leather: new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.48, metalness: 0.15 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 }),
      ammoOlive: new THREE.MeshStandardMaterial({ color: 0x3f4f2b, roughness: 0.65, metalness: 0.25 }),
      ammoShell: new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x991b1b, emissiveIntensity: 0.25, roughness: 0.4 }),
      uziViolet: new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.32, roughness: 0.35 }),
    };

    const createPickupModel = (kind: Pickup['kind']): THREE.Group => {
      const g = new THREE.Group();
      if (kind === 'HEALTH') {
        // White Medi Kit box with red carry clasps, handle & bold 3D Red Cross on front & back
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.24), pkMats.medWhite);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.06, 0.26), pkMats.medRed);
        rim.position.y = 0.08;
        const handleTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.07), pkMats.medGrip);
        handleTop.position.y = 0.31;
        const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.07), pkMats.medGrip);
        handleL.position.set(-0.11, 0.26, 0);
        const handleR = handleL.clone();
        handleR.position.x = 0.11;
        g.add(box, rim, handleTop, handleL, handleR);
        for (const zSide of [0.125, -0.125]) {
          const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.03), pkMats.medRed);
          crossV.position.set(0, -0.02, zSide);
          const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.03), pkMats.medRed);
          crossH.position.set(0, -0.02, zSide);
          g.add(crossV, crossH);
        }
      } else if (kind === 'CASH') {
        // Thick Stack of Dollar Money Notes with Paper Band & Fanned Top Note
        const stackEdge = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.34), pkMats.cashEdge);
        const topBill = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.025, 0.35), pkMats.cashTop);
        topBill.position.y = 0.09;
        const botBill = topBill.clone();
        botBill.position.y = -0.09;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.215, 0.36), pkMats.cashBand);
        const fannedBill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.018, 0.33), pkMats.cashTop);
        fannedBill.position.set(0.05, 0.12, 0.02);
        fannedBill.rotation.set(0.06, 0.16, -0.05);
        g.add(stackEdge, topBill, botBill, band, fannedBill);
      } else if (kind === 'ARMOR') {
        // Kevlar Tactical Plate Carrier Armor Vest
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.24), pkMats.armorVest);
        const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.36, 0.28), pkMats.armorPlate);
        chestPlate.position.y = -0.02;
        const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.22), pkMats.armorVest);
        strapL.position.set(-0.18, 0.32, 0);
        const strapR = strapL.clone();
        strapR.position.x = 0.18;
        g.add(torso, chestPlate, strapL, strapR);
      } else if (kind === 'BRIBE') {
        // Gold Police Star Shield Medallion
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), pkMats.goldStar);
        disc.rotation.x = Math.PI / 2;
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.10, 16), pkMats.badgeEnamel);
        inner.rotation.x = Math.PI / 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), pkMats.goldStar);
        star.scale.set(1, 1, 0.45);
        g.add(disc, inner, star);
      } else if (kind === 'BRIEFCASE') {
        // Leather Cash Briefcase with Brass Clasps & Handle
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.18), pkMats.leather);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.06), pkMats.brass);
        handle.position.y = 0.27;
        const lockL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.20), pkMats.brass);
        lockL.position.set(-0.16, 0.12, 0);
        const lockR = lockL.clone();
        lockR.position.x = 0.16;
        g.add(body, handle, lockL, lockR);
      } else {
        // AMMO_UZI / AMMO_SHOTGUN Tactical Ammo Crate
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.32), pkMats.ammoOlive);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.07, 0.35), pkMats.ammoOlive);
        lid.position.y = 0.18;
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.57, 0.09, 0.33),
          kind === 'AMMO_SHOTGUN' ? pkMats.ammoShell : pkMats.uziViolet
        );
        stripe.position.y = 0.02;
        g.add(crate, lid, stripe);
      }
      return g;
    };

    const beaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
    );
    beaconMesh.visible = false;
    exteriorGroup.add(beaconMesh);

    const interiorVisuals = createInteriorVisuals(scene, isSoftwareGl);

    // 10. Player Realistic Male Humanoid Rig (with Live Wardrobe Outfit Support)
    const playerRig = createHumanRig({
      shirtColor: '#374151',
      jacketColor: '#16171b',
      pantsColor: '#1e3a5f',
      skinColor: '#d9a47e',
      hairColor: '#241811',
      eyeColor: '#4a3525',
      hairStyle: 1,
      hasSunglasses: false,
      outfitStyle: 'JACKET',
      heightScale: 1.03,
      isPlayer: true,
      isMale: true,
    });
    scene.add(playerRig.root);
    let lastOutfitIdx = -1;
    let lastCharId = '';

    // 11. Citizen, Vehicle & Boat Rig Maps + Projectiles & Particles Pools
    const citizenRigs = new Map<string, { rig: HumanRig; phase: number }>();
    const citizenHitTargets: THREE.Object3D[] = [];
    const hitProxyGeo = new THREE.CylinderGeometry(0.45, 0.45, 1.9, 6);
    const hitProxyMat = new THREE.MeshBasicMaterial({ visible: false });

    const ensureCitizenRig = (cId: string) => {
      const c = engine.citizens.find((cit) => cit.id === cId);
      if (!c) return null;
      let entry = citizenRigs.get(cId);
      if (!entry) {
        const rig = createHumanRig({
          shirtColor: c.shirtColor,
          jacketColor: c.jacketColor,
          pantsColor: c.pantsColor,
          skinColor: c.skinColor,
          hairColor: c.hairColor,
          hairStyle: c.hairStyle,
          hasSunglasses: c.hasSunglasses,
          outfitStyle: c.outfitStyle,
          heightScale: c.heightScale,
          isPolice: c.isPolice,
          isMale: c.isFemale === undefined ? true : !c.isFemale,
          bikiniTopColor: c.bikiniTopColor,
        });
        const hitBox = new THREE.Mesh(hitProxyGeo, hitProxyMat);
        hitBox.position.y = 0.95;
        hitBox.userData.citizenId = c.id;
        rig.root.add(hitBox);
        citizenHitTargets.push(hitBox);
        exteriorGroup.add(rig.root);
        entry = { rig, phase: Math.random() * 6.28 };
        citizenRigs.set(cId, entry);
      }
      return entry;
    };

    const vehicleRigs = new Map<string, VehicleRig>();
    const ensureVehicleRig = (vId: string) => {
      const v = engine.vehicles.find((veh) => veh.id === vId);
      if (!v) return null;
      let rig = vehicleRigs.get(vId);
      if (!rig) {
        rig = createVehicleRig(v.kind, v.color);
        exteriorGroup.add(rig.root);
        vehicleRigs.set(vId, rig);
      }
      return rig;
    };

    const aiRiderRigs = new Map<string, HumanRig>();
    const riderJackets = ['#18181b', '#7c2d12', '#1e3a8a', '#3f3f46', '#14532d', '#4c1d95'];
    const riderShirts = ['#e2e8f0', '#cbd5e1', '#facc15', '#f87171', '#38bdf8'];
    const ensureAiRiderRig = (vId: string, isCop: boolean) => {
      let rRig = aiRiderRigs.get(vId);
      if (!rRig) {
        let hash = 0;
        for (let k = 0; k < vId.length; k++) hash = (hash * 31 + vId.charCodeAt(k)) | 0;
        const hIdx = Math.abs(hash);
        rRig = createHumanRig({
          shirtColor: isCop ? '#e2e8f0' : riderShirts[hIdx % riderShirts.length],
          jacketColor: isCop ? '#1d4ed8' : riderJackets[hIdx % riderJackets.length],
          pantsColor: isCop ? '#172554' : '#1e3a5f',
          skinColor: '#d9a47e',
          hairColor: hIdx % 3 === 0 ? '#18181b' : hIdx % 3 === 1 ? '#451a03' : '#78350f',
          hairStyle: ((hIdx % 5) + 1) as 1 | 2 | 3 | 4 | 5,
          hasSunglasses: hIdx % 2 === 0,
          outfitStyle: 'JACKET',
          heightScale: 0.98,
          isPolice: isCop,
          isMale: true,
        });
        exteriorGroup.add(rRig.root);
        aiRiderRigs.set(vId, rRig);
      }
      return rRig;
    };

    const boatRigs = new Map<string, BoatRig>();
    const ensureBoatRig = (bId: string) => {
      const bt = engine.boats.find((b) => b.id === bId);
      if (!bt) return null;
      let rig = boatRigs.get(bId);
      if (!rig) {
        rig = createBoatRig(bt.kind, bt.color, bt.accentColor);
        exteriorGroup.add(rig.root);
        boatRigs.set(bId, rig);
      }
      return rig;
    };

    const projectileGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const projectileMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const projectileInstanced = new THREE.InstancedMesh(projectileGeo, projectileMat, 120);
    projectileInstanced.frustumCulled = false;
    exteriorGroup.add(projectileInstanced);

    const particleGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const particleInstanced = new THREE.InstancedMesh(particleGeo, particleMat, 180);
    particleInstanced.frustumCulled = false;
    exteriorGroup.add(particleInstanced);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 12. 3D Pointer Interaction (Desktop Mouse + Touch Camera Look)
    const raycaster = new THREE.Raycaster();
    let rightDown = false;
    let rightDragDist = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let touchCamPointerId: number | null = null;
    let lastTouchCamX = 0;
    let lastTouchCamY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current || engine.screen !== 'PLAYING') return;
      soundEngine.init();
      if (e.pointerType === 'touch') {
        if (touchCamPointerId === null) {
          touchCamPointerId = e.pointerId;
          lastTouchCamX = e.clientX;
          lastTouchCamY = e.clientY;
        }
        return;
      }
      if (e.button === 2) {
        rightDown = true;
        rightDragDist = 0;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      } else if (e.button === 0) {
        if (engine.cricket?.active) {
          engine.handleCricketSwing();
          return;
        }
        if (engine.golf?.active) {
          engine.handleGolfAction();
          return;
        }
        engine.input.fire = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (touchCamPointerId === e.pointerId) {
          const dx = e.clientX - lastTouchCamX;
          const dy = e.clientY - lastTouchCamY;
          engine.camera.yaw += dx * 0.0065;
          engine.camera.pitch = THREE.MathUtils.clamp(engine.camera.pitch + dy * 0.0045, 0.08, 0.65);
          engine.camera.orbitCooldown = 2.5;
          lastTouchCamX = e.clientX;
          lastTouchCamY = e.clientY;
        }
        return;
      }
      if (document.pointerLockElement === canvas) {
        engine.camera.yaw += e.movementX * 0.0032;
        engine.camera.pitch = THREE.MathUtils.clamp(engine.camera.pitch + e.movementY * 0.0025, 0.08, 0.65);
        engine.camera.orbitCooldown = 2.0;
        return;
      }
      if (rightDown) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        rightDragDist += Math.hypot(dx, dy);
        engine.camera.yaw += dx * 0.0055;
        engine.camera.pitch = THREE.MathUtils.clamp(engine.camera.pitch + dy * 0.004, 0.08, 0.65);
        engine.camera.orbitCooldown = 2.5;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (touchCamPointerId === e.pointerId) {
          touchCamPointerId = null;
        }
        return;
      }
      if (e.button === 0) {
        engine.input.fire = false;
      } else if (e.button === 2) {
        if (rightDown && rightDragDist < 7) {
          const rect = canvas.getBoundingClientRect();
          _mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(_mouseNdc, camera);
          const hits = raycaster.intersectObjects(citizenHitTargets, false);
          if (hits.length > 0) {
            const citId = hits[0].object.userData.citizenId as string;
            const c = engine.citizens.find((cit) => cit.id === citId);
            if (c) {
              engine.inspectedCitizenId = c.id;
              c.speechBubble = c.thought;
              c.speechTimer = 4.5;
              onHudTickRef.current();
            }
          } else {
            engine.inspectedCitizenId = null;
          }
        }
        rightDown = false;
      }
    };

    const onPointerLockChange = () => {
      engine.input.pointerLocked = document.pointerLockElement === canvas;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 13. Main Animation & Simulation Loop
    let frameId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    let speechAccum = 0;
    let camPosInitialized = false;
    const camCurrentPos = new THREE.Vector3();
    const camLookTarget = new THREE.Vector3();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const vw = mount.clientWidth || window.innerWidth;
      const vh = mount.clientHeight || window.innerHeight;

      if (!pausedRef.current) {
        engine.update(dt, vw, vh);
      }

      if (engine.player.characterId !== lastCharId) {
        lastCharId = engine.player.characterId;
        applyCharacterAppearance(playerRig, getCharacterDef(lastCharId));
      }
      if (engine.player.outfitIndex !== lastOutfitIdx && engine.player.characterId === 'liberty_classic') {
        lastOutfitIdx = engine.player.outfitIndex;
        applyPlayerOutfit(playerRig, lastOutfitIdx);
      }

      const intr = engine.activeInterior;
      const inInterior = Boolean(intr);
      exteriorGroup.visible = !inInterior;
      interiorVisuals.root.visible = inInterior;

      if (inInterior && intr) {
        sunLight.intensity = 0;
        hemiLight.intensity = 0;
        carSpotLight.intensity = 0;
        (scene.fog as THREE.FogExp2).density = 0;
        scene.background = new THREE.Color('#09090b');

        interiorVisuals.update(intr, engine.timeSec, engine.nearInteriorSpotId);

        playerRig.root.visible = true;
        playerRig.root.position.set(intr.playerX, 0.01, intr.playerZ);
        playerRig.root.rotation.y = Math.PI / 2 - intr.playerAngle;
        playerRig.root.rotation.z = 0;
        const intrSpeed = Math.hypot(engine.player.vx, engine.player.vy);
        updateHumanAnimation(playerRig, {
          timeSec: engine.timeSec,
          walkCycle: engine.player.walkCycle,
          isMoving: intrSpeed > 8,
          sprinting: false,
          moveSpeedNorm: Math.min(1, intrSpeed / 160),
          isGrounded: true,
          aiming: false,
          weapon: engine.player.weapon,
          phaseOffset: 0,
        });

        const camYaw = engine.camera.yaw;
        const camPitch = THREE.MathUtils.clamp(engine.camera.pitch, 0.14, 0.52);
        const fwdX = Math.cos(camYaw);
        const fwdZ = Math.sin(camYaw);
        const targetCamX = THREE.MathUtils.clamp(intr.playerX - fwdX * 3.1, -6.1, 6.1);
        const targetCamY = THREE.MathUtils.clamp(1.9 + Math.sin(camPitch) * 1.4, 1.4, 3.75);
        const targetCamZ = THREE.MathUtils.clamp(intr.playerZ - fwdZ * 3.1, -5.1, 5.35);

        _v3A.set(targetCamX, targetCamY, targetCamZ);
        _v3B.set(intr.playerX + fwdX * 1.4, 1.32, intr.playerZ + fwdZ * 1.4);
        camCurrentPos.lerp(_v3A, Math.min(1, dt * 10));
        camLookTarget.lerp(_v3B, Math.min(1, dt * 12));
        camera.position.copy(camCurrentPos);
        camera.lookAt(camLookTarget);

        renderer.render(scene, camera);

        speechAccum += dt;
        if (speechAccum >= 0.1) {
          speechAccum = 0;
          setSpeechTags([]);
        }
        hudAccum += dt;
        if (hudAccum >= 0.08) {
          hudAccum = 0;
          onHudTickRef.current();
        }
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
        return;
      }

      scene.background = null;
      (scene.fog as THREE.FogExp2).density = 0.0024;

      const px3 = engine.player.x * SCALE_3D;
      const pz3 = engine.player.y * SCALE_3D;

      // Sync 3D Atmospheric Sky, Sun & Animated Ocean Waves
      const hour = (engine.gameClockMinutes / 60) % 24;
      const isNight = engine.isNightTime();
      skySystem.update(engine.timeSec, hour, px3, pz3, _sunDir, _skyHorizon);

      let sunInt = 1.65;
      if (hour >= 16.8 && hour < 19.8) {
        const t = (hour - 16.8) / 3.0;
        sunInt = THREE.MathUtils.lerp(1.65, 0.42, t);
        hemiLight.intensity = THREE.MathUtils.lerp(0.62, 0.34, t);
        lampBulbMat.emissiveIntensity = 1.6;
      } else if (hour >= 5 && hour < 7) {
        const t = (hour - 5) / 2.0;
        sunInt = THREE.MathUtils.lerp(0.42, 1.65, t);
        hemiLight.intensity = THREE.MathUtils.lerp(0.34, 0.62, t);
        lampBulbMat.emissiveIntensity = 1.2 * (1 - t);
      } else if (isNight) {
        sunInt = 0.40;
        hemiLight.intensity = 0.34;
        lampBulbMat.emissiveIntensity = 2.0;
      } else {
        sunInt = 1.65;
        hemiLight.intensity = 0.62;
        lampBulbMat.emissiveIntensity = 0.1;
      }
      const rainDim = 1 - engine.weather.intensity * 0.45;
      const lightningBoost = engine.weather.lightningFlash * 2.8;
      sunLight.intensity = sunInt * rainDim + lightningBoost;
      hemiLight.intensity = hemiLight.intensity * (1 - engine.weather.intensity * 0.28) + lightningBoost * 0.45;
      (scene.fog as THREE.FogExp2).color.copy(_skyHorizon);
      oceanSystem.update(engine.timeSec, _sunDir, _skyHorizon, Math.max(0.25, sunInt / 1.65));

      // Pulse Open Mart & Player House Street Entrance Portals
      for (let i = 0; i < doorPortals.length; i++) {
        const dp = doorPortals[i];
        const pulse = 1 + Math.sin(engine.timeSec * 4 + i) * 0.12;
        dp.ring.scale.set(pulse, pulse, 1);
        dp.ringMat.opacity = 0.65 + Math.sin(engine.timeSec * 4 + i) * 0.25;
      }

      // Rotate Offshore Lighthouse Beam + Update Bridges, Stadium, Golf, Racetracks, Living World & Power VFX
      coastalProps.beaconBeam.rotation.y = engine.timeSec * 0.85;
      worldArenas.update(engine, dt);
      worldLifeView.update(engine, dt, camCurrentPos.x, camCurrentPos.z, isNight, lampPositions);

      // Move directional shadow bounds centered on player
      sunLight.position.set(px3 + _sunDir.x * 68, Math.max(24, _sunDir.y * 85), pz3 + _sunDir.z * 68);
      sunLight.target.position.set(px3, 0, pz3);

      // Sync Traffic Lights
      for (const tl of trafficLightVisuals) {
        const l = tl.lightRef;
        const nsCol = l.nsGreen ? 0x22c55e : l.nsYellow ? 0xeab308 : 0xef4444;
        const ewCol = l.ewGreen ? 0x22c55e : l.ewYellow ? 0xeab308 : 0xef4444;
        tl.nsMat.color.setHex(nsCol);
        tl.nsMat.emissive.setHex(nsCol);
        tl.ewMat.color.setHex(ewCol);
        tl.ewMat.emissive.setHex(ewCol);
      }

      // Sync Payphones
      for (let i = 0; i < engine.map.payphones.length; i++) {
        const ph = engine.map.payphones[i];
        const vis = payphoneVisuals[i];
        if (vis) {
          vis.ring.visible = ph.ringing;
          if (ph.ringing) {
            const s = 1 + Math.sin(engine.timeSec * 7) * 0.25;
            vis.ring.scale.set(s, s, s);
          }
        }
      }

      // Sync Street & Beach Pickups (Medi Kits, Money Notes, Armor Vests, Badges, Briefcases, Ammo Crates)
      const activePickupIds = new Set<string>();
      for (const pk of engine.map.pickups) {
        if (pk.respawnTimer > 0) continue;
        activePickupIds.add(pk.id);
        let grp = pickupMeshes.get(pk.id);
        if (!grp) {
          grp = createPickupModel(pk.kind);
          exteriorGroup.add(grp);
          pickupMeshes.set(pk.id, grp);
        }
        const pkY = Math.max(0.08, getCoastalTerrainHeight(engine.map, pk.x, pk.y));
        grp.visible = true;
        grp.position.set(pk.x * SCALE_3D, pkY + 0.50 + Math.sin(engine.timeSec * 3.2 + pk.x) * 0.12, pk.y * SCALE_3D);
        grp.rotation.y = engine.timeSec * 1.85;
      }
      for (const [id, grp] of pickupMeshes.entries()) {
        if (!activePickupIds.has(id)) grp.visible = false;
      }

      // Sync Mission / Taxi Beacon
      let bx: number | null = null;
      let bz: number | null = null;
      let bColor = 0xfacc15;
      if (engine.taxiJob) {
        bx = engine.taxiJob.destX * SCALE_3D;
        bz = engine.taxiJob.destY * SCALE_3D;
        bColor = 0x22c55e;
      } else if (engine.activeMission) {
        const st = engine.activeMission.def.steps[engine.activeMission.stepIndex];
        if (st?.targetX && st?.targetY) {
          bx = st.targetX * SCALE_3D;
          bz = st.targetY * SCALE_3D;
        }
      } else if (engine.customWaypoint) {
        bx = engine.customWaypoint.x * SCALE_3D;
        bz = engine.customWaypoint.y * SCALE_3D;
        bColor = 0x38bdf8;
      }
      if (bx !== null && bz !== null) {
        beaconMesh.visible = true;
        beaconMesh.position.set(bx, 9, bz);
        (beaconMesh.material as THREE.MeshBasicMaterial).color.setHex(bColor);
      } else {
        beaconMesh.visible = false;
      }

      const inVehId = engine.player.inVehicleId;
      const inBoatId = engine.player.inBoatId;
      const playerGroundY = getCoastalTerrainHeight(engine.map, engine.player.x, engine.player.y);
      const playerSteer =
        Math.abs(engine.input.joyX) > 0.1
          ? -engine.input.joyX * 0.36
          : ((engine.input.left ? 1 : 0) - (engine.input.right ? 1 : 0)) * 0.36;

      // Sync Living Citizens (Free-Fire characters, terrain-grounded)
      const liveCitizenIds = new Set<string>();
      for (const c of engine.citizens) {
        liveCitizenIds.add(c.id);
        const entry = ensureCitizenRig(c.id);
        if (!entry) continue;
        const distSq = (c.x - engine.player.x) ** 2 + (c.y - engine.player.y) ** 2;
        if (!c.alive || distSq > 1650 * 1650) {
          entry.rig.root.visible = false;
          continue;
        }
        const cy = Math.max(-0.08, getCoastalTerrainHeight(engine.map, c.x, c.y));
        entry.rig.root.visible = true;
        entry.rig.root.position.set(c.x * SCALE_3D, cy, c.y * SCALE_3D);
        entry.rig.root.rotation.y = Math.PI / 2 - c.angle;
        const isWalking =
          Math.hypot(c.vx, c.vy) > 5 &&
          c.pauseTimer <= 0 &&
          c.routine !== 'TAXI_WAITING' &&
          c.routine !== 'CHATTING' &&
          c.routine !== 'BENCH_REST' &&
          c.routine !== 'BEACH_RELAX' &&
          c.routine !== 'WITNESS_CALL' &&
          c.routine !== 'WINDOW_SHOPPING';
        updateHumanAnimation(entry.rig, {
          timeSec: engine.timeSec,
          walkCycle: c.walkCycle,
          isMoving: isWalking,
          sprinting: c.routine === 'FLEEING',
          aiming: (c.isPolice && engine.player.wantedLevel > 0) || c.isHostile,
          weapon: 'FISTS',
          routine: c.routine,
          phaseOffset: entry.phase,
        });
      }
      if (citizenRigs.size > liveCitizenIds.size + 10) {
        for (const [id, entry] of citizenRigs.entries()) {
          if (!liveCitizenIds.has(id)) {
            exteriorGroup.remove(entry.rig.root);
            citizenRigs.delete(id);
          }
        }
        for (let i = citizenHitTargets.length - 1; i >= 0; i--) {
          if (!liveCitizenIds.has(citizenHitTargets[i].userData.citizenId)) {
            citizenHitTargets.splice(i, 1);
          }
        }
      }

      // Sync 3D Ocean Boats (Wave bobbing, pitch/roll, wakes & patrol beacons)
      let activePlayerBoat = null;
      for (const bt of engine.boats) {
        const rig = ensureBoatRig(bt.id);
        if (!rig) continue;
        const btx = bt.x * SCALE_3D;
        const btz = bt.y * SCALE_3D;
        const distSq = (bt.x - engine.player.x) ** 2 + (bt.y - engine.player.y) ** 2;
        if (distSq > 2600 * 2600) {
          rig.root.visible = false;
          continue;
        }
        rig.root.visible = true;
        const wy = getWaveHeightAt(btx, btz, engine.timeSec);
        const fx = Math.cos(bt.angle) * 2.0;
        const fz = Math.sin(bt.angle) * 2.0;
        const wyBow = getWaveHeightAt(btx + fx, btz + fz, engine.timeSec);
        const wyStern = getWaveHeightAt(btx - fx, btz - fz, engine.timeSec);
        const wyPort = getWaveHeightAt(btx - fz * 0.6, btz + fx * 0.6, engine.timeSec);
        const wyStbd = getWaveHeightAt(btx + fz * 0.6, btz - fx * 0.6, engine.timeSec);

        rig.root.position.set(btx, wy, btz);
        rig.root.rotation.y = Math.PI / 2 - bt.angle;
        rig.hullGroup.rotation.x = THREE.MathUtils.clamp((wyStern - wyBow) * 0.28, -0.18, 0.18);
        rig.hullGroup.rotation.z = THREE.MathUtils.clamp((wyPort - wyStbd) * 0.25, -0.16, 0.16);

        const moving = Math.abs(bt.speed) > 15;
        rig.wakeMesh.visible = moving;
        if (moving) {
          const spdNorm = Math.min(1.4, Math.abs(bt.speed) / 260);
          rig.wakeMesh.scale.set(0.8 + spdNorm * 0.5, 1, 0.7 + spdNorm * 0.7);
          (rig.wakeMesh.material as THREE.MeshBasicMaterial).opacity = 0.25 + spdNorm * 0.35;
        }
        if (rig.beaconL && rig.beaconR) {
          const flash = Math.floor(engine.timeSec * 10) % 2 === 0;
          rig.beaconL.emissiveIntensity = flash ? 2.2 : 0.2;
          rig.beaconR.emissiveIntensity = flash ? 0.2 : 2.2;
        }
        if (bt.id === inBoatId) activePlayerBoat = bt;
      }

      // Sync 3D Vehicles + Wheels + Bike Lean + Bicycle Pedals + AI Drivers/Riders + Brake Lights + Sirens
      const liveVehicleIds = new Set<string>();
      let activePlayerVeh: (typeof engine.vehicles)[number] | null = null;
      let activePlayerVehicleRig: VehicleRig | null = null;
      for (const v of engine.vehicles) {
        liveVehicleIds.add(v.id);
        const rig = ensureVehicleRig(v.id);
        if (!rig) continue;
        const vSpec = VEHICLE_SPECS[v.kind];
        const distSq = (v.x - engine.player.x) ** 2 + (v.y - engine.player.y) ** 2;
        if (distSq > 1900 * 1900) {
          rig.root.visible = false;
          const hiddenRider = aiRiderRigs.get(v.id);
          if (hiddenRider) hiddenRider.root.visible = false;
          continue;
        }
        rig.root.visible = true;
        const vgY = getCoastalTerrainHeight(engine.map, v.x, v.y);
        const vehAltM = v.kind === 'SMALL_PLANE' ? v.z : v.z * SCALE_3D;
        const groundBaseY = Math.max(0.02, vgY - 0.06) + vehAltM;
        rig.root.position.set(v.x * SCALE_3D, groundBaseY, v.y * SCALE_3D);
        rig.root.rotation.y = Math.PI / 2 - v.angle;
        rig.tiltGroup.rotation.z = v.leanAngle;

        if (rig.propellerGroup) {
          const propSpd = v.wrecked ? 0 : v.driverId === 'PLAYER' ? 28 + Math.abs(v.speed) * 0.25 : 0;
          rig.propellerGroup.rotation.z += dt * propSpd;
        }
        if (v.kind === 'SMALL_PLANE') {
          rig.tiltGroup.rotation.x = THREE.MathUtils.clamp(-v.vz * 0.015, -0.35, 0.35);
        }

        if (rig.crankGroup) {
          rig.crankGroup.rotation.x = v.pedalPhase;
        }

        if (rig.currentColor !== v.color) {
          rig.currentColor = v.color;
          rig.bodyPaintMat.color.set(v.color);
        }

        const wheelSpin = v.speed * SCALE_3D * dt * 2.5;
        for (const w of rig.wheels) {
          w.rotation.x += wheelSpin;
        }
        const steerVis = v.driverId === 'PLAYER' ? playerSteer : v.leanAngle * 0.55;
        for (const sw of rig.frontWheelSteerPivots) {
          sw.rotation.y = THREE.MathUtils.damp(sw.rotation.y, steerVis, 12, dt);
        }

        rig.brakeLightsMat.emissiveIntensity = v.braking ? 1.8 : 0.2;
        rig.headLightsMat.emissiveIntensity = v.headlightsOn ? 1.8 : 0.25;

        if (rig.sirenLeftMat && rig.sirenRightMat) {
          if (v.sirenOn && !v.wrecked) {
            const flash = Math.floor(engine.timeSec * 12) % 2 === 0;
            rig.sirenLeftMat.emissiveIntensity = flash ? 2.4 : 0.15;
            rig.sirenRightMat.emissiveIntensity = flash ? 0.15 : 2.4;
          } else {
            rig.sirenLeftMat.emissiveIntensity = 0.15;
            rig.sirenRightMat.emissiveIntensity = 0.15;
          }
        }

        const isPlayerCar = v.id === inVehId;
        const showAiRider = Boolean(
          v.driverId && v.driverId !== 'PLAYER' && !v.wrecked && vSpec.riderPosture !== 'NONE' && distSq < 950 * 950
        );
        if (isPlayerCar || showAiRider) {
          rig.root.updateMatrixWorld(true);
        }
        if (showAiRider) {
          const aiRider = ensureAiRiderRig(v.id, v.kind === 'POLICE');
          aiRider.root.visible = true;
          rig.tiltGroup.localToWorld(_v3Seat.copy(rig.driverSeatOffset));
          aiRider.root.position.copy(_v3Seat);
          aiRider.root.rotation.y = Math.PI / 2 - v.angle;
          aiRider.root.rotation.z = v.leanAngle;
          updateHumanAnimation(aiRider, {
            timeSec: engine.timeSec,
            walkCycle: 0,
            isMoving: false,
            sprinting: false,
            aiming: false,
            weapon: 'FISTS',
            ridingPose: vSpec.riderPosture,
            pedalPhase: v.pedalPhase,
            steerAngle: steerVis,
            phaseOffset: 1.5,
          });
        } else {
          const existingRider = aiRiderRigs.get(v.id);
          if (existingRider) existingRider.root.visible = false;
        }

        if (isPlayerCar) {
          activePlayerVeh = v;
          activePlayerVehicleRig = rig;
        }
      }
      if (vehicleRigs.size > liveVehicleIds.size + 5) {
        for (const [id, rig] of vehicleRigs.entries()) {
          if (!liveVehicleIds.has(id)) {
            exteriorGroup.remove(rig.root);
            vehicleRigs.delete(id);
          }
        }
        for (const [id, rRig] of aiRiderRigs.entries()) {
          if (!liveVehicleIds.has(id)) {
            exteriorGroup.remove(rRig.root);
            aiRiderRigs.delete(id);
          }
        }
      }

      // Sync Player 3D Human Rig AFTER Vehicles & Animals (so saddle/seat world transform is 100% synced this frame)
      const activeVehSpec = activePlayerVeh ? VEHICLE_SPECS[activePlayerVeh.kind] : null;
      const isVehicleDriver = Boolean(activePlayerVeh && activeVehSpec && activeVehSpec.riderPosture !== 'NONE');
      const ridingHorseId = engine.player.ridingHorseId;
      const ridingHorse = ridingHorseId ? engine.animals.find((a) => a.id === ridingHorseId) || null : null;
      const ridingHorseRig = ridingHorseId ? worldLifeView.getHorseRig(ridingHorseId) : undefined;

      playerRig.root.visible =
        engine.screen !== 'TITLE_MENU' && ((!inVehId && !inBoatId) || isVehicleDriver || Boolean(ridingHorse));
      if (playerRig.root.visible) {
        if (isVehicleDriver && activePlayerVeh && activeVehSpec && activePlayerVehicleRig) {
          activePlayerVehicleRig.tiltGroup.localToWorld(_v3Seat.copy(activePlayerVehicleRig.driverSeatOffset));
          playerRig.root.position.copy(_v3Seat);
          playerRig.root.rotation.y = Math.PI / 2 - activePlayerVeh.angle;
          playerRig.root.rotation.z = activePlayerVeh.leanAngle;
          updateHumanAnimation(playerRig, {
            timeSec: engine.timeSec,
            walkCycle: 0,
            isMoving: false,
            sprinting: false,
            aiming: false,
            weapon: engine.player.weapon,
            ridingPose: activeVehSpec.riderPosture,
            pedalPhase: activePlayerVeh.pedalPhase,
            steerAngle: playerSteer,
            phaseOffset: 0,
          });
        } else if (ridingHorse && ridingHorseRig && ridingHorseRig.saddleOffset) {
          ridingHorseRig.root.updateMatrixWorld(true);
          ridingHorseRig.bodyGroup.localToWorld(_v3Seat.copy(ridingHorseRig.saddleOffset));
          playerRig.root.position.copy(_v3Seat);
          playerRig.root.rotation.y = Math.PI / 2 - ridingHorse.angle;
          playerRig.root.rotation.z = 0;
          updateHumanAnimation(playerRig, {
            timeSec: engine.timeSec,
            walkCycle: ridingHorse.walkPhase,
            isMoving: Math.abs(ridingHorse.speed) > 6,
            sprinting: engine.input.sprint,
            aiming: false,
            weapon: engine.player.weapon,
            ridingPose: 'HORSE_RIDE',
            phaseOffset: 0,
          });
        } else {
          const swimBaseY = engine.player.isSwimming
            ? getWaveHeightAt(px3, pz3, engine.timeSec) - 0.12
            : Math.max(-0.08, playerGroundY);
          playerRig.root.position.set(px3, swimBaseY + engine.player.z, pz3);
          playerRig.root.rotation.y = Math.PI / 2 - engine.player.angle;
          playerRig.root.rotation.z = 0;
          const speedMag = Math.hypot(engine.player.vx, engine.player.vy);
          const moving = speedMag > 10;
          const sprintingOnFoot = engine.input.sprint && speedMag > 130;
          updateHumanAnimation(playerRig, {
            timeSec: engine.timeSec,
            walkCycle: engine.player.walkCycle,
            isMoving: moving,
            sprinting: sprintingOnFoot,
            moveSpeedNorm: Math.min(1, speedMag / 210),
            isGrounded: engine.player.isGrounded,
            isSwimming: engine.player.isSwimming,
            isFlying: engine.player.isFlying,
            meleeKind: engine.player.meleeKind,
            meleeTimer: engine.player.meleeAnimTimer,
            powerCastKind: engine.player.powerCastKind,
            powerCastTimer: engine.player.powerCastTimer,
            isDying: engine.player.isDying,
            deathProgress: engine.player.isDying ? Math.min(1, 1 - engine.player.deathTimer / 1.65) : 0,
            jumpVelY: engine.player.vz,
            landingBounce: engine.player.landingBounce,
            aiming:
              (engine.input.fire || engine.player.weapon !== 'FISTS') &&
              !engine.player.isSwimming &&
              !engine.player.isDying,
            weapon: engine.player.weapon,
            phaseOffset: 0,
          });
        }
      }

      if (activePlayerVeh && isNight && !activePlayerVeh.wrecked) {
        const fx = Math.cos(activePlayerVeh.angle);
        const fz = Math.sin(activePlayerVeh.angle);
        const vehAltY = activePlayerVeh.kind === 'SMALL_PLANE' ? activePlayerVeh.z : activePlayerVeh.z * SCALE_3D;
        carSpotLight.intensity = 42;
        carSpotLight.position.set(px3 + fx * 1.8, Math.max(0, playerGroundY) + vehAltY + 0.9, pz3 + fz * 1.8);
        carSpotLight.target.position.set(px3 + fx * 20, Math.max(0, playerGroundY) + vehAltY, pz3 + fz * 20);
      } else {
        carSpotLight.intensity = 0;
      }

      // Sync Projectiles & Particles InstancedMeshes
      const pCount = Math.min(120, engine.projectiles.length);
      projectileInstanced.count = pCount;
      for (let i = 0; i < pCount; i++) {
        const p = engine.projectiles[i];
        dummy.position.set(p.x * SCALE_3D, 1.25, p.y * SCALE_3D);
        dummy.scale.setScalar(1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        projectileInstanced.setMatrixAt(i, dummy.matrix);
      }
      projectileInstanced.instanceMatrix.needsUpdate = true;

      const ptCount = Math.min(180, engine.particles.length);
      particleInstanced.count = ptCount;
      for (let i = 0; i < ptCount; i++) {
        const pt = engine.particles[i];
        dummy.position.set(pt.x * SCALE_3D, 0.5 + (1 - pt.alpha) * 2.2, pt.y * SCALE_3D);
        dummy.scale.setScalar((pt.size / 6) * (0.6 + (1 - pt.alpha) * 1.2));
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        particleInstanced.setMatrixAt(i, dummy.matrix);
      }
      particleInstanced.instanceMatrix.needsUpdate = true;

      // 14. Third-Person Behind-the-Character / Car / Boat Camera Choreography
      const camYaw = engine.camera.yaw;
      const camPitch = engine.camera.pitch;
      const fwdX = Math.cos(camYaw);
      const fwdZ = Math.sin(camYaw);

      const baseY = activePlayerBoat
        ? getWaveHeightAt(px3, pz3, engine.timeSec)
        : engine.player.isSwimming
          ? getWaveHeightAt(px3, pz3, engine.timeSec)
          : Math.max(0, playerGroundY) +
            (activePlayerVeh
              ? activePlayerVeh.kind === 'SMALL_PLANE'
                ? activePlayerVeh.z
                : activePlayerVeh.z * SCALE_3D
              : ridingHorse
                ? ridingHorse.z + 0.55
                : engine.player.z * 0.65);
      const footSpd = Math.hypot(engine.player.vx, engine.player.vy);
      const isFootSprint = !activePlayerVeh && !activePlayerBoat && !ridingHorse && engine.input.sprint && footSpd > 130;
      let camDist = engine.player.isDying ? 4.8 : closeCamRef.current ? 2.75 : 4.15;
      let camHeightBase = baseY + (engine.player.isDying ? 2.6 : closeCamRef.current ? 1.65 : 2.05);
      let lookHeight = baseY + (engine.player.isDying ? 0.65 : 1.45);
      let targetFov = isFootSprint ? 65 : 60;

      if (activePlayerVeh) {
        const spd = Math.hypot(activePlayerVeh.vx, activePlayerVeh.vy);
        const vSpec = VEHICLE_SPECS[activePlayerVeh.kind];
        const isPlane = activePlayerVeh.kind === 'SMALL_PLANE';
        const isTwoWheel = vSpec.category === 'BIKE' || vSpec.category === 'BICYCLE';
        const isLarge =
          activePlayerVeh.kind === 'BUS' ||
          activePlayerVeh.kind === 'SCHOOL_BUS' ||
          activePlayerVeh.kind === 'TOUR_BUS' ||
          activePlayerVeh.kind === 'FIRETRUCK' ||
          activePlayerVeh.kind === 'TRUCK' ||
          activePlayerVeh.kind === 'SEMI_TRUCK' ||
          activePlayerVeh.kind === 'BULLDOZER';
        if (isPlane) {
          camDist = (closeCamRef.current ? 8.8 : 11.6) + (spd / 650) * 2.2;
          camHeightBase = baseY + 3.4;
          lookHeight = baseY + 1.25;
          targetFov = 68 + (spd / 650) * 10;
        } else {
          const baseCam = isTwoWheel ? (closeCamRef.current ? 3.9 : 5.0) : isLarge ? (closeCamRef.current ? 7.6 : 9.8) : (closeCamRef.current ? 5.6 : 7.4);
          camDist = baseCam + (spd / 600) * 1.6;
          camHeightBase = baseY + (isTwoWheel ? 2.15 : isLarge ? 3.6 : 2.65);
          lookHeight = baseY + (isTwoWheel ? 1.15 : isLarge ? 1.45 : 1.1);
          targetFov = 62 + (spd / 640) * 14;
        }
      } else if (activePlayerBoat) {
        const spd = Math.abs(activePlayerBoat.speed);
        const sizeScale = activePlayerBoat.kind === 'YACHT' ? 14 : activePlayerBoat.kind === 'JETSKI' ? 5.8 : 9.2;
        camDist = sizeScale + (spd / 460) * 2.0;
        camHeightBase = baseY + (activePlayerBoat.kind === 'YACHT' ? 4.2 : 2.6);
        lookHeight = baseY + 1.0;
        targetFov = 64 + (spd / 460) * 10;
      } else if (ridingHorse) {
        camDist = closeCamRef.current ? 3.9 : 5.4;
        camHeightBase = baseY + 2.45;
        lookHeight = baseY + 1.45;
        targetFov = engine.input.sprint ? 66 : 62;
      }

      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, dt);
        camera.updateProjectionMatrix();
      }

      // Pull camera closer if blocked by a building behind player (skip when airborne or boating)
      let safeDist = camDist;
      const isAirborne = Boolean(
        (activePlayerVeh && activePlayerVeh.z > (activePlayerVeh.kind === 'SMALL_PLANE' ? 2.5 : 20)) ||
          engine.player.isFlying
      );
      if (!activePlayerBoat && !isAirborne) {
        for (let step = 1; step <= 8; step++) {
          const testDist = (camDist * step) / 8;
          const tx = engine.player.x - fwdX * (testDist / SCALE_3D);
          const ty = engine.player.y - fwdZ * (testDist / SCALE_3D);
          if (engine.isPointBlockedByBuilding(tx, ty, 4)) {
            safeDist = Math.max(1.4, ((step - 1) * camDist) / 8);
            break;
          }
        }
      }

      const horizDist = safeDist * Math.cos(camPitch);
      const vertOffset = camHeightBase + safeDist * Math.sin(camPitch) * 0.7;

      const shakeX = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 0.04 : 0;
      const shakeY = engine.camera.shake > 0 ? (Math.random() - 0.5) * engine.camera.shake * 0.04 : 0;

      if (engine.cricket?.active) {
        const cr = engine.cricket;
        const bx3 = cr.batsmanX * SCALE_3D;
        const bz3 = cr.batsmanY * SCALE_3D;
        const bwX3 = cr.bowlerX * SCALE_3D;
        const bwZ3 = cr.bowlerY * SCALE_3D;
        const dx = bwX3 - bx3;
        const dz = bwZ3 - bz3;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const ux = dx / len;
        const uz = dz / len;
        const pitchBaseY = Math.max(0.1, getCoastalTerrainHeight(engine.map, cr.batsmanX, cr.batsmanY));
        _v3A.set(bx3 - ux * 5.2, pitchBaseY + 2.85, bz3 - uz * 5.2);
        _v3B.set(bx3 + ux * 12.0 + Math.sin(cr.aimAngle) * 3.0, pitchBaseY + 1.15, bz3 + uz * 12.0);
      } else if (engine.golf?.active) {
        const gf = engine.golf;
        const bx3 = gf.ballX * SCALE_3D;
        const bz3 = gf.ballY * SCALE_3D;
        const gY = Math.max(0.1, getCoastalTerrainHeight(engine.map, gf.ballX, gf.ballY));
        const ax = Math.cos(gf.aimAngle);
        const az = Math.sin(gf.aimAngle);
        const camBack = gf.phase === 'BALL_FLIGHT' ? 6.5 : 4.6;
        _v3A.set(bx3 - ax * camBack, gY + 2.15 + gf.ballZ * 0.4, bz3 - az * camBack);
        _v3B.set(bx3 + ax * 14.0, gY + 0.8 + gf.ballZ * 0.5, bz3 + az * 14.0);
      } else {
        _v3A.set(px3 - fwdX * horizDist + shakeX, vertOffset + shakeY, pz3 - fwdZ * horizDist);
        _v3B.set(px3 + fwdX * 2.2, lookHeight, pz3 + fwdZ * 2.2);
      }

      if (!camPosInitialized) {
        camCurrentPos.copy(_v3A);
        camLookTarget.copy(_v3B);
        camPosInitialized = true;
      } else {
        camCurrentPos.x = THREE.MathUtils.damp(camCurrentPos.x, _v3A.x, 12, dt);
        camCurrentPos.y = THREE.MathUtils.damp(camCurrentPos.y, _v3A.y, 10, dt);
        camCurrentPos.z = THREE.MathUtils.damp(camCurrentPos.z, _v3A.z, 12, dt);
        camLookTarget.x = THREE.MathUtils.damp(camLookTarget.x, _v3B.x, 15, dt);
        camLookTarget.y = THREE.MathUtils.damp(camLookTarget.y, _v3B.y, 15, dt);
        camLookTarget.z = THREE.MathUtils.damp(camLookTarget.z, _v3B.z, 15, dt);
      }

      camera.position.copy(camCurrentPos);
      camera.lookAt(camLookTarget);

      renderer.render(scene, camera);

      speechAccum += dt;
      if (speechAccum >= 0.05) {
        speechAccum = 0;
        const nextTags: SpeechTag[] = [];
        for (const c of engine.citizens) {
          if (!c.alive || !c.speechBubble) continue;
          const dist = Math.hypot(c.x - engine.player.x, c.y - engine.player.y);
          if (dist > 450) continue;
          const cy = Math.max(0, getCoastalTerrainHeight(engine.map, c.x, c.y));
          _v3Proj.set(c.x * SCALE_3D, cy + 2.15, c.y * SCALE_3D);
          _v3Proj.project(camera);
          if (_v3Proj.z < 1) {
            nextTags.push({
              id: c.id,
              text: c.speechBubble,
              x: ((_v3Proj.x + 1) / 2) * vw,
              y: (-(_v3Proj.y - 1) / 2) * vh,
            });
            if (nextTags.length >= 5) break;
          }
        }
        setSpeechTags(nextTags);
      }

      hudAccum += dt;
      if (hudAccum >= 0.08) {
        hudAccum = 0;
        onHudTickRef.current();
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentElement === mount) mount.removeChild(canvas);
    };
  }, [engine]);

  return (
    <div
      className="relative w-full h-full bg-neutral-950"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Center Reticle when playing on foot or driving */}
      {engine.screen === 'PLAYING' && !paused && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-400/80 ring-2 ring-neutral-950/60" />
        </div>
      )}

      {/* Projected 3D Citizen Speech Bubbles */}
      {speechTags.map((tag) => (
        <div
          key={tag.id}
          style={{ transform: `translate3d(${tag.x}px, ${tag.y}px, 0) translate(-50%, -100%)` }}
          className="pointer-events-none fixed top-0 left-0 z-10 px-2.5 py-1 rounded-md bg-neutral-950/90 border border-amber-400/60 text-[11px] font-medium text-amber-200 whitespace-nowrap shadow-md"
        >
          {tag.text}
        </div>
      ))}

      {/* Camera Toggle Hint */}
      {engine.screen === 'PLAYING' && (
        <button
          type="button"
          onClick={() => {
            closeCamRef.current = !closeCamRef.current;
            setCloseCam(closeCamRef.current);
          }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg bg-neutral-950/88 border border-neutral-800 text-[11px] font-medium text-neutral-300 hover:border-amber-400 transition-colors"
        >
          {closeCam ? 'Camera: Close Shoulder (V)' : 'Camera: Behind Character (V) · Right-Drag Look'}
        </button>
      )}

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/95 text-neutral-200 text-sm">
          Restoring 3D graphics context...
        </div>
      )}
    </div>
  );
}
