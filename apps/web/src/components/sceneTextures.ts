import * as THREE from 'three';

export type MaterialKind = 'wood' | 'marble' | 'granite' | 'ceramic' | 'acrylic' | 'plaster';

const textureCache = new Map<string, THREE.CanvasTexture>();

export function detectMaterialKind(finishName: string | undefined, slotKey: string): MaterialKind {
  const n = (finishName ?? '').toLowerCase();
  if (n.includes('wood') || n.includes('oak') || n.includes('laminate')) return 'wood';
  if (n.includes('marble') || n.includes('quartz')) return 'marble';
  if (n.includes('granite') || n.includes('stone')) return 'granite';
  if (n.includes('acrylic')) return 'acrylic';
  if (n.includes('ceramic') || n.includes('tile') || n.includes('splash')) return 'ceramic';
  if (slotKey.startsWith('wall_')) return 'plaster';
  if (slotKey.startsWith('cab_')) return 'wood';
  if (slotKey.startsWith('top_')) return 'granite';
  return 'ceramic';
}

export function getMaterialProps(kind: MaterialKind): { roughness: number; metalness: number } {
  switch (kind) {
    case 'marble':
      return { roughness: 0.18, metalness: 0.06 };
    case 'acrylic':
      return { roughness: 0.16, metalness: 0.08 };
    case 'granite':
      return { roughness: 0.34, metalness: 0.08 };
    case 'wood':
      return { roughness: 0.56, metalness: 0.03 };
    case 'ceramic':
      return { roughness: 0.42, metalness: 0.04 };
    case 'plaster':
    default:
      return { roughness: 0.86, metalness: 0.01 };
  }
}

export function getProceduralTexture(kind: MaterialKind, repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const key = `${kind}:${repeatX}:${repeatY}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  if (kind === 'wood') {
    const plankH = size / 4;
    for (let p = 0; p < 4; p++) {
      const shade = 232 + ((p * 7) % 18);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 4})`;
      ctx.fillRect(0, p * plankH, size, plankH);

      for (let i = 0; i < 24; i++) {
        const y = p * plankH + (i / 24) * plankH;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(110, 85, 60, 0.14)' : 'rgba(140, 110, 80, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.33, y + Math.sin(i + p) * 2.5, size * 0.66, y - Math.cos(i) * 2.5, size, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(70, 50, 35, 0.28)';
      ctx.fillRect(0, p * plankH, size, 1.5);
      const jointX = ((p * 97 + 40) % (size - 40)) + 20;
      ctx.fillRect(jointX, p * plankH, 1.5, plankH);
    }
  } else if (kind === 'marble') {
    for (let v = 0; v < 10; v++) {
      ctx.strokeStyle = v % 2 === 0 ? 'rgba(130, 124, 116, 0.16)' : 'rgba(170, 162, 152, 0.12)';
      ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.1;
      ctx.beginPath();
      let x = (v * 31) % size;
      let y = 0;
      ctx.moveTo(x, y);
      for (let step = 1; step <= 8; step++) {
        x += Math.sin(step * 1.1 + v) * 22 + 10;
        y = (step / 8) * size;
        ctx.lineTo(x % size, y);
      }
      ctx.stroke();
    }
  } else if (kind === 'granite') {
    for (let i = 0; i < 950; i++) {
      const x = (i * 73) % size;
      const y = (i * 139 + (i % 7) * 19) % size;
      const r = (i % 3) + 0.7;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(40,40,42,0.16)' : i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(120,115,108,0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'ceramic') {
    const step = size / 4;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const tone = 240 + ((gx + gy) % 3) * 4;
        ctx.fillStyle = `rgb(${tone}, ${tone}, ${tone - 2})`;
        ctx.fillRect(gx * step + 1, gy * step + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = 'rgba(110, 105, 98, 0.24)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= 4; g++) {
      ctx.beginPath();
      ctx.moveTo(g * step, 0);
      ctx.lineTo(g * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g * step);
      ctx.lineTo(size, g * step);
      ctx.stroke();
    }
  } else if (kind === 'acrylic') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.5, 'rgba(246,246,246,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    for (let i = 0; i < 650; i++) {
      const x = (i * 53) % size;
      const y = (i * 97) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.028)' : 'rgba(255,255,255,0.035)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}
