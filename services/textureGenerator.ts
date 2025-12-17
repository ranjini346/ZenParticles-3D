import * as THREE from 'three';
import { ParticleTemplate } from '../types';

export const createParticleTexture = (template: ParticleTemplate, colorHex: string): THREE.Texture => {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) return new THREE.Texture();

  const center = 32;
  const color = colorHex;

  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = color;

  switch (template) {
    case ParticleTemplate.HEARTS:
      ctx.beginPath();
      ctx.moveTo(center, center + 15);
      ctx.bezierCurveTo(center + 15, center + 5, center + 30, center - 10, center, center - 20);
      ctx.bezierCurveTo(center - 30, center - 10, center - 15, center + 5, center, center + 15);
      ctx.fill();
      break;

    case ParticleTemplate.FLOWERS:
      ctx.translate(center, center);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 12, 6, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate((Math.PI * 2) / 5);
      }
      ctx.translate(-center, -center);
      // Center dot
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(center, center, 4, 0, Math.PI * 2);
      ctx.fill();
      break;

    case ParticleTemplate.SATURN:
    case ParticleTemplate.FIREWORKS:
    case ParticleTemplate.BUDDHA:
    default:
      // Soft glow dot
      const gradient = ctx.createRadialGradient(center, center, 2, center, center, 30);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.4, color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(center, center, 30, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.premultipliedAlpha = true;
  return texture;
};