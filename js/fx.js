// ============================================================
// CAT WORLD · fx.js
// Lightweight particle, bubble, toast and sound helpers.
// ============================================================
import { rnd } from './config.js';

export function note(fx, text, tone = '') { if (fx?.notify) fx.notify(text, tone); }
export function sound(fx, name) { if (fx?.sound) fx.sound(name); }
export function bubble(c, text, dur = 1.8) { c.bubble = text; c.bubbleTimer = dur; }

export function addParticle(fx, type, x, y, opts = {}) {
  if (!fx?.particles) return;
  const life = opts.life ?? 1;
  fx.particles.push({
    type, x, y, life, maxLife: life,
    vx: opts.vx ?? 0, vy: opts.vy ?? -14, gravity: opts.gravity ?? 0,
    size: opts.size ?? 1, color: opts.color || '#f3a2a5',
    text: opts.text || '', seed: Math.random() * 100,
  });
  if (fx.particles.length > 240) fx.particles.splice(0, fx.particles.length - 240);
}

export function hearts(fx, x, y, n = 4, spread = 14) {
  for (let i = 0; i < n; i++) {
    addParticle(fx, 'heart', x + rnd(-spread, spread), y + rnd(-8, 4), {
      life: rnd(0.8, 1.5), vx: rnd(-10, 10), vy: rnd(-28, -14), gravity: 9,
      size: rnd(0.8, 1.5), color: i % 4 === 0 ? '#f7c7cf' : '#f3a2a5',
    });
  }
}

export function sparkles(fx, x, y, n = 3, color = '#f3d18d') {
  for (let i = 0; i < n; i++) {
    addParticle(fx, 'sparkle', x + rnd(-10, 10), y + rnd(-8, 6), {
      life: rnd(0.45, 0.9), vx: rnd(-8, 8), vy: rnd(-18, -6),
      size: rnd(0.7, 1.3), color,
    });
  }
}

export function floatText(fx, x, y, text, color = '#f3e6a7') {
  addParticle(fx, 'float', x, y, { life: 1.35, vx: 0, vy: -18, text, color, size: 1 });
}

export function crumbs(fx, x, y, color = '#d9a86e') {
  addParticle(fx, 'dot', x + rnd(-4, 4), y + rnd(-2, 2), {
    life: rnd(0.35, 0.65), vx: rnd(-14, 14), vy: rnd(-20, -6), gravity: 46,
    size: rnd(1.5, 2.6), color,
  });
}

export function droplets(fx, x, y, color = '#8ccbd8') {
  addParticle(fx, 'dot', x + rnd(-6, 6), y + rnd(-3, 3), {
    life: rnd(0.4, 0.8), vx: rnd(-10, 10), vy: rnd(-18, -5), gravity: 30,
    size: rnd(1.2, 2.2), color,
  });
}

export function zzz(fx, x, y) {
  addParticle(fx, 'zzz', x + rnd(-5, 5), y - rnd(8, 16), {
    life: rnd(1.2, 2), vx: rnd(-4, 4), vy: rnd(-12, -7), text: 'z',
    size: rnd(0.8, 1.25), color: '#e7edcf',
  });
}

export function heartsBig(fx, x, y) {
  hearts(fx, x, y, 2, 10);
  addParticle(fx, 'heart', x + rnd(-8, 8), y - 6, {
    life: 1.5, vx: rnd(-5, 5), vy: -16, gravity: 5, size: 2.1, color: '#f6b3bb',
  });
}

export function updateFx(fx, dt) {
  if (!fx?.particles) return;
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gravity || 0) * dt;
  }
  fx.particles = fx.particles.filter(p => p.life > 0 && p.y > -40 && p.y < 450);
}
