const BACKGROUND = "#080c18";
const ACCENT = { r: 176, g: 168, b: 224 };

const canvas = document.querySelector("canvas");
const context = canvas.getContext("2d");
const pointer = { x: -9999, y: -9999, down: false };

let frameId = 0;
let disposed = false;
let particles = [];
let pointerMotes = [];
let ripples = [];
let ambientMotes = [];
let edgeParticleIndices = [];
let width = 0;
let height = 0;
let startTime = 0;
let resumeTime = 0;
let imageAspect = 1;
let imageLoaded = false;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const bounds = canvas.parentElement?.getBoundingClientRect();
  width = bounds?.width || window.innerWidth;
  height = bounds?.height || window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function render(timestamp) {
  if (disposed || !canvas || !context) return;
  if (!imageLoaded) {
    frameId = requestAnimationFrame(render);
    return;
  }

  const elapsed = (timestamp - startTime) * 0.001;
  const dpr = window.devicePixelRatio || 1;
  width = canvas.width / dpr;
  height = canvas.height / dpr;

  const imageHeight = Math.min(0.48 * height, 0.7 * width);
  const imageWidth = imageHeight * imageAspect;
  const imageLeft = (width - imageWidth) / 2;
  const imageTop = 0.12 * height;
  const imageCenterX = imageLeft + imageWidth / 2;
  const imageCenterY = imageTop + imageHeight / 2;
  const introForce = 2 * Math.max(0, 1 - elapsed / 2.5);

  context.fillStyle = BACKGROUND;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, 0.015)`;
  context.lineWidth = 1;
  for (let x = 0; x < width; x += 50) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 0; y < height; y += 50) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  const glowProgress = Math.min(elapsed / 2, 1);
  const glow = context.createRadialGradient(
    imageCenterX,
    imageCenterY + 20,
    0,
    imageCenterX,
    imageCenterY + 20,
    0.85 * imageHeight,
  );
  glow.addColorStop(0, `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, ${0.08 * glowProgress})`);
  glow.addColorStop(0.5, `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, ${0.025 * glowProgress})`);
  glow.addColorStop(1, `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, 0)`);
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  ripples = ripples.filter((ripple) => {
    ripple.radius += 14;
    ripple.force *= 0.96;
    return ripple.radius < 700 && ripple.force > 0.1;
  });

  const activeTime = (timestamp - resumeTime) * 0.001;
  const verticalBob = 3 * Math.sin(0.12 * activeTime);
  const breathing = 1 + 0.012 * Math.sin(0.35 * activeTime);

  for (const particle of particles) {
    const sourceX = imageLeft + particle.normX * imageWidth;
    const sourceY = imageTop + particle.normY * imageHeight;
    const offsetX = sourceX - imageCenterX;
    const offsetY = sourceY - imageCenterY;
    const waveX = 0.9 * Math.sin(1.8 * elapsed + 25 * particle.normX + 18 * particle.normY);
    const waveY = 0.7 * Math.cos(1.5 * elapsed + 22 * particle.normY + 15 * particle.normX);
    const targetX = imageCenterX + offsetX * breathing + waveX;
    const targetY = imageCenterY + offsetY * breathing + verticalBob + waveY;
    const spring = 0.028 * (1 + introForce);

    particle.vx += (targetX - particle.x) * spring;
    particle.vy += (targetY - particle.y) * spring;

    const pointerDX = particle.x - pointer.x;
    const pointerDY = particle.y - pointer.y;
    const pointerDistance = Math.sqrt(pointerDX * pointerDX + pointerDY * pointerDY);

    if (pointer.down && pointerDistance < 240) {
      particle.vx += (pointer.x - particle.x) * 0.004;
      particle.vy += (pointer.y - particle.y) * 0.004;
    } else if (pointerDistance < 120 && pointerDistance > 0.1) {
      const force = ((120 - pointerDistance) / 120) * 5;
      particle.vx += (pointerDX / pointerDistance) * force * 0.25;
      particle.vy += (pointerDY / pointerDistance) * force * 0.25;
    }

    for (const ripple of ripples) {
      const dx = particle.x - ripple.x;
      const dy = particle.y - ripple.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const edgeDistance = Math.abs(distance - ripple.radius);
      if (edgeDistance < 40 && distance > 0.1) {
        const force = ((40 - edgeDistance) / 40) * ripple.force;
        particle.vx += (dx / distance) * force;
        particle.vy += (dy / distance) * force;
      }
    }

    particle.vx *= 0.9;
    particle.vy *= 0.9;
    particle.x += particle.vx;
    particle.y += particle.vy;
  }

  if (elapsed > 3 && Math.random() < 0.08 && edgeParticleIndices.length > 0) {
    const particle = particles[edgeParticleIndices[Math.floor(Math.random() * edgeParticleIndices.length)]];
    ambientMotes.push({
      x: particle.x,
      y: particle.y,
      vx: (particle.x - imageCenterX) * 0.006 + (Math.random() - 0.5) * 0.4,
      vy: -(Math.random() * 0.5) - 0.15,
      life: 1,
      r: particle.r,
      g: particle.g,
      b: particle.b,
    });
  }

  if (ambientMotes.length > 25) ambientMotes.splice(0, ambientMotes.length - 25);
  ambientMotes = ambientMotes.filter((mote) => {
    mote.x += mote.vx;
    mote.y += mote.vy;
    mote.vy -= 0.002;
    mote.life -= 0.008;
    if (mote.life <= 0) return false;
    context.beginPath();
    context.arc(mote.x, mote.y, 1.5 * mote.life, 0, Math.PI * 2);
    context.fillStyle = `rgba(${mote.r},${mote.g},${mote.b},${0.35 * mote.life})`;
    context.fill();
    return true;
  });

  context.globalCompositeOperation = "lighter";
  let lastColor = "";
  for (const particle of particles) {
    const color = `rgb(${particle.r},${particle.g},${particle.b})`;
    if (color !== lastColor) {
      context.fillStyle = color;
      lastColor = color;
    }
    if (particle.tier === 2) {
      context.globalAlpha = 0.1;
      context.fillRect(particle.x - 4, particle.y - 4, 8, 8);
    } else {
      context.globalAlpha = particle.tier === 1 ? 0.05 : 0.03;
      context.fillRect(particle.x - 2.5, particle.y - 2.5, 5, 5);
    }
  }

  context.globalCompositeOperation = "source-over";
  lastColor = "";
  for (const particle of particles) {
    const color = `rgb(${particle.r},${particle.g},${particle.b})`;
    if (color !== lastColor) {
      context.fillStyle = color;
      lastColor = color;
    }
    if (particle.tier === 2) {
      context.globalAlpha = 0.92;
      context.fillRect(particle.x - 1.5, particle.y - 1.5, 3, 3);
    } else {
      context.globalAlpha = particle.tier === 1 ? 0.7 : particle.tier === 0 ? 0.6 : 0.45;
      context.fillRect(particle.x - 1, particle.y - 1, 2, 2);
    }
  }

  context.globalAlpha = 1;
  if (pointer.x > 0 && pointer.y > 0 && Math.random() < 0.4) {
    pointerMotes.push({
      x: pointer.x + (Math.random() - 0.5) * 10,
      y: pointer.y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      life: 1,
    });
  }
  if (pointerMotes.length > 60) pointerMotes.splice(0, pointerMotes.length - 60);
  pointerMotes = pointerMotes.filter((mote) => {
    mote.x += mote.vx;
    mote.y += mote.vy;
    mote.life -= 0.025;
    if (mote.life <= 0) return false;
    context.beginPath();
    context.arc(mote.x, mote.y, 1.5 * mote.life, 0, Math.PI * 2);
    context.fillStyle = `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, ${0.35 * mote.life})`;
    context.fill();
    return true;
  });

  for (const ripple of ripples) {
    context.beginPath();
    context.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
    context.strokeStyle = `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, ${0.08 * ripple.force})`;
    context.lineWidth = 2;
    context.stroke();
  }

  if (pointer.x > 0 && pointer.y > 0) {
    context.beginPath();
    context.arc(pointer.x, pointer.y, 3, 0, Math.PI * 2);
    context.fillStyle = `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, 0.6)`;
    context.fill();
    context.beginPath();
    context.arc(pointer.x, pointer.y, pointer.down ? 48 : 12, 0, Math.PI * 2);
    context.strokeStyle = `rgba(${ACCENT.r}, ${ACCENT.g}, ${ACCENT.b}, ${pointer.down ? 0.15 : 0.08})`;
    context.lineWidth = 1;
    context.stroke();
  }

  const vignette = context.createRadialGradient(width / 2, height / 2, 0.3 * width, width / 2, height / 2, 0.85 * width);
  vignette.addColorStop(0, "rgba(8, 12, 24, 0)");
  vignette.addColorStop(1, "rgba(8, 12, 24, 0.3)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);

  frameId = requestAnimationFrame(render);
}

const avatar = new Image();
avatar.crossOrigin = "anonymous";
avatar.src = "./public/20260225-175219.jpg";
avatar.onload = () => {
  if (disposed) return;
  const sampleCanvas = document.createElement("canvas");
  const scale = 220 / avatar.height;
  const sampleWidth = Math.round(avatar.width * scale);
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = 220;
  const sampleContext = sampleCanvas.getContext("2d");
  sampleContext.drawImage(avatar, 0, 0, sampleWidth, 220);
  const pixels = sampleContext.getImageData(0, 0, sampleWidth, 220).data;
  imageAspect = sampleWidth / 220;
  const backgroundR = pixels[0];
  const backgroundG = pixels[1];
  const backgroundB = pixels[2];
  const step = width < 768 ? 3 : 2;

  for (let y = 0; y < 220; y += step) {
    for (let x = 0; x < sampleWidth; x += step) {
      const index = (y * sampleWidth + x) * 4;
      let r = pixels[index];
      let g = pixels[index + 1];
      let b = pixels[index + 2];
      if (pixels[index + 3] < 80) continue;

      const isBackground = Math.abs(r - backgroundR) + Math.abs(g - backgroundG) + Math.abs(b - backgroundB) < 90;
      const brightness = (r + g + b) / 3;
      let tier;
      if (isBackground) {
        r = Math.min(255, Math.round(1.15 * r));
        g = Math.min(255, Math.round(1.15 * g));
        b = Math.min(255, Math.round(1.15 * b));
        tier = 3;
      } else if (brightness < 60) {
        r = Math.max(r, 78);
        g = Math.max(g, 84);
        b = Math.max(b, 108);
        tier = 0;
      } else if (brightness > 170) {
        tier = 2;
      } else {
        r = Math.min(255, Math.round(1.5 * r));
        g = Math.min(255, Math.round(1.5 * g));
        b = Math.min(255, Math.round(1.5 * b));
        tier = 1;
      }

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 12 + 4;
      particles.push({
        normX: x / sampleWidth,
        normY: y / 220,
        x: width / 2,
        y: height / 2,
        vx: reducedMotion ? 0 : Math.cos(angle) * speed,
        vy: reducedMotion ? 0 : Math.sin(angle) * speed,
        r,
        g,
        b,
        tier,
      });
    }
  }

  edgeParticleIndices = particles
    .map((particle, index) => particle.tier !== 3 && (Math.abs(particle.normX - 0.5) > 0.35 || particle.normY > 0.8) ? index : -1)
    .filter((index) => index >= 0);

  imageLoaded = true;
  resumeTime = startTime = performance.now();
  frameId = requestAnimationFrame(render);
};

function onMove(event) { pointer.x = event.clientX; pointer.y = event.clientY; }
function onLeave() { pointer.x = -9999; pointer.y = -9999; pointer.down = false; }
function onDown() { pointer.down = true; }
function onUp() { pointer.down = false; }
function onClick(event) {
  const target = event.target;
  if (target.tagName === "A" || target.closest("a") || target.closest("button") || target.closest('[role="dialog"]')) return;
  ripples.push({ x: event.clientX, y: event.clientY, radius: 0, force: 8 });
  if (!matchMedia("(hover: hover)").matches) setTimeout(() => { pointer.x = -9999; pointer.y = -9999; }, 50);
}
function onTouchMove(event) { if (event.touches.length) { pointer.x = event.touches[0].clientX; pointer.y = event.touches[0].clientY; } }
function onTouchStart(event) { if (event.touches.length) { pointer.x = event.touches[0].clientX; pointer.y = event.touches[0].clientY; pointer.down = true; } }
function onTouchEnd(event) {
  pointer.down = false;
  pointer.x = -9999;
  pointer.y = -9999;
  if (event.changedTouches.length) {
    const touch = event.changedTouches[0];
    const target = event.target;
    if (target.tagName !== "A" && !target.closest("a")) ripples.push({ x: touch.clientX, y: touch.clientY, radius: 0, force: 8 });
  }
}
function onVisibilityChange() { if (document.visibilityState === "visible") resumeTime = performance.now(); }
function onPageShow() { resumeTime = performance.now(); }

resize();
window.addEventListener("resize", resize);
window.addEventListener("mousemove", onMove);
window.addEventListener("mouseleave", onLeave);
window.addEventListener("mousedown", onDown);
window.addEventListener("mouseup", onUp);
window.addEventListener("click", onClick);
window.addEventListener("touchmove", onTouchMove, { passive: true });
window.addEventListener("touchstart", onTouchStart, { passive: true });
window.addEventListener("touchend", onTouchEnd);
document.addEventListener("visibilitychange", onVisibilityChange);
window.addEventListener("pageshow", onPageShow);
