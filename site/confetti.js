// Confetti voor op de dag zelf, naar https://codepen.io/mieras/pen/dPGqQGz
// Getekend op een eigen, laag canvas. De shader leest dat als texture, dus storing,
// korrel, kleurbloeding en kromming komen er vanzelf overheen.

// [voorkant, achterkant]: geen groen, dat valt weg tegen de achtergrond
const COLORS = [
  ['#ff2a4d', '#bb0020'], ['#2f7dff', '#004577'], ['#ff780a', '#cf5d01'],
  ['#ffe14a', '#ddb009'], ['#ff61eb', '#a3249a'], ['#ffffff', '#b9b9d6'],
];
const SCALE = .5; // halve resolutie: grove pixels en weinig werk
const rand = (min, max) => min + Math.random() * (max - min);

export function createConfetti() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let ribbons = [], burst = [];

  const ribbon = (x, y, extra) => ({
    x, y,
    size: rand(2.5, 7), length: rand(2, 5),
    vx: rand(-.25, .25), vy: rand(.6, 1.8),
    rotation: rand(0, 2 * Math.PI), spin: rand(.03, .08),
    flip: rand(0, 2 * Math.PI), flipSpeed: rand(.08, .16),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    ...extra,
  });

  function draw(r) {
    const flip = Math.sin(r.flip); // smaller en breder: het lint draait om zijn as
    ctx.save();
    ctx.globalAlpha = Math.min(1, r.life ?? 1);
    ctx.translate(r.x, r.y);
    ctx.rotate(r.rotation);
    ctx.fillStyle = r.color[flip > 0 ? 0 : 1];
    ctx.fillRect(-r.size * Math.abs(flip), -r.length / 2, 2 * r.size * Math.abs(flip), r.length);
    ctx.restore();
  }

  return {
    canvas,
    resize(w, h) {
      canvas.width = Math.round(w * SCALE);
      canvas.height = Math.round(h * SCALE);
      const amount = Math.min(140, Math.max(45, Math.round(w * h / 8000)));
      ribbons = Array.from({ length: amount }, () => ribbon(rand(0, canvas.width), rand(0, canvas.height)));
      burst = [];
    },
    /** Explosie; x en y als fractie van het beeld. */
    burst(x, y) {
      for (let i = 0; i < 60; i++) {
        const angle = rand(0, 2 * Math.PI), speed = rand(1, 5);
        burst.push(ribbon(x * canvas.width, y * canvas.height, {
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          drag: rand(.96, .99), gravity: rand(.03, .05), life: rand(2, 4), // life: vervaagt onder 1
        }));
      }
      burst = burst.slice(-360);
    },
    /** @param {number} k  Verstreken tijd in frames van 1/60 seconde. */
    step(k) {
      const { width: w, height: h } = canvas;
      for (const r of [...ribbons, ...burst]) {
        r.x += r.vx * k; r.y += r.vy * k;
        r.rotation += r.spin * k; r.flip += r.flipSpeed * k;
      }
      for (const r of ribbons) if (r.y > h + 10) { r.y = -10; r.x = rand(0, w); }
      for (const r of burst) {
        const drag = r.drag ** k;
        r.vx *= drag; r.vy = r.vy * drag + r.gravity * k;
        r.life -= .02 * k;
      }
      burst = burst.filter(r => r.life > 0 && r.y < h + 10);
      ctx.clearRect(0, 0, w, h);
      ribbons.forEach(draw);
      burst.forEach(draw);
    },
  };
}
