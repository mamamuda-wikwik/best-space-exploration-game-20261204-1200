// STARLIGHT SALVAGE — rendering.
// Everything the player sees is drawn here on one canvas: the
// parallax starfield, the planets and stations, the ship and its
// particles, and the whole HUD (bars, cargo, minimap, log, prompts).
// No images are loaded; every visual is drawn from code.

import { RESOURCES, SHIP, WIN } from './config.js';

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// '#rrggbb' with an alpha, as an rgba() string.
function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// A soft radial glow circle.
function glow(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx, world, cam, w, h, time) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, w, h);
  for (const n of world.nebulae) {
    const sx = n.x - cam.x * 0.15;
    const sy = n.y - cam.y * 0.15;
    glow(ctx, sx, sy, n.r, n.colour);
  }
  for (const s of world.stars) {
    const sx = ((s.x - cam.x * s.depth) % 4400 + 4400) % 4400 - 100;
    const sy = ((s.y - cam.y * s.depth) % 4400 + 4400) % 4400 - 100;
    if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) continue;
    const tw = 0.6 + 0.4 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw * (0.5 + s.depth * 0.5);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, t, cam, time, hideLabel) {
  const sx = t.x - cam.x;
  const sy = t.y - cam.y;
  // Atmosphere glow.
  glow(ctx, sx, sy, t.radius * 1.9, hexA(t.glow, 0.16));
  const g = ctx.createRadialGradient(
    sx - t.radius * 0.35, sy - t.radius * 0.4, t.radius * 0.1,
    sx, sy, t.radius,
  );
  g.addColorStop(0, t.colour);
  g.addColorStop(1, t.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface markings: a few darker patches and a light cap.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 5; i++) {
    const a = (i * 2.4 + t.radius) % (Math.PI * 2);
    const d = t.radius * (0.3 + (i % 3) * 0.2);
    ctx.beginPath();
    ctx.ellipse(
      sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.7,
      t.radius * 0.28, t.radius * 0.16, a, 0, Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.ellipse(sx - t.radius * 0.3, sy - t.radius * 0.45, t.radius * 0.5, t.radius * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // A slow ring for the gas giant and the reef.
  if (t.id === 'zephyr' || t.id === 'cinder') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, t.radius * 1.45, t.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Surveyed mark: a small check ring.
  if (t.surveyed) {
    ctx.strokeStyle = '#7dff9e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, t.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name label (hidden while this world is the survey target: the
  // prompt above already names it, and the two would collide).
  if (!hideLabel) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(t.name, sx, sy + t.radius + 26);
    if (t.surveyed) {
      ctx.fillStyle = '#7dff9e';
      ctx.fillText('SURVEYED', sx, sy + t.radius + 42);
    }
  }
}

function drawDerelict(ctx, t, cam, time, hideLabel) {
  const sx = t.x - cam.x;
  const sy = t.y - cam.y;
  glow(ctx, sx, sy, t.radius * 1.8, 'rgba(255, 225, 161, 0.12)');
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.2) * 0.08);
  // A broken freighter: a long hull, a bent spar, blinking lights.
  ctx.fillStyle = '#8a7a5c';
  ctx.strokeStyle = '#3d3423';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-52, -12, 104, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6e6046';
  ctx.beginPath();
  ctx.roundRect(18, -34, 10, 68, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a3f2c';
  ctx.beginPath();
  ctx.moveTo(-52, -12);
  ctx.lineTo(-72, -26);
  ctx.lineTo(-72, 4);
  ctx.closePath();
  ctx.fill();
  // Blinking beacon.
  const blink = Math.sin(time * 3) > 0;
  ctx.fillStyle = blink ? '#ff5a4d' : '#5a1f1a';
  ctx.beginPath();
  ctx.arc(0, -20, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!hideLabel) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(t.name, sx, sy + t.radius + 26);
    if (t.surveyed) {
      ctx.fillStyle = '#7dff9e';
      ctx.fillText('SURVEYED', sx, sy + t.radius + 42);
    }
  }
}

function drawStation(ctx, s, cam, time) {
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  glow(ctx, sx, sy, s.radius * 1.7, hexA(s.glow, 0.14));
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = s.colour;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes and hub.
  ctx.strokeStyle = s.colour;
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * s.radius * 0.62, Math.sin(a) * s.radius * 0.62);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(s.name, sx, sy + s.radius + 26);
  ctx.fillStyle = s.role === 'home' ? '#8feefb' : '#ffd94d';
  ctx.fillText(s.role === 'home' ? 'HOME — dock to repair' : 'FUEL — dock to refuel', sx, sy + s.radius + 42);
}

function drawAsteroid(ctx, a, cam) {
  const sx = a.x - cam.x;
  const sy = a.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#6b5f52';
  ctx.strokeStyle = '#3a332b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < a.points.length; i++) {
    const ang = (i / a.points.length) * Math.PI * 2;
    const r = a.radius * a.points[i];
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Craters.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(a.radius * 0.2, -a.radius * 0.15, a.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(-a.radius * 0.3, a.radius * 0.25, a.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 0.7 + Math.random() * 0.6;
    const grad = ctx.createLinearGradient(-14, 0, -14 - 30 * flick, 0);
    grad.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    grad.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - 30 * flick, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek dart.
  const hull = ctx.createLinearGradient(0, -10, 0, 10);
  hull.addColorStop(0, '#e8f2ff');
  hull.addColorStop(0.5, '#9db8d6');
  hull.addColorStop(1, '#5a7390');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#22303f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#7fe3ff';
  ctx.beginPath();
  ctx.ellipse(6, 0, 6, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing lights.
  ctx.fillStyle = '#ff5a4d';
  ctx.beginPath();
  ctx.arc(-10, -9, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7dff9e';
  ctx.beginPath();
  ctx.arc(-10, 9, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Survey progress ring around the ship.
  if (ship.surveying) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7dff9e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + ship.surveying * Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4, 4);
  ctx.fill();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 4);
  }
}

function drawHUD(ctx, S, w, h) {
  const { world, ship } = S;
  const pad = 16;
  // Top-left: ship status.
  ctx.textAlign = 'left';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('SS KESTREL', pad, pad + 12);
  bar(ctx, pad, pad + 20, 210, 18, ship.hull / SHIP.maxHull, ship.hull > 30 ? '#4dd0e1' : '#ff5a4d', 'HULL', `${Math.ceil(ship.hull)}`);
  bar(ctx, pad, pad + 44, 210, 18, ship.fuel / SHIP.maxFuel, ship.fuel > 25 ? '#f2b705' : '#ff5a4d', 'FUEL', `${Math.ceil(ship.fuel)}`);
  // Cargo line.
  const c = world.cargo;
  const value = c.ore * 1 + c.crystal * 3 + c.relic * 25;
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `CARGO  ◆ Ore ${c.ore}   ◆ Crystal ${c.crystal}   ◆ Relic ${c.relic}   —  value ${value}`,
    pad, pad + 84,
  );
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`SCORE ${S.score}`, pad, pad + 104);

  // Top-centre: the objective.
  ctx.textAlign = 'center';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const found = world.surveyedCount;
  const goal = found >= WIN.targets
    ? 'All worlds surveyed — return to Haven Ring!'
    : `Survey the sector: ${found}/${WIN.targets} worlds found`;
  ctx.fillText(goal, w / 2, pad + 14);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('W thrust · A/D steer · S brake · E survey · Space pulse · P pause · M mute', w / 2, pad + 32);

  // Top-right: minimap.
  const mmSize = 148;
  const mmX = w - mmSize - pad;
  const mmY = pad;
  const scale = mmSize / 4200;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(mmX, mmY, mmSize, mmSize, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const t of world.targets) {
    ctx.fillStyle = t.surveyed ? '#7dff9e' : t.colour;
    ctx.beginPath();
    ctx.arc(mmX + t.x * scale, mmY + t.y * scale, t.surveyed ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stations) {
    ctx.fillStyle = s.colour;
    ctx.fillRect(mmX + s.x * scale - 3, mmY + s.y * scale - 3, 6, 6);
  }
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(mmX + S.cam.x * scale, mmY + S.cam.y * scale, w * scale, h * scale);
  // The ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mmX + ship.x * scale, mmY + ship.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('SECTOR MAP', mmX, mmY + mmSize + 14);

  // Bottom-left: the discovery log.
  const logX = pad;
  const logW = 380;
  const lines = world.log.slice(-6);
  const logH = 18 + lines.length * 18 + 10;
  const logY = h - logH - pad;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(logX, logY, logW, logH, 8);
  ctx.fill();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8feefb';
  ctx.fillText('SHIP LOG', logX + 12, logY + 18);
  ctx.font = '12px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = line.kind === 'good' ? '#7dff9e' : line.kind === 'bad' ? '#ff8a7a' : 'rgba(255,255,255,0.85)';
    ctx.fillText(line.text, logX + 12, logY + 38 + i * 18);
  });

  // Bottom-right: nav target readout.
  if (S.navTarget) {
    const d = Math.hypot(S.navTarget.x - ship.x, S.navTarget.y - ship.y);
    ctx.textAlign = 'right';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`▸ ${S.navTarget.label} — ${Math.round(d)} units`, w - pad, h - pad - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('click a world to set it as your target', w - pad, h - pad + 14);
  } else {
    ctx.textAlign = 'right';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('click a world to set it as your target', w - pad, h - pad - 4);
  }

  // Centre prompt: survey / dock / pulse hints.
  if (S.prompt) {
    ctx.textAlign = 'center';
    ctx.font = '700 15px system-ui, sans-serif';
    const tw = ctx.measureText(S.prompt).width;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - tw / 2 - 14, h - 128, tw + 28, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(S.prompt, w / 2, h - 106);
  }

  // Survey progress bar under the prompt.
  if (S.surveyProgress > 0) {
    const bw = 220;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - bw / 2, h - 88, bw, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7dff9e';
    ctx.beginPath();
    ctx.roundRect(w / 2 - bw / 2 + 2, h - 86, (bw - 4) * clamp(S.surveyProgress, 0, 1), 8, 4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SURVEYING…', w / 2, h - 68);
  }

  // A toast message in the middle of the screen.
  if (S.toast) {
    ctx.textAlign = 'center';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.globalAlpha = clamp(S.toastAlpha, 0, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(S.toast, w / 2, h * 0.3);
    ctx.globalAlpha = 1;
  }

  // Mute indicator.
  if (S.muted) {
    ctx.textAlign = 'right';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('MUTED (M)', w - pad, pad + 168);
  }
}

// An arrow at the screen edge pointing at an off-screen nav target.
function drawNavArrow(ctx, S, w, h) {
  if (!S.navTarget) return;
  const { ship } = S;
  const tx = S.navTarget.x - S.cam.x;
  const ty = S.navTarget.y - S.cam.y;
  if (tx > 40 && tx < w - 40 && ty > 40 && ty < h - 40) return;
  const cx = w / 2;
  const cy = h / 2;
  const ang = Math.atan2(ty - cy, tx - cx);
  const ex = clamp(tx, 46, w - 46);
  const ey = clamp(ty, 46, h - 46);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(S.navTarget.label, ex, ey - 16);
}

// ---- Screens ----

function drawTitle(ctx, S, w, h, time) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  const cx = w / 2;
  // Title with a slow glow pulse.
  const pulse = 0.75 + 0.25 * Math.sin(time * 1.2);
  ctx.globalAlpha = pulse;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillStyle = '#8feefb';
  ctx.fillText('STARLIGHT', cx, h * 0.3);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('SALVAGE', cx, h * 0.3 + 68);
  ctx.globalAlpha = 1;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Chart six worlds. Fill the hold. Bring her home.', cx, h * 0.3 + 112);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('W thrust · A / D steer · S brake · E survey · Space pulse · P pause · M mute', cx, h * 0.3 + 148);
  ctx.fillText('Click a world on the map to set it as your target. Dock at Haven Ring to repair.', cx, h * 0.3 + 172);
  // Start button.
  const bw = 300;
  const bh = 52;
  const bx = cx - bw / 2;
  const by = h * 0.3 + 205;
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1200';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('▶  LAUNCH  (Enter)', cx, by + 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('a salvage run in the Shattered Belt · 6 worlds · 1 derelict · watch your fuel', cx, by + 84);
}

function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.6)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', w / 2, h / 2 - 10);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Press P to resume · R to restart the run', w / 2, h / 2 + 26);
}

function drawEnd(ctx, S, w, h, won) {
  ctx.fillStyle = won ? 'rgba(4, 18, 10, 0.88)' : 'rgba(20, 4, 6, 0.88)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillStyle = won ? '#7dff9e' : '#ff8a7a';
  ctx.fillText(won ? 'SECTOR MAPPED!' : 'SHIP LOST', w / 2, h * 0.32);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(
    won
      ? 'Every world surveyed, the hold full, and the Kestrel home safe.'
      : 'The Kestrel broke apart among the rocks. The Belt keeps its secrets.',
    w / 2, h * 0.32 + 38,
  );
  const lines = [
    `Score  ${S.score}`,
    `Worlds surveyed  ${S.world.surveyedCount} / ${WIN.targets}`,
    `Cargo value  ${S.world.cargo.ore * 1 + S.world.cargo.crystal * 3 + S.world.cargo.relic * 25}`,
    `Time  ${formatTime(S.elapsed)}`,
  ];
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(line, w / 2, h * 0.32 + 84 + i * 28);
  });
  const bw = 300;
  const bh = 52;
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.roundRect(w / 2 - bw / 2, h * 0.32 + 220, bw, bh, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1200';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('↻  FLY AGAIN  (R)', w / 2, h * 0.32 + 254);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- Main draw ----

export function drawGame(ctx, S) {
  const w = S.w;
  const h = S.h;
  const cam = S.cam;
  const world = S.world;
  const time = S.time;

  // Camera shake decays each frame (main.js owns the value).
  const shx = (Math.random() - 0.5) * cam.shake;
  const shy = (Math.random() - 0.5) * cam.shake;
  const view = { x: cam.x + shx, y: cam.y + shy };

  drawStars(ctx, world, view, w, h, time);

  // The world, in view space.
  const inView = (x, y, r) => x - view.x > -r - 80 && x - view.x < w + r + 80 && y - view.y > -r - 80 && y - view.y < h + r + 80;
  for (const t of world.targets) {
    if (!inView(t.x, t.y, t.radius + 60)) continue;
    const hideLabel = S.surveyTarget === t;
    if (t.kind === 'derelict') drawDerelict(ctx, t, view, time, hideLabel);
    else drawPlanet(ctx, t, view, time, hideLabel);
  }
  for (const s of world.stations) {
    if (!inView(s.x, s.y, s.radius + 60)) continue;
    drawStation(ctx, s, view, time);
  }
  for (const a of world.asteroids) {
    if (!inView(a.x, a.y, a.radius + 20)) continue;
    drawAsteroid(ctx, a, view);
  }

  // Repulsor pulse ring.
  if (S.pulse) {
    ctx.strokeStyle = `rgba(143, 238, 251, ${clamp(1 - S.pulse.t, 0, 1)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(S.pulse.x - view.x, S.pulse.y - view.y, S.pulse.r * S.pulse.t, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawParticles(ctx, S.particles, view);

  if (S.mode !== 'title') {
    drawShip(ctx, S.ship, view, time);
  }

  // Nav marker + arrow.
  if (S.navTarget && S.mode === 'playing') {
    const nx = S.navTarget.x - view.x;
    const ny = S.navTarget.y - view.y;
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(nx, ny, 22 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawNavArrow(ctx, S, w, h);
  }

  if (S.mode === 'title') {
    drawTitle(ctx, S, w, h, time);
  } else if (S.mode === 'paused') {
    drawHUD(ctx, S, w, h);
    drawPause(ctx, w, h);
  } else if (S.mode === 'over' || S.mode === 'victory') {
    drawHUD(ctx, S, w, h);
    drawEnd(ctx, S, w, h, S.mode === 'victory');
  } else {
    drawHUD(ctx, S, w, h);
  }
}
