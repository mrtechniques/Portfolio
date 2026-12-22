import * as THREE from 'three';
import { CmsProject } from '@software/types/cms';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let drawn = 0;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      drawn++;
      if (drawn >= maxLines) {
        ctx.fillText(`${line}…`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function createBannerTexture(
  eyebrow: string,
  title: string,
  subtitle: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 520;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle translucent backing glass plate
  ctx.fillStyle = 'rgba(5, 10, 24, 0.58)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 28);
  ctx.fill();
  ctx.stroke();

  // Eyebrow
  ctx.fillStyle = accent;
  ctx.font = '600 26px "Fira Code", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(eyebrow.toUpperCase(), canvas.width / 2, 74);

  // Main title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Cinzel", Georgia, serif';
  ctx.fillText(title.slice(0, 26), canvas.width / 2, 148);

  // Subtitle
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '400 32px system-ui, sans-serif';
  wrapText(ctx, subtitle, canvas.width / 2, 288, 1140, 46, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createChapterTitleTexture(
  indexLabel: string,
  category: string,
  title: string,
  status: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 22, 8, 246);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '600 26px "Fira Code", monospace';
  ctx.fillStyle = accent;
  ctx.fillText(`CHAPTER ${indexLabel}  //  ${category.toUpperCase()}  ·  ${status.toUpperCase()}`, 34, 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 68px "Cinzel", Georgia, serif';
  wrapText(ctx, title, 34, 86, 1200, 78, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createProjectPanelTexture(
  project: CmsProject,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  // Physical monolith display card surface
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(8, 16, 36, 0.94)');
  grad.addColorStop(1, 'rgba(4, 8, 20, 0.97)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(10, 10, canvas.width - 20, canvas.height - 20, 24);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top hairline header
  ctx.fillStyle = accent;
  ctx.font = '600 22px "Fira Code", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${project.category.toUpperCase()}  •  ${project.status.toUpperCase()}`, 52, 48);

  // Tagline
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 34px system-ui, sans-serif';
  let y = wrapText(ctx, project.tagline || project.name, 52, 104, 920, 44, 2);

  // Description
  ctx.fillStyle = 'rgba(203, 213, 225, 0.88)';
  ctx.font = '400 24px system-ui, sans-serif';
  y = wrapText(ctx, project.description, 52, y + 20, 920, 36, 5);

  // Optional Architecture note
  if (project.architecture) {
    ctx.fillStyle = accent;
    ctx.font = '600 18px "Fira Code", monospace';
    ctx.fillText('ARCHITECTURE', 52, y + 22);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.font = '400 20px system-ui, sans-serif';
    y = wrapText(ctx, project.architecture, 52, y + 52, 920, 28, 2);
  }

  // Metrics strip (only if real metrics exist)
  if (project.metrics && project.metrics.length > 0) {
    let mx = 52;
    const my = 492;
    project.metrics.slice(0, 3).forEach((m) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = `${accent}66`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mx, my, 276, 80, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.font = '500 16px "Fira Code", monospace';
      ctx.fillText(m.label.toUpperCase(), mx + 18, my + 14);

      ctx.fillStyle = accent;
      ctx.font = '700 28px "Fira Code", monospace';
      ctx.fillText(m.value, mx + 18, my + 40);
      mx += 296;
    });
  }

  // Bottom tech pills
  let tx = 52;
  const ty = 598;
  ctx.font = '500 18px "Fira Code", monospace';
  for (const tag of project.tags.slice(0, 5)) {
    const tw = ctx.measureText(tag).width + 32;
    if (tx + tw > 970) break;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = `${accent}77`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, 40, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(tag, tx + 16, ty + 10);
    tx += tw + 12;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createNodeLabelTexture(text: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = accent;
  ctx.font = '600 28px "Fira Code", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 26), canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
