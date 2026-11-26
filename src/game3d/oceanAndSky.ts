import * as THREE from 'three';

export interface SkySystem {
  dome: THREE.Mesh;
  update: (
    timeSec: number,
    hour: number,
    playerX: number,
    playerZ: number,
    sunDirOut: THREE.Vector3,
    horizonColorOut: THREE.Color
  ) => void;
}

export interface OceanSystem {
  mesh: THREE.Mesh;
  update: (timeSec: number, sunDir: THREE.Vector3, skyHorizon: THREE.Color, sunIntensity: number) => void;
}

// Exact shared wave math between GPU ocean vertex shader and CPU boat buoyancy physics
export function getWaveHeightAt(wx: number, wz: number, timeSec: number): number {
  const w1 = Math.sin(wx * 0.14 + timeSec * 1.65) * 0.16;
  const w2 = Math.cos(wz * 0.18 - timeSec * 1.35) * 0.13;
  const w3 = Math.sin((wx * 0.09 + wz * 0.11) + timeSec * 2.15) * 0.09;
  return -0.22 + w1 + w2 + w3;
}

export function createAtmosphericSky(scene: THREE.Scene): SkySystem {
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color('#6ca2d8') },
      uHorizonColor: { value: new THREE.Color('#d8e8f5') },
      uSunColor: { value: new THREE.Color('#fffbeb') },
      uCloudColor: { value: new THREE.Color('#ffffff') },
      uCloudShadowColor: { value: new THREE.Color('#b6cadb') },
      uNightFactor: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudShadowColor;
      uniform float uNightFactor;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * valueNoise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.15, 1.0);
        float hBlend = pow(1.0 - max(0.0, elev), 1.95);
        vec3 sky = mix(uZenithColor, uHorizonColor, hBlend);

        // Realistic Mie scattering & solar disc
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        float mieGlow = pow(sunDot, 10.0) * 0.32 + pow(sunDot, 88.0) * 0.55;
        float sunDisc = smoothstep(0.9987, 0.9994, sunDot);
        sky += uSunColor * (mieGlow * (1.0 - uNightFactor * 0.78) + sunDisc * (1.0 - uNightFactor * 0.88) * 1.25);

        // Sunset horizon warm band
        float horizonGlow = exp(-abs(dir.y) * 9.0) * max(0.0, 1.0 - abs(uSunDir.y) * 2.2);
        sky += vec3(0.95, 0.48, 0.22) * horizonGlow * 0.42 * (1.0 - uNightFactor * 0.7);

        // Night moon + twinkling starfield
        if (uNightFactor > 0.05 && dir.y > 0.02) {
          vec3 moonDir = normalize(vec3(-uSunDir.x, max(0.25, -uSunDir.y + 0.35), -uSunDir.z));
          float moonDot = max(0.0, dot(dir, moonDir));
          float moonDisc = smoothstep(0.9988, 0.9993, moonDot);
          float moonHalo = pow(moonDot, 40.0) * 0.25;
          sky += vec3(0.85, 0.92, 1.0) * (moonDisc + moonHalo) * uNightFactor;

          vec3 starGrid = floor(dir * 260.0);
          float s = hash(starGrid);
          if (s > 0.994) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + s * 600.0);
            sky += vec3(0.9, 0.95, 1.0) * twinkle * uNightFactor * smoothstep(0.02, 0.25, dir.y);
          }
        }

        // Soft multi-octave drifting clouds projected onto overhead sky plane
        if (dir.y > 0.025) {
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 0.72 + vec2(uTime * 0.0085, uTime * 0.0032);
          float n1 = fbm(cloudUv);
          float n2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.004, 0.0));
          float density = smoothstep(0.47, 0.78, n1 * 0.72 + n2 * 0.28);
          float horizonFade = smoothstep(0.025, 0.22, dir.y);
          float cloudAlpha = density * horizonFade * (1.0 - uNightFactor * 0.55) * 0.85;
          vec3 cloudCol = mix(uCloudShadowColor, uCloudColor, smoothstep(0.45, 0.78, n1) * 0.75 + sunDot * 0.25);
          sky = mix(sky, cloudCol, cloudAlpha);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1050, 48, 32), skyMat);
  dome.frustumCulled = false;
  scene.add(dome);

  const _zenDay = new THREE.Color('#6ca2d8');
  const _horDay = new THREE.Color('#d8e8f5');
  const _zenDusk = new THREE.Color('#3b467a');
  const _horDusk = new THREE.Color('#e89968');
  const _zenNight = new THREE.Color('#070b14');
  const _horNight = new THREE.Color('#131c2e');
  const _cloudDay = new THREE.Color('#ffffff');
  const _cloudShadowDay = new THREE.Color('#b8ccde');
  const _cloudDusk = new THREE.Color('#fcd0a8');
  const _cloudNight = new THREE.Color('#273244');

  const update: SkySystem['update'] = (timeSec, hour, playerX, playerZ, sunDirOut, horizonColorOut) => {
    dome.position.set(playerX, 0, playerZ);
    skyMat.uniforms.uTime.value = timeSec;

    // Sun orbital arc across day (6:00 sunrise -> 12:30 zenith -> 19:00 sunset)
    const dayTheta = ((hour - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(dayTheta);
    const sunX = Math.cos(dayTheta) * 0.85;
    const sunZ = 0.42;
    sunDirOut.set(sunX, Math.max(-0.35, sunY), sunZ).normalize();
    skyMat.uniforms.uSunDir.value.copy(sunDirOut);

    let nightFactor = 0;
    if (hour >= 7 && hour < 16.8) {
      skyMat.uniforms.uZenithColor.value.copy(_zenDay);
      skyMat.uniforms.uHorizonColor.value.copy(_horDay);
      skyMat.uniforms.uSunColor.value.set('#fffbeb');
      skyMat.uniforms.uCloudColor.value.copy(_cloudDay);
      skyMat.uniforms.uCloudShadowColor.value.copy(_cloudShadowDay);
      nightFactor = 0;
    } else if (hour >= 16.8 && hour < 19.8) {
      const t = (hour - 16.8) / 3.0;
      const duskBell = Math.sin(Math.min(1, t) * Math.PI);
      skyMat.uniforms.uZenithColor.value.lerpColors(_zenDay, _zenDusk, Math.min(1, t * 1.4));
      if (t > 0.6) skyMat.uniforms.uZenithColor.value.lerp(_zenNight, (t - 0.6) / 0.4);
      skyMat.uniforms.uHorizonColor.value.lerpColors(_horDay, _horDusk, duskBell);
      if (t > 0.55) skyMat.uniforms.uHorizonColor.value.lerp(_horNight, (t - 0.55) / 0.45);
      skyMat.uniforms.uSunColor.value.set('#fb923c');
      skyMat.uniforms.uCloudColor.value.lerpColors(_cloudDay, _cloudDusk, duskBell);
      skyMat.uniforms.uCloudShadowColor.value.lerpColors(_cloudShadowDay, _cloudNight, Math.min(1, t * 1.1));
      if (t > 0.65) skyMat.uniforms.uCloudColor.value.lerp(_cloudNight, (t - 0.65) / 0.35);
      nightFactor = Math.max(0, (t - 0.45) / 0.55);
    } else if (hour >= 5 && hour < 7) {
      const t = (hour - 5) / 2.0;
      const dawnBell = Math.sin(t * Math.PI);
      skyMat.uniforms.uZenithColor.value.lerpColors(_zenNight, _zenDay, t);
      skyMat.uniforms.uHorizonColor.value.lerpColors(_horNight, _horDusk, dawnBell);
      skyMat.uniforms.uHorizonColor.value.lerp(_horDay, t * 0.8);
      skyMat.uniforms.uSunColor.value.set('#fde68a');
      skyMat.uniforms.uCloudColor.value.lerpColors(_cloudNight, _cloudDay, t);
      skyMat.uniforms.uCloudShadowColor.value.lerpColors(_cloudNight, _cloudShadowDay, t);
      nightFactor = 1 - t;
    } else {
      skyMat.uniforms.uZenithColor.value.copy(_zenNight);
      skyMat.uniforms.uHorizonColor.value.copy(_horNight);
      skyMat.uniforms.uSunColor.value.set('#94a3b8');
      skyMat.uniforms.uCloudColor.value.copy(_cloudNight);
      skyMat.uniforms.uCloudShadowColor.value.copy(_cloudNight);
      nightFactor = 1;
    }

    skyMat.uniforms.uNightFactor.value = nightFactor;
    horizonColorOut.copy(skyMat.uniforms.uHorizonColor.value);
  };

  return { dome, update };
}

export function createWaveOcean(scene: THREE.Scene, worldCenterX: number, worldCenterZ: number): OceanSystem {
  const oceanGeo = new THREE.PlaneGeometry(2400, 2400, 150, 150);
  oceanGeo.rotateX(-Math.PI / 2);

  const oceanMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
      uSkyHorizon: { value: new THREE.Color('#bae6fd') },
      uSunIntensity: { value: 1.0 },
      uFogColor: { value: new THREE.Color('#bae6fd') },
      uFogDensity: { value: 0.0026 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;

      void main() {
        vec4 worldBase = modelMatrix * vec4(position, 1.0);
        float wx = worldBase.x;
        float wz = worldBase.z;

        float w1 = sin(wx * 0.14 + uTime * 1.65) * 0.16;
        float w2 = cos(wz * 0.18 - uTime * 1.35) * 0.13;
        float w3 = sin((wx * 0.09 + wz * 0.11) + uTime * 2.15) * 0.09;
        float h = w1 + w2 + w3;

        // Analytical wave partial derivatives for crisp normal lighting
        float dHx = cos(wx * 0.14 + uTime * 1.65) * 0.14 * 0.16 + cos((wx * 0.09 + wz * 0.11) + uTime * 2.15) * 0.09 * 0.09;
        float dHz = -sin(wz * 0.18 - uTime * 1.35) * 0.18 * 0.13 + cos((wx * 0.09 + wz * 0.11) + uTime * 2.15) * 0.11 * 0.09;

        vec3 displaced = position;
        displaced.y += h;
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(vec3(-dHx, 1.0, -dHz));
        vWaveHeight = h;

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSkyHorizon;
      uniform float uSunIntensity;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        // Subtle fine normal ripples
        float r1 = sin(vWorldPos.x * 1.1 + uTime * 3.0) * cos(vWorldPos.z * 1.2 - uTime * 2.4) * 0.08;
        vec3 N = normalize(vNormal + vec3(r1, 0.0, r1 * 0.8));

        // Coastal depth estimate around Main Island, Apex Island (east), Emerald Island (south), and Outlaw Island (SE)
        float shallowMask = smoothstep(48.0, 0.0, abs(vWorldPos.x - 18.0)) +
                            smoothstep(42.0, 0.0, abs(vWorldPos.z - 275.0)) +
                            smoothstep(38.0, 0.0, abs(vWorldPos.x - 278.0)) +
                            smoothstep(46.0, 0.0, abs(vWorldPos.x - 445.0)) +
                            smoothstep(46.0, 0.0, abs(vWorldPos.z - 442.0)) +
                            smoothstep(52.0, 0.0, length(vWorldPos.xz - vec2(150.0, 360.0)) - 68.0) +
                            smoothstep(52.0, 0.0, length(vWorldPos.xz - vec2(370.0, 150.0)) - 68.0) +
                            smoothstep(52.0, 0.0, length(vWorldPos.xz - vec2(375.0, 375.0)) - 68.0);
        shallowMask = clamp(shallowMask, 0.0, 1.0);

        vec3 deepCol = vec3(0.025, 0.16, 0.30);
        vec3 shallowCol = vec3(0.05, 0.46, 0.58);
        vec3 waterCol = mix(deepCol, shallowCol, shallowMask * 0.78) * (0.45 + 0.55 * uSunIntensity);

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(0.0, dot(viewDir, N)), 3.2);
        vec3 col = mix(waterCol, uSkyHorizon * 0.85, clamp(fresnel * 0.78, 0.08, 0.85));

        // Crisp sun specular sparkles
        vec3 H = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0, dot(N, H)), 140.0) * 1.45 * uSunIntensity;
        col += vec3(1.0, 0.96, 0.84) * spec;

        // Animated white crest foam on high wave peaks
        float foam = smoothstep(0.24, 0.36, vWaveHeight + sin(vWorldPos.x * 0.5 + vWorldPos.z * 0.4 + uTime) * 0.04);
        col = mix(col, vec3(0.92, 0.97, 1.0), foam * 0.48 * (0.4 + 0.6 * uSunIntensity));

        // Distance exponential fog matching scene.fog
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 0.92);
      }
    `,
  });

  const mesh = new THREE.Mesh(oceanGeo, oceanMat);
  mesh.position.set(worldCenterX, -0.22, worldCenterZ);
  scene.add(mesh);

  const update: OceanSystem['update'] = (timeSec, sunDir, skyHorizon, sunIntensity) => {
    oceanMat.uniforms.uTime.value = timeSec;
    oceanMat.uniforms.uSunDir.value.copy(sunDir);
    oceanMat.uniforms.uSkyHorizon.value.copy(skyHorizon);
    oceanMat.uniforms.uFogColor.value.copy(skyHorizon);
    oceanMat.uniforms.uSunIntensity.value = sunIntensity;
  };

  return { mesh, update };
}
