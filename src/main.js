/**
 * main.js
 * Bootstraps the Three.js scene, camera, renderer, and animation loop.
 * Wires together ParticleSystem, GestureController, and user input.
 */

// ─────────────────────────────────────────────
// Scene Setup
// ─────────────────────────────────────────────
const canvas   = document.getElementById('threeCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x050508, 1);

const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 0, 14);

// Ambient glow (subtle fog)
scene.fog = new THREE.FogExp2(0x050508, 0.018);

// ─────────────────────────────────────────────
// Background Stars (static, separate layer)
// ─────────────────────────────────────────────
function createBackgroundStars() {
  const geo = new THREE.BufferGeometry();
  const count = 1500;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3]     = (Math.random() - 0.5) * 200;
    positions[i3 + 1] = (Math.random() - 0.5) * 200;
    positions[i3 + 2] = (Math.random() - 0.5) * 200;
    const c = 0.6 + Math.random() * 0.4;
    colors[i3] = c; colors[i3+1] = c; colors[i3+2] = c + (Math.random() - 0.5) * 0.2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}
const bgStars = createBackgroundStars();
scene.add(bgStars);

// ─────────────────────────────────────────────
// Particle System
// ─────────────────────────────────────────────
const ps = new window.ParticleSystem(scene, 6000);

// ─────────────────────────────────────────────
// Gesture Controller
// ─────────────────────────────────────────────
const gc = new window.GestureController(ps, camera);

// ─────────────────────────────────────────────
// Mouse Orbit
// ─────────────────────────────────────────────
let mouseX = 0, mouseY = 0;
let targetRotX = 0, targetRotY = 0;
let currentRotX = 0, currentRotY = 0;
let isMouseDown = false;
let lastMouseX = 0, lastMouseY = 0;
let zoom = 14;

canvas.addEventListener('mousemove', (e) => {
  const nx = (e.clientX / window.innerWidth  - 0.5) * 2;
  const ny = (e.clientY / window.innerHeight - 0.5) * 2;
  mouseX = nx; mouseY = ny;

  if (isMouseDown) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    targetRotY += dx * 0.005;
    targetRotX += dy * 0.005;
  }
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

canvas.addEventListener('mousedown', (e) => {
  isMouseDown = true;
  // Click-attract
  const x = (e.clientX / window.innerWidth  - 0.5) * 14;
  const y = -(e.clientY / window.innerHeight - 0.5) * 10;
  ps.setAttraction(new THREE.Vector3(x, y, 0), 1.5);
  setTimeout(() => ps.setAttraction(new THREE.Vector3(0,0,0), 0), 600);
});

canvas.addEventListener('mouseup',  () => isMouseDown = false);
canvas.addEventListener('mouseleave', () => isMouseDown = false);

canvas.addEventListener('wheel', (e) => {
  zoom = Math.max(5, Math.min(30, zoom + e.deltaY * 0.02));
}, { passive: true });

// Touch support
canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  const x = (t.clientX / window.innerWidth  - 0.5) * 14;
  const y = -(t.clientY / window.innerHeight - 0.5) * 10;
  ps.setAttraction(new THREE.Vector3(x, y, 0), 1.5);
  setTimeout(() => ps.setAttraction(new THREE.Vector3(0,0,0), 0), 800);
}, { passive: true });

// ─────────────────────────────────────────────
// Keyboard Controls
// ─────────────────────────────────────────────
const shapeKeys = ['1','2','3','4','5','6','7'];
const shapeNames = ['sphere','heart','flower','saturn','fireworks','dna','galaxy'];

document.addEventListener('keydown', (e) => {
  if (shapeKeys.includes(e.key)) {
    const idx = parseInt(e.key) - 1;
    if (shapeNames[idx]) window.setShape(shapeNames[idx]);
  }
  if (e.code === 'Space') {
    e.preventDefault();
    window.explodeParticles();
  }
  if (e.key.toLowerCase() === 'c') window.cycleColors();
  if (e.key.toLowerCase() === 'r') window.resetParticles();
  if (e.key.toLowerCase() === 'i') window.implodeParticles();
});

// ─────────────────────────────────────────────
// Global UI Actions
// ─────────────────────────────────────────────
window.setShape = (name) => ps.morphTo(name);
window.explodeParticles  = () => ps.explode(1.2);
window.implodeParticles  = () => ps.implode(1.0);
window.cycleColors       = () => ps.cycleColorPalette();
window.resetParticles    = () => { ps.morphTo(ps.currentShape); ps.resetScale(); };
window.toggleCamera      = () => gc.toggle();

window.initCamera = async () => {
  document.getElementById('cam-overlay').style.display = 'none';
  const video = document.getElementById('webcamVideo');
  await gc.init(video);
};

window.skipCamera = () => {
  document.getElementById('cam-overlay').style.display = 'none';
  document.getElementById('statusText').textContent = 'MOUSE / KEYBOARD MODE';
};

// ─────────────────────────────────────────────
// Resize
// ─────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ─────────────────────────────────────────────
// Animation Loop
// ─────────────────────────────────────────────
let prevTime = performance.now();
let frameCount = 0;
let fpsAccum = 0;
let lastFpsUpdate = 0;

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now();
  const delta = (now - prevTime) / 1000;
  prevTime = now;
  const time = now * 0.001;

  // FPS counter
  fpsAccum += 1 / delta;
  frameCount++;
  if (now - lastFpsUpdate > 500) {
    document.getElementById('fpsCount').textContent = Math.round(fpsAccum / frameCount);
    fpsAccum = 0; frameCount = 0; lastFpsUpdate = now;
  }

  // Camera orbit (smooth follow mouse)
  if (!isMouseDown) {
    targetRotY = mouseX * 0.5;
    targetRotX = mouseY * 0.3;
  }
  currentRotX += (targetRotX - currentRotX) * 0.04;
  currentRotY += (targetRotY - currentRotY) * 0.04;

  camera.position.x = Math.sin(currentRotY) * zoom * Math.cos(currentRotX);
  camera.position.y = Math.sin(currentRotX) * zoom;
  camera.position.z = Math.cos(currentRotY) * zoom * Math.cos(currentRotX);
  camera.lookAt(0, 0, 0);

  // Slowly rotate background stars
  bgStars.rotation.y += 0.0001;
  bgStars.rotation.x += 0.00005;

  // Update particles
  ps.update(time, delta);

  renderer.render(scene, camera);
}

animate();
