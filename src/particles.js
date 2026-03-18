/**
 * particles.js
 * Core Three.js particle system engine.
 * Handles particle creation, morphing, physics, and rendering.
 */

class ParticleSystem {
  constructor(scene, count = 6000) {
    this.scene = scene;
    this.count = count;
    this.currentShape = 'sphere';
    this.colorPaletteIndex = 0;
    this.exploding = false;
    this.morphProgress = 1.0;
    this.morphSpeed = 0.018;

    // Per-particle state arrays
    this.positions  = new Float32Array(count * 3);
    this.colors     = new Float32Array(count * 3);
    this.sizes      = new Float32Array(count);
    this.velocities = [];
    this.targets    = new Float32Array(count * 3);
    this.originalTargets = new Float32Array(count * 3);

    // Attraction point (hand / mouse)
    this.attractPoint  = new THREE.Vector3(0, 0, 0);
    this.isAttracting  = false;
    this.attractStrength = 0;

    // Rotation
    this.rotationSpeed = 0.002;

    this._init();
  }

  _init() {
    // Initialize velocities
    for (let i = 0; i < this.count; i++) {
      this.velocities.push(new THREE.Vector3(
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02,
        (Math.random() - 0.5) * 0.02
      ));
    }

    // Scatter particles initially
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      this.positions[i3]     = (Math.random() - 0.5) * 20;
      this.positions[i3 + 1] = (Math.random() - 0.5) * 20;
      this.positions[i3 + 2] = (Math.random() - 0.5) * 20;
      this.sizes[i] = 0.5 + Math.random() * 1.5;
    }

    this._applyColors('sphere');
    this._computeTargets('sphere');

    // Geometry
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color',    new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('size',     new THREE.BufferAttribute(this.sizes, 1));

    // Custom shader material for round, glowing particles
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        time:       { value: 0 },
        pointTexture: { value: this._createParticleTexture() },
      },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float time;

        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = length(mvPosition.xyz);
          vAlpha = clamp(1.0 - dist / 30.0, 0.1, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D pointTexture;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float r = dot(uv, uv);
          if (r > 0.25) discard;

          // Soft glow
          float alpha = (1.0 - r * 4.0) * vAlpha;
          float glow  = exp(-r * 12.0) * 0.6;

          gl_FragColor = vec4(vColor + glow, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    document.getElementById('particleCount').textContent = this.count.toLocaleString();
  }

  _createParticleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }

  _computeTargets(shapeName) {
    const pts = window.ShapeTemplates[shapeName](this.count);
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      this.targets[i3]     = pts[i].x;
      this.targets[i3 + 1] = pts[i].y;
      this.targets[i3 + 2] = pts[i].z;
      this.originalTargets[i3]     = pts[i].x;
      this.originalTargets[i3 + 1] = pts[i].y;
      this.originalTargets[i3 + 2] = pts[i].z;
    }
    this.morphProgress = 0;
  }

  _applyColors(shapeName) {
    const palette = window.ShapeColors[shapeName];
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const col = palette[i % palette.length];
      // Add slight variation
      const jitter = 0.15;
      this.colors[i3]     = Math.min(1, col[0] + (Math.random() - 0.5) * jitter);
      this.colors[i3 + 1] = Math.min(1, col[1] + (Math.random() - 0.5) * jitter);
      this.colors[i3 + 2] = Math.min(1, col[2] + (Math.random() - 0.5) * jitter);
    }
    if (this.geometry) {
      this.geometry.attributes.color.needsUpdate = true;
    }
  }

  morphTo(shapeName) {
    if (shapeName === this.currentShape && this.morphProgress >= 1) return;
    this.currentShape = shapeName;
    this._computeTargets(shapeName);
    this._applyColors(shapeName);
    this.exploding = false;

    // Update active UI
    document.querySelectorAll('.shape-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.shape === shapeName);
    });
  }

  explode(strength = 1.0) {
    this.exploding = true;
    for (let i = 0; i < this.count; i++) {
      const vel = this.velocities[i];
      vel.x += (Math.random() - 0.5) * 0.5 * strength;
      vel.y += (Math.random() - 0.5) * 0.5 * strength;
      vel.z += (Math.random() - 0.5) * 0.5 * strength;
    }
    setTimeout(() => { this.exploding = false; }, 800);
  }

  implode(strength = 1.0) {
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const vel = this.velocities[i];
      // Attract to origin
      vel.x -= this.positions[i3]     * 0.05 * strength;
      vel.y -= this.positions[i3 + 1] * 0.05 * strength;
      vel.z -= this.positions[i3 + 2] * 0.05 * strength;
    }
    this.morphProgress = 0;
  }

  setAttraction(point3D, strength) {
    this.attractPoint.copy(point3D);
    this.attractStrength = strength;
    this.isAttracting = strength > 0;
  }

  cycleColorPalette() {
    // Shift all particle colors via HSL rotation
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const r = this.colors[i3];
      const g = this.colors[i3 + 1];
      const b = this.colors[i3 + 2];
      // Rotate: R→G→B→R
      this.colors[i3]     = b;
      this.colors[i3 + 1] = r;
      this.colors[i3 + 2] = g;
    }
    this.geometry.attributes.color.needsUpdate = true;
  }

  expandParticles(factor = 1.5) {
    // Push particles outward from their current target
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      this.targets[i3]     = this.originalTargets[i3]     * factor;
      this.targets[i3 + 1] = this.originalTargets[i3 + 1] * factor;
      this.targets[i3 + 2] = this.originalTargets[i3 + 2] * factor;
    }
    this.morphProgress = 0.3;
  }

  resetScale() {
    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      this.targets[i3]     = this.originalTargets[i3];
      this.targets[i3 + 1] = this.originalTargets[i3 + 1];
      this.targets[i3 + 2] = this.originalTargets[i3 + 2];
    }
    this.morphProgress = 0.3;
  }

  update(time, delta) {
    this.material.uniforms.time.value = time;
    const easing = 0.04;
    const damping = 0.92;

    // Slow auto-rotation of target pattern
    this.points.rotation.y += this.rotationSpeed;

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      const vel = this.velocities[i];
      const px = this.positions[i3];
      const py = this.positions[i3 + 1];
      const pz = this.positions[i3 + 2];

      // --- Morph toward target ---
      if (!this.exploding && this.morphProgress < 1.0) {
        const tx = this.targets[i3];
        const ty = this.targets[i3 + 1];
        const tz = this.targets[i3 + 2];
        vel.x += (tx - px) * easing;
        vel.y += (ty - py) * easing;
        vel.z += (tz - pz) * easing;
        this.morphProgress = Math.min(1, this.morphProgress + this.morphSpeed / this.count);
      } else if (!this.exploding) {
        // Settled — gentle drift back to exact target
        const tx = this.targets[i3];
        const ty = this.targets[i3 + 1];
        const tz = this.targets[i3 + 2];
        vel.x += (tx - px) * 0.02;
        vel.y += (ty - py) * 0.02;
        vel.z += (tz - pz) * 0.02;
      }

      // --- Attraction toward hand/mouse point ---
      if (this.isAttracting) {
        const dx = this.attractPoint.x - px;
        const dy = this.attractPoint.y - py;
        const dz = this.attractPoint.z - pz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.001;
        const force = (this.attractStrength * 0.4) / (dist * dist + 1);
        vel.x += (dx / dist) * force;
        vel.y += (dy / dist) * force;
        vel.z += (dz / dist) * force;
      }

      // --- Turbulence (subtle wave) ---
      const wave = Math.sin(time * 0.8 + i * 0.005) * 0.0008;
      vel.x += wave;
      vel.y += Math.cos(time * 0.6 + i * 0.004) * 0.0008;

      // Damping
      vel.x *= damping;
      vel.y *= damping;
      vel.z *= damping;

      this.positions[i3]     = px + vel.x;
      this.positions[i3 + 1] = py + vel.y;
      this.positions[i3 + 2] = pz + vel.z;

      // Dynamic size based on speed
      const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
      this.sizes[i] = 0.5 + Math.min(speed * 30, 3);
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.points);
    this.geometry.dispose();
    this.material.dispose();
  }
}

window.ParticleSystem = ParticleSystem;
