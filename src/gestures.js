/**
 * gestures.js
 * MediaPipe Hands integration + gesture classification.
 * Translates hand landmarks into particle system commands.
 */

class GestureController {
  constructor(particleSystem, camera) {
    this.ps       = particleSystem;
    this.camera   = camera;
    this.hands    = null;
    this.camObj   = null;
    this.enabled  = false;
    this.lastGesture = '';
    this.gestureCooldown = 0;
    this.landmarks = null;
    this.handCanvasCtx = null;

    // Shape cycling list
    this.shapes = ['sphere','heart','flower','saturn','fireworks','dna','galaxy'];
    this.shapeIdx = 0;

    this._setupHandCanvas();
  }

  _setupHandCanvas() {
    const hc = document.getElementById('handCanvas');
    if (hc) this.handCanvasCtx = hc.getContext('2d');
  }

  async init(videoEl) {
    this.videoEl = videoEl;

    try {
      this.hands = new Hands({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      this.hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6,
      });

      this.hands.onResults((results) => this._onResults(results));

      this.camObj = new Camera(videoEl, {
        onFrame: async () => {
          if (this.enabled) await this.hands.send({ image: videoEl });
        },
        width: 640,
        height: 480,
      });

      await this.camObj.start();

      document.getElementById('statusDot').classList.add('active');
      document.getElementById('statusText').textContent = 'HAND TRACKING ACTIVE';
      document.getElementById('webcamVideo').classList.add('visible');
      document.getElementById('handCanvas').classList.add('visible');
      document.getElementById('btnCam').classList.add('active');
      this.enabled = true;

      console.log('[GestureController] Camera started.');
    } catch (err) {
      console.error('[GestureController] Init failed:', err);
      document.getElementById('statusText').textContent = 'CAMERA ERROR';
    }
  }

  toggle() {
    if (!this.camObj) return;
    this.enabled = !this.enabled;
    if (!this.enabled) {
      document.getElementById('statusDot').classList.remove('active');
      document.getElementById('statusText').textContent = 'TRACKING PAUSED';
      document.getElementById('btnCam').classList.remove('active');
    } else {
      document.getElementById('statusDot').classList.add('active');
      document.getElementById('statusText').textContent = 'HAND TRACKING ACTIVE';
      document.getElementById('btnCam').classList.add('active');
    }
  }

  _onResults(results) {
    // Draw hand skeleton overlay
    this._drawHandOverlay(results);

    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      this.ps.setAttraction(new THREE.Vector3(0,0,0), 0);
      this.landmarks = null;
      return;
    }

    const lm = results.multiHandLandmarks[0];
    this.landmarks = lm;

    // Map hand center to 3D scene space
    const cx = 1 - lm[9].x; // mirror
    const cy = 1 - lm[9].y;
    const worldX = (cx - 0.5) * 14;
    const worldY = (cy - 0.5) * 10;

    // Detect gesture
    const gesture = this._classifyGesture(lm);
    this._applyGesture(gesture, worldX, worldY, lm);
  }

  _classifyGesture(lm) {
    // Finger tip & pip landmark indices
    const tips = [4, 8, 12, 16, 20];  // thumb, index, middle, ring, pinky
    const pips = [3, 6, 10, 14, 18];  // proximal joints

    const extended = tips.map((tip, i) => {
      if (i === 0) {
        // Thumb: compare x position
        return Math.abs(lm[tip].x - lm[pips[i]].x) > 0.04;
      }
      // Other fingers: tip y above pip y (in image space, lower y = higher)
      return lm[tip].y < lm[pips[i]].y - 0.02;
    });

    const extCount = extended.filter(Boolean).length;

    // --- Open palm: all 5 fingers extended ---
    if (extCount >= 4) return 'OPEN_PALM';

    // --- Fist: no fingers extended ---
    if (extCount === 0) return 'FIST';

    // --- Point: only index extended ---
    if (extended[1] && !extended[2] && !extended[3] && !extended[4]) return 'POINT';

    // --- Peace/V sign: index + middle extended ---
    if (extended[1] && extended[2] && !extended[3] && !extended[4]) return 'PEACE';

    // --- Pinch: thumb + index close ---
    const thumbTip  = lm[4];
    const indexTip  = lm[8];
    const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
    if (pinchDist < 0.06) return 'PINCH';

    // --- Three fingers: index + middle + ring ---
    if (extended[1] && extended[2] && extended[3] && !extended[4]) return 'THREE';

    // --- Thumb up: only thumb extended ---
    if (extended[0] && !extended[1] && !extended[2] && !extended[3] && !extended[4]) return 'THUMB_UP';

    return 'NEUTRAL';
  }

  _applyGesture(gesture, wx, wy, lm) {
    // Cooldown to prevent rapid-fire
    if (this.gestureCooldown > 0) {
      this.gestureCooldown--;
    }

    // Show gesture name in HUD
    if (gesture !== 'NEUTRAL') {
      const el = document.getElementById('current-gesture');
      const labels = {
        OPEN_PALM: '✋ EXPAND',
        FIST: '✊ IMPLODE',
        POINT: '☝️ ATTRACT',
        PEACE: '✌️ COLOR SHIFT',
        PINCH: '🤏 NEXT SHAPE',
        THREE: '🎆 FIREWORKS',
        THUMB_UP: '👍 RESET',
      };
      el.textContent = labels[gesture] || gesture;
      el.classList.add('show');
      clearTimeout(this._gestureTimeout);
      this._gestureTimeout = setTimeout(() => el.classList.remove('show'), 1500);
    }

    switch (gesture) {
      case 'OPEN_PALM':
        // Expand particles based on hand openness
        const palmSpread = this._getPalmSpread(lm);
        this.ps.expandParticles(1 + palmSpread * 2);
        this.ps.setAttraction(new THREE.Vector3(wx, wy, 0), 0);
        break;

      case 'FIST':
        if (this.gestureCooldown === 0) {
          this.ps.implode(0.8);
          this.gestureCooldown = 30;
        }
        this.ps.setAttraction(new THREE.Vector3(0,0,0), 0);
        break;

      case 'POINT':
        // Attract particles to fingertip
        const indexTip = lm[8];
        const itx = (1 - indexTip.x - 0.5) * 14;
        const ity = (1 - indexTip.y - 0.5) * 10;
        this.ps.setAttraction(new THREE.Vector3(itx, ity, 0), 1.2);
        break;

      case 'PEACE':
        if (this.gestureCooldown === 0) {
          this.ps.cycleColorPalette();
          this.gestureCooldown = 60;
        }
        this.ps.setAttraction(new THREE.Vector3(0,0,0), 0);
        break;

      case 'PINCH':
        if (this.gestureCooldown === 0) {
          this.shapeIdx = (this.shapeIdx + 1) % this.shapes.length;
          this.ps.morphTo(this.shapes[this.shapeIdx]);
          this.gestureCooldown = 60;
        }
        this.ps.setAttraction(new THREE.Vector3(0,0,0), 0);
        break;

      case 'THREE':
        if (this.gestureCooldown === 0) {
          this.ps.morphTo('fireworks');
          this.ps.explode(1.2);
          this.gestureCooldown = 90;
        }
        break;

      case 'THUMB_UP':
        if (this.gestureCooldown === 0) {
          this.ps.resetScale();
          this.gestureCooldown = 40;
        }
        break;

      default:
        // Track hand center gently
        this.ps.setAttraction(new THREE.Vector3(wx, wy, 0), 0.2);
        break;
    }
  }

  _getPalmSpread(lm) {
    // Measure distance between thumb tip and pinky tip as proxy for openness
    const d = Math.hypot(
      lm[4].x - lm[20].x,
      lm[4].y - lm[20].y
    );
    return Math.min(d * 4, 1.0);
  }

  _drawHandOverlay(results) {
    const ctx = this.handCanvasCtx;
    if (!ctx) return;
    const hc = document.getElementById('handCanvas');
    ctx.clearRect(0, 0, hc.width, hc.height);

    if (!results.multiHandLandmarks) return;

    for (const lms of results.multiHandLandmarks) {
      // Connections
      const connections = [
        [0,1],[1,2],[2,3],[3,4],
        [0,5],[5,6],[6,7],[7,8],
        [5,9],[9,10],[10,11],[11,12],
        [9,13],[13,14],[14,15],[15,16],
        [13,17],[17,18],[18,19],[19,20],[0,17]
      ];

      ctx.strokeStyle = 'rgba(0,245,196,0.7)';
      ctx.lineWidth = 1.5;
      for (const [a, b] of connections) {
        ctx.beginPath();
        ctx.moveTo(lms[a].x * hc.width, lms[a].y * hc.height);
        ctx.lineTo(lms[b].x * hc.width, lms[b].y * hc.height);
        ctx.stroke();
      }

      // Landmark dots
      for (const lm of lms) {
        ctx.beginPath();
        ctx.arc(lm.x * hc.width, lm.y * hc.height, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,77,109,0.9)';
        ctx.fill();
      }
    }
  }
}

window.GestureController = GestureController;
