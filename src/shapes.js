/**
 * shapes.js
 * Particle target position generators for each shape template.
 * Each function returns an array of {x, y, z} positions for N particles.
 */

const ShapeTemplates = {

  sphere: (count, radius = 4) => {
    const positions = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // golden angle
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      positions.push({
        x: Math.cos(theta) * r * radius,
        y: y * radius,
        z: Math.sin(theta) * r * radius,
      });
    }
    return positions;
  },

  heart: (count) => {
    const positions = [];
    for (let i = 0; i < count; i++) {
      // Parametric heart surface
      const t = (i / count) * Math.PI * 2;
      const layer = Math.floor(i / (count / 8));
      const offset = (layer / 8) * 2 - 1;
      const scale = 1 - Math.abs(offset) * 0.25;

      // 2D heart formula
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

      // Add depth
      const noise = (Math.random() - 0.5) * 0.3;
      positions.push({
        x: x * 0.2 * scale + noise,
        y: y * 0.2 * scale + noise,
        z: offset * 0.8 + noise,
      });
    }
    return positions;
  },

  flower: (count) => {
    const positions = [];
    const petals = 6;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2 * petals;
      const r = Math.abs(Math.cos(t / 2)) * 4 + 0.3;
      const angle = (i / count) * Math.PI * 2 * petals;
      const layer = (i / count) * 3 - 1.5; // layered z
      const noise = (Math.random() - 0.5) * 0.15;

      // Petal shape - rose curve
      const petalR = Math.abs(Math.cos((petals / 2) * ((i / count) * Math.PI * 2))) * 4;
      const a = (i / count) * Math.PI * 2;

      positions.push({
        x: petalR * Math.cos(a) + noise,
        y: petalR * Math.sin(a) * 0.4 + noise,
        z: Math.sin(a * petals * 0.5) * 1.5 + noise,
      });
    }
    return positions;
  },

  saturn: (count) => {
    const positions = [];
    const bodyCount = Math.floor(count * 0.4);
    const ringCount = count - bodyCount;

    // Planet body (sphere)
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < bodyCount; i++) {
      const y = 1 - (i / (bodyCount - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      positions.push({
        x: Math.cos(theta) * r * 2.2,
        y: y * 2.2,
        z: Math.sin(theta) * r * 2.2,
      });
    }

    // Rings (elliptical, tilted)
    for (let i = 0; i < ringCount; i++) {
      const t = (i / ringCount) * Math.PI * 2;
      // Multiple ring bands
      const band = i % 4;
      const innerR = 3.2 + band * 0.6;
      const outerR = innerR + 0.4;
      const rr = innerR + Math.random() * (outerR - innerR);
      const noise = (Math.random() - 0.5) * 0.1;
      const tilt = 0.3; // ring tilt

      positions.push({
        x: Math.cos(t) * rr + noise,
        y: Math.sin(t) * rr * tilt + noise,
        z: Math.sin(t) * rr * 0.15 + noise,
      });
    }
    return positions;
  },

  fireworks: (count) => {
    const positions = [];
    const bursts = 8;
    const perBurst = Math.floor(count / bursts);

    for (let b = 0; b < bursts; b++) {
      // Random burst center
      const cx = (Math.random() - 0.5) * 8;
      const cy = (Math.random() - 0.5) * 5;
      const cz = (Math.random() - 0.5) * 4;
      const burstR = 1 + Math.random() * 2;

      for (let i = 0; i < perBurst; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi2 = Math.acos(2 * Math.random() - 1);
        const r = burstR * Math.cbrt(Math.random()); // volumetric

        positions.push({
          x: cx + r * Math.sin(phi2) * Math.cos(theta),
          y: cy + r * Math.cos(phi2),
          z: cz + r * Math.sin(phi2) * Math.sin(theta),
        });
      }
    }

    // Fill remaining
    while (positions.length < count) {
      positions.push({
        x: (Math.random() - 0.5) * 10,
        y: (Math.random() - 0.5) * 8,
        z: (Math.random() - 0.5) * 6,
      });
    }
    return positions;
  },

  dna: (count) => {
    const positions = [];
    const turns = 4;
    const height = 8;

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2 * turns;
      const y = (i / count) * height - height / 2;
      const noise = (Math.random() - 0.5) * 0.08;

      if (i % 3 === 0) {
        // Strand A
        positions.push({
          x: Math.cos(t) * 2 + noise,
          y: y + noise,
          z: Math.sin(t) * 2 + noise,
        });
      } else if (i % 3 === 1) {
        // Strand B (opposite)
        positions.push({
          x: Math.cos(t + Math.PI) * 2 + noise,
          y: y + noise,
          z: Math.sin(t + Math.PI) * 2 + noise,
        });
      } else {
        // Base pairs (rungs)
        const pair = Math.floor(i / 3);
        const pairT = (pair / (count / 3)) * Math.PI * 2 * turns;
        const pairY = (pair / (count / 3)) * height - height / 2;
        const frac = Math.random();
        positions.push({
          x: Math.cos(pairT) * 2 * frac + Math.cos(pairT + Math.PI) * 2 * (1 - frac) + noise,
          y: pairY + noise,
          z: Math.sin(pairT) * 2 * frac + Math.sin(pairT + Math.PI) * 2 * (1 - frac) + noise,
        });
      }
    }
    return positions;
  },

  galaxy: (count) => {
    const positions = [];
    const arms = 3;
    const armSpread = 0.5;
    const spiralTightness = 3;

    for (let i = 0; i < count; i++) {
      const arm = i % arms;
      const t = (i / count) * Math.PI * 4;
      const r = 0.5 + (i / count) * 5;
      const armAngle = (arm / arms) * Math.PI * 2;

      const spiralAngle = t + armAngle;
      const spread = (Math.random() - 0.5) * armSpread * (r / 3);
      const noise = (Math.random() - 0.5) * 0.2;

      positions.push({
        x: (Math.cos(spiralAngle) * r + spread) * 0.9,
        y: (Math.random() - 0.5) * 0.6 * (1 / (r * 0.5 + 0.3)),
        z: Math.sin(spiralAngle) * r + spread,
      });
    }
    return positions;
  },

};

// Color palettes per shape
const ShapeColors = {
  sphere:    [[0.4, 0.6, 1.0], [0.2, 0.8, 1.0], [0.6, 0.4, 1.0]],
  heart:     [[1.0, 0.3, 0.5], [1.0, 0.5, 0.7], [1.0, 0.1, 0.3]],
  flower:    [[1.0, 0.5, 0.8], [1.0, 0.8, 0.3], [0.8, 1.0, 0.4]],
  saturn:    [[1.0, 0.85, 0.4], [0.9, 0.7, 0.3], [0.7, 0.5, 0.2]],
  fireworks: [[1.0, 0.4, 0.2], [1.0, 0.9, 0.1], [0.2, 0.8, 1.0], [1.0, 0.2, 0.8]],
  dna:       [[0.2, 1.0, 0.8], [0.8, 0.3, 1.0], [0.3, 0.9, 0.5]],
  galaxy:    [[0.9, 0.7, 1.0], [0.6, 0.4, 1.0], [1.0, 0.9, 0.6]],
};

// Export
window.ShapeTemplates = ShapeTemplates;
window.ShapeColors = ShapeColors;
