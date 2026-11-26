import * as THREE from 'three';

export interface CityTextures {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  rock: THREE.CanvasTexture;
  pierWood: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  facades: {
    DOWNTOWN: THREE.CanvasTexture;
    CHINATOWN: THREE.CanvasTexture;
    HARBOR: THREE.CanvasTexture;
    MIDTOWN: THREE.CanvasTexture;
    CENTRAL_PARK: THREE.CanvasTexture;
    SUNSET_BEACH: THREE.CanvasTexture;
    LIBERTY_HILLS: THREE.CanvasTexture;
    ART_DECO: THREE.CanvasTexture;
    HOSPITAL: THREE.CanvasTexture;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas: HTMLCanvasElement, maxAniso: number, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createCityTextures(maxAniso: number): CityTextures {
  // 1. Realistic Dark Grey Weathered Asphalt with Aggregate, Tire Tracks & Cracks
  const asp = makeCanvas(512, 512);
  const actx = asp.getContext('2d')!;
  actx.fillStyle = '#2b2d32';
  actx.fillRect(0, 0, 512, 512);

  // Subtle darker tire-wear lanes
  const tireGrad = actx.createLinearGradient(0, 0, 512, 0);
  tireGrad.addColorStop(0.0, 'rgba(18,19,22,0)');
  tireGrad.addColorStop(0.22, 'rgba(15,16,19,0.22)');
  tireGrad.addColorStop(0.36, 'rgba(18,19,22,0)');
  tireGrad.addColorStop(0.64, 'rgba(18,19,22,0)');
  tireGrad.addColorStop(0.78, 'rgba(15,16,19,0.22)');
  tireGrad.addColorStop(1.0, 'rgba(18,19,22,0)');
  actx.fillStyle = tireGrad;
  actx.fillRect(0, 0, 512, 512);

  // Mineral aggregate speckle
  for (let i = 0; i < 14000; i++) {
    const shade = 30 + ((i * 37) % 34);
    actx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
    actx.fillRect(((i * 97) % 509), ((i * 193) % 511), 2, 2);
  }

  // Hairline branching asphalt cracks & tar repairs
  for (let c = 0; c < 14; c++) {
    let cx = ((c * 149) % 440) + 36;
    let cy = ((c * 211) % 440) + 36;
    actx.strokeStyle = 'rgba(12, 13, 16, 0.78)';
    actx.lineWidth = 1.4 + (c % 2) * 0.7;
    actx.beginPath();
    actx.moveTo(cx, cy);
    for (let seg = 0; seg < 7; seg++) {
      cx += Math.sin(c * 2.1 + seg * 1.4) * 22 + 8;
      cy += Math.cos(c * 1.7 + seg * 1.9) * 20;
      actx.lineTo(cx, cy);
    }
    actx.stroke();

    // Subtle worn lighter edge next to crack
    actx.strokeStyle = 'rgba(95, 99, 108, 0.24)';
    actx.lineWidth = 0.9;
    actx.stroke();
  }

  // 2. Concrete sidewalk paving slabs
  const sw = makeCanvas(256, 256);
  const sctx = sw.getContext('2d')!;
  sctx.fillStyle = '#5d626a';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = '#3f434a';
  sctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) {
    sctx.beginPath();
    sctx.moveTo(x, 0);
    sctx.lineTo(x, 256);
    sctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    sctx.beginPath();
    sctx.moveTo(0, y);
    sctx.lineTo(256, y);
    sctx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    sctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    sctx.fillRect(((i * 67) % 254), ((i * 113) % 254), 2, 2);
  }

  // 3. Natural Dark Green Textured Grass (deep turf, soil & organic blades — zero neon green)
  const gr = makeCanvas(512, 512);
  const gctx = gr.getContext('2d')!;
  gctx.fillStyle = '#1b361e';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const px = ((i * 89) % 500);
    const py = ((i * 157) % 500);
    const rad = 12 + (i % 18);
    gctx.fillStyle = i % 3 === 0 ? 'rgba(20, 42, 22, 0.35)' : 'rgba(42, 68, 36, 0.25)';
    gctx.beginPath();
    gctx.arc(px, py, rad, 0, Math.PI * 2);
    gctx.fill();
  }
  for (let i = 0; i < 9500; i++) {
    const x = (i * 101) % 510;
    const y = (i * 179) % 510;
    const mod = i % 5;
    gctx.fillStyle =
      mod === 0 ? '#142916' : mod === 1 ? '#234424' : mod === 2 ? '#294c29' : mod === 3 ? '#1a341c' : '#2d4224';
    gctx.fillRect(x, y, 2, 4);
  }

  // 3b. Monochrome terrain micro-detail map (multiplied with vertex colors for ground texture everywhere)
  const td = makeCanvas(256, 256);
  const tdctx = td.getContext('2d')!;
  tdctx.fillStyle = '#ebebeb';
  tdctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const v = 198 + ((i * 43) % 55);
    tdctx.fillStyle = `rgb(${v},${v},${v})`;
    tdctx.fillRect((i * 73) % 255, (i * 139) % 255, 2, 3);
  }

  // 4. Golden Beach Sand with wind ripples & pebbles
  const snd = makeCanvas(256, 256);
  const snctx = snd.getContext('2d')!;
  snctx.fillStyle = '#c8a974';
  snctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    snctx.fillStyle = 'rgba(196, 158, 102, 0.22)';
    snctx.fillRect(0, y + Math.sin(y * 0.1) * 2, 256, 2);
  }
  for (let i = 0; i < 2400; i++) {
    snctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,246,224,0.28)' : 'rgba(161,128,82,0.22)';
    snctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // 5. Coastal Cliff Rock
  const rk = makeCanvas(256, 256);
  const rctx = rk.getContext('2d')!;
  rctx.fillStyle = '#57534e';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    rctx.fillStyle = Math.random() > 0.5 ? '#6b6661' : '#44403c';
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 2 + Math.random() * 4);
  }

  // 6. Pier wood planks
  const pw = makeCanvas(256, 256);
  const pctx = pw.getContext('2d')!;
  pctx.fillStyle = '#6c4223';
  pctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    pctx.fillStyle = y % 64 === 0 ? '#784a28' : '#633c1f';
    pctx.fillRect(0, y, 256, 30);
    pctx.fillStyle = '#3e2310';
    pctx.fillRect(0, y + 30, 256, 2);
  }

  // 7. Harbor water texture fallback
  const wt = makeCanvas(256, 256);
  const wctx = wt.getContext('2d')!;
  wctx.fillStyle = '#0c4a6e';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    wctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
    wctx.fillRect(Math.random() * 230, Math.random() * 250, 18 + Math.random() * 22, 2);
  }

  // 8. Architectural Building Facade Textures
  const makeFacade = (
    base: string,
    frame: string,
    litColor: string,
    cols: number,
    rows: number,
    warmLitChance: number,
    style: 'GLASS' | 'BRICK' | 'WAREHOUSE' | 'PAGODA' | 'ART_DECO'
  ) => {
    const fc = makeCanvas(256, 512);
    const ctx = fc.getContext('2d')!;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 512);

    if (style === 'WAREHOUSE') {
      // Corrugated steel vertical ribs
      for (let x = 0; x < 256; x += 10) {
        ctx.fillStyle = x % 20 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x, 0, 5, 512);
      }
    } else if (style === 'BRICK') {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 0; y < 512; y += 10) {
        ctx.fillRect(0, y, 256, 1.5);
      }
    } else if (style === 'ART_DECO') {
      // Vertical stone fluting
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(x, 0, 6, 512);
      }
    }

    const cw = 256 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = frame;
      ctx.fillRect(0, r * rh, 256, style === 'GLASS' ? 5 : 4);
      for (let c = 0; c < cols; c++) {
        const wx = c * cw + (style === 'GLASS' ? 3 : 7);
        const wy = r * rh + (style === 'GLASS' ? 6 : 10);
        const ww = cw - (style === 'GLASS' ? 6 : 14);
        const wh = rh - (style === 'GLASS' ? 9 : 17);
        const isLit = r < rows - 1 && Math.random() < warmLitChance;
        ctx.fillStyle = isLit ? litColor : style === 'GLASS' ? '#1e3a5f' : '#152030';
        ctx.fillRect(wx, wy, ww, wh);
        // Window reflection sheen
        ctx.fillStyle = isLit ? 'rgba(255,255,255,0.26)' : 'rgba(148,163,184,0.18)';
        ctx.fillRect(wx + 2, wy + 2, ww * 0.35, wh - 4);
      }
    }
    // Ground floor storefront band
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 512 - rh, 256, rh);
    ctx.fillStyle = litColor;
    ctx.fillRect(14, 512 - rh + 12, 228, rh - 18);
    return finalizeTexture(fc, maxAniso);
  };

  return {
    asphalt: finalizeTexture(asp, maxAniso, 1, 1),
    sidewalk: finalizeTexture(sw, maxAniso, 2, 2),
    grass: finalizeTexture(gr, maxAniso, 3, 3),
    terrainDetail: finalizeTexture(td, maxAniso, 26, 26),
    sand: finalizeTexture(snd, maxAniso, 3, 3),
    rock: finalizeTexture(rk, maxAniso, 2, 2),
    pierWood: finalizeTexture(pw, maxAniso, 2, 2),
    water: finalizeTexture(wt, maxAniso, 4, 4),
    facades: {
      DOWNTOWN: makeFacade('#18212f', '#0b111c', '#7dd3fc', 6, 12, 0.55, 'GLASS'),
      CHINATOWN: makeFacade('#521616', '#2e0b0b', '#facc15', 4, 7, 0.65, 'PAGODA'),
      HARBOR: makeFacade('#333b46', '#1e242c', '#fb923c', 4, 4, 0.35, 'WAREHOUSE'),
      MIDTOWN: makeFacade('#5f372b', '#381e17', '#fde68a', 4, 8, 0.5, 'BRICK'),
      CENTRAL_PARK: makeFacade('#857f77', '#57534e', '#d9f99d', 4, 4, 0.5, 'ART_DECO'),
      SUNSET_BEACH: makeFacade('#a99272', '#0e7490', '#67e8f9', 4, 4, 0.6, 'BRICK'),
      LIBERTY_HILLS: makeFacade('#9b8d7d', '#57534e', '#fcd34d', 4, 5, 0.45, 'BRICK'),
      ART_DECO: makeFacade('#646d7a', '#333b44', '#fde047', 5, 10, 0.5, 'ART_DECO'),
      HOSPITAL: makeFacade('#9aa5b4', '#475569', '#bae6fd', 6, 8, 0.7, 'GLASS'),
    },
  };
}
