/**
 * Lightweight canvas-based confetti and sparkle effect
 * Zero external dependencies, highly performant and non-intrusive.
 */

export function triggerSparkles(originX?: number, originY?: number) {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    document.body.removeChild(canvas);
    return;
  }
  const renderCtx: CanvasRenderingContext2D = ctx;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#eab308'];
  const particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    alpha: number;
    rotation: number;
    vRotation: number;
  }> = [];

  const startX = originX ?? window.innerWidth / 2;
  const startY = originY ?? window.innerHeight / 3;

  for (let i = 0; i < 42; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    particles.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rotation: Math.random() * 360,
      vRotation: (Math.random() - 0.5) * 10
    });
  }

  let animationFrameId: number;
  const startTime = performance.now();

  function render(time: number) {
    const elapsed = time - startTime;
    if (elapsed > 1200) {
      if (document.body.contains(canvas)) {
        document.body.removeChild(canvas);
      }
      return;
    }

    renderCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15; // gravity
      p.vx *= 0.98; // friction
      p.rotation += p.vRotation;
      p.alpha = Math.max(0, 1 - elapsed / 1200);

      renderCtx.save();
      renderCtx.globalAlpha = p.alpha;
      renderCtx.translate(p.x, p.y);
      renderCtx.rotate((p.rotation * Math.PI) / 180);
      renderCtx.fillStyle = p.color;
      renderCtx.beginPath();
      renderCtx.rect(-p.size / 2, -p.size / 2, p.size, p.size);
      renderCtx.fill();
      renderCtx.restore();
    }

    animationFrameId = requestAnimationFrame(render);
  }

  animationFrameId = requestAnimationFrame(render);
}
