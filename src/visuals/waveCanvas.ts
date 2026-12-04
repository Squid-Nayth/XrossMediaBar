export type WaveMode = 'black' | 'boot' | 'intro' | 'light' | 'teaser' | 'ambient';

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform float u_time;
uniform float u_introTime;
uniform float u_ambientAge;
uniform float u_mode;
uniform vec2 u_resolution;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 renderBoot(vec2 uv) {
  vec2 centered = uv - 0.5;
  float vignette = 1.0 - dot(centered, centered) * 1.4;
  return vec3(0.012, 0.014, 0.032) + vec3(0.010, 0.022, 0.060) * max(vignette, 0.0);
}

vec3 renderLightStage(vec2 uv) {
  vec3 whiteStage = vec3(0.973, 0.945, 0.976);
  float shimmer = 1.0 - 0.012 * dot(uv - 0.5, uv - 0.5);
  return whiteStage * shimmer;
}

vec3 renderIntro(vec2 uv, float t) {
  vec3 bgDark = vec3(0.012, 0.014, 0.036);

  // Phase 1 (0.35s - 2.15s): thin horizontal luminous blue light streak along center
  float streakIn = smoothstep(0.32, 0.95, t);
  float streakHold = 1.0 - smoothstep(2.25, 2.75, t);
  float streakAlpha = streakIn * streakHold;

  float dyCenter = abs(uv.y - 0.50);
  float xFalloff = 0.45 + 0.55 * exp(-pow((uv.x - 0.5) * 1.35, 2.0));
  float streakCore = exp(-dyCenter * 155.0);
  float streakHalo = exp(-dyCenter * 20.0);
  vec3 streakColor =
    vec3(0.09, 0.34, 0.92) * streakHalo * 0.85 +
    vec3(0.45, 0.78, 1.00) * streakCore * 1.15;
  vec3 color = bgDark + streakColor * streakAlpha * xFalloff;

  // Phase 2 (2.00s - 4.95s): iconic PSP cobalt-blue & orchid-lavender wave sweep
  float waveEnter = smoothstep(1.98, 2.65, t);
  float sweep = smoothstep(2.05, 4.72, t);

  float tilt = mix(0.0, 0.24, sweep) * (uv.x - 0.36);
  float swell = sin(uv.x * 3.7 - t * 1.05 + 0.6) * (0.015 + 0.070 * sweep)
              + cos(uv.x * 2.1 + t * 0.75) * (0.010 + 0.038 * sweep);
  float rise = smoothstep(3.35, 4.75, t) * 0.28;
  float crestY = 0.50 + tilt + swell + rise;

  float d = uv.y - crestY;

  // Deep royal/cobalt blue below crest -> bright pink/lavender above crest
  vec3 deepCobalt = mix(vec3(0.00, 0.14, 0.86), vec3(0.06, 0.35, 1.00), smoothstep(0.0, 0.85, uv.x * 0.5 + uv.y * 0.6));
  vec3 upperPink = mix(vec3(0.76, 0.44, 0.98), vec3(0.97, 0.78, 0.99), smoothstep(0.15, 0.95, uv.x * 0.6 + uv.y * 0.5));
  vec3 waveField = mix(deepCobalt, upperPink, smoothstep(-0.14, 0.22, d));

  // Silky luminous crest highlight along the wave boundary
  float crestRibbon = exp(-abs(d) * mix(34.0, 14.0, sweep));
  float crestMist = exp(-abs(d) * 6.5);
  waveField += vec3(0.28, 0.52, 0.98) * crestMist * 0.32;
  waveField += vec3(0.75, 0.84, 1.00) * crestRibbon * 0.45;

  // Smooth diagonal reveal from horizontal ribbon into full wave field
  float fieldReveal = smoothstep(2.25, 3.05, t);
  float ribbonMask = exp(-abs(d) * mix(48.0, 2.2, fieldReveal));
  vec3 introWave = mix(bgDark, waveField, max(fieldReveal, ribbonMask * waveEnter));
  color = mix(color, introWave, waveEnter);

  // Phase 3 (4.20s+): flash bloom into pale lavender-white stage and hold seamlessly
  float flashIn = smoothstep(4.15, 4.92, t);
  return mix(color, renderLightStage(uv), flashIn);
}

vec3 renderWaveField(
  vec2 uv,
  float t,
  vec3 topCol,
  vec3 midCol,
  vec3 botCol,
  vec3 glowCol,
  vec3 ribbonCol,
  float ribbonStrength
) {
  vec3 bg = mix(botCol, midCol, smoothstep(0.0, 0.52, uv.y));
  bg = mix(bg, topCol, smoothstep(0.52, 1.0, uv.y));

  bg += glowCol * exp(-pow((uv.y - 0.48) * 3.0, 2.0));

  float y1 = 0.48
    + sin(uv.x * 2.8 - t * 0.28) * 0.085
    + cos(uv.x * 1.5 + t * 0.17) * 0.045;
  float d1 = uv.y - y1;
  float ribbon1 = exp(-abs(d1) * 14.0);
  float body1 = smoothstep(-0.24, 0.02, d1) * (1.0 - smoothstep(0.0, 0.12, d1));

  float y2 = 0.45
    + sin(uv.x * 2.2 - t * 0.21 + 1.8) * 0.095
    + cos(uv.x * 3.4 + t * 0.13) * 0.030;
  float d2 = uv.y - y2;
  float ribbon2 = exp(-abs(d2) * 18.0);
  float body2 = smoothstep(-0.22, 0.015, d2) * (1.0 - smoothstep(0.0, 0.10, d2));

  bg += glowCol * (body1 * 0.45 + body2 * 0.32) * ribbonStrength;
  bg += ribbonCol * (ribbon1 * 0.28 + ribbon2 * 0.19) * ribbonStrength;

  vec2 grid = uv * vec2(18.0 * (u_resolution.x / max(u_resolution.y, 1.0)), 18.0);
  grid.x -= t * 0.18;
  grid.y += sin(t * 0.35 + floor(grid.x)) * 0.25;
  vec2 cell = floor(grid);
  vec2 f = fract(grid) - 0.5;
  float rnd = hash21(cell);
  if (rnd > 0.88) {
    float pulse = 0.4 + 0.6 * sin(t * 1.4 + rnd * 40.0);
    float dotDist = length(f - vec2(rnd - 0.5, fract(rnd * 13.7) - 0.5) * 0.4);
    float sparkle = smoothstep(0.12, 0.01, dotDist) * pulse * 0.24 * ribbonStrength;
    bg += ribbonCol * sparkle;
  }

  return bg;
}

vec3 renderAmbient(vec2 uv, float t, float age) {
  vec3 bg = renderWaveField(
    uv,
    t,
    vec3(0.020, 0.075, 0.255),
    vec3(0.055, 0.220, 0.580),
    vec3(0.016, 0.055, 0.195),
    vec3(0.12, 0.34, 0.72),
    vec3(0.55, 0.78, 1.00),
    1.0
  );
  float fadeIn = smoothstep(0.0, 1.1, age);
  return bg * fadeIn;
}

vec3 renderTeaser(vec2 uv, float t, float age) {
  float c = mod(age, 24.0);
  float b01 = smoothstep(5.0, 6.2, c);
  float b12 = smoothstep(11.0, 12.2, c);
  float b23 = smoothstep(17.0, 18.2, c);
  float b30 = smoothstep(23.0, 24.0, c);

  // Smooth normalized chapter weights cycling 0 -> 1 -> 2 -> 3 -> 0
  float w1 = b01 * (1.0 - b12);
  float w2 = b12 * (1.0 - b23);
  float w3 = b23 * (1.0 - b30);
  float w0 = max(0.0, 1.0 - (w1 + w2 + w3));

  vec3 topCol =
    vec3(0.025, 0.026, 0.036) * w0 +
    vec3(0.28, 0.31, 0.36) * w1 +
    vec3(0.025, 0.026, 0.036) * w2 +
    vec3(0.015, 0.016, 0.022) * w3;

  vec3 midCol =
    vec3(0.140, 0.145, 0.172) * w0 +
    vec3(0.38, 0.42, 0.47) * w1 +
    vec3(0.145, 0.148, 0.175) * w2 +
    vec3(0.120, 0.124, 0.148) * w3;

  vec3 botCol =
    vec3(0.022, 0.022, 0.030) * w0 +
    vec3(0.24, 0.27, 0.32) * w1 +
    vec3(0.022, 0.022, 0.030) * w2 +
    vec3(0.014, 0.014, 0.020) * w3;

  vec3 glowCol =
    vec3(0.14, 0.15, 0.18) * w0 +
    vec3(0.06, 0.07, 0.08) * w1 +
    vec3(0.14, 0.15, 0.18) * w2 +
    vec3(0.12, 0.13, 0.16) * w3;

  vec3 ribbonCol =
    vec3(0.68, 0.72, 0.80) * w0 +
    vec3(0.65, 0.70, 0.78) * w1 +
    vec3(0.68, 0.72, 0.80) * w2 +
    vec3(0.62, 0.66, 0.74) * w3;

  float ribbonStrength = 1.0 - 0.78 * w1;
  vec3 field = renderWaveField(uv, t * 1.15, topCol, midCol, botCol, glowCol, ribbonCol, ribbonStrength);

  // Subtle LCD matrix texture during Home/Quit chapter (w1)
  if (w1 > 0.01) {
    float scan = 0.96 + 0.04 * sin(uv.y * u_resolution.y * 1.1);
    field *= mix(1.0, scan, w1);
  }

  // Recovery menu teal top band during chapter 3 (w3)
  if (w3 > 0.01 && uv.y > 0.90) {
    float headerMask = smoothstep(0.90, 0.915, uv.y) * w3;
    field = mix(field, vec3(0.04, 0.27, 0.34), headerMask * 0.85);
  }

  // Soft center vignette so foreground "Work In Progress" remains crisp
  float centerDist = length(uv - 0.5);
  field *= 0.82 - 0.18 * smoothstep(0.25, 0.85, centerDist);

  float enterBlend = smoothstep(0.0, 1.5, age);
  return mix(renderLightStage(uv), field, enterBlend);
}

void main() {
  vec3 color;
  if (u_mode < 0.5) {
    color = vec3(0.0, 0.0, 0.0);
  } else if (u_mode < 1.5) {
    color = renderBoot(v_uv);
  } else if (u_mode < 2.5) {
    color = renderIntro(v_uv, u_introTime);
  } else if (u_mode < 3.5) {
    color = renderLightStage(v_uv);
  } else if (u_mode < 4.5) {
    color = renderTeaser(v_uv, u_time, u_ambientAge);
  } else {
    color = renderAmbient(v_uv, u_time, u_ambientAge);
  }
  gl_FragColor = vec4(color, 1.0);
}
`;

interface GlResources {
  gl: WebGLRenderingContext;
  uTime: WebGLUniformLocation | null;
  uIntroTime: WebGLUniformLocation | null;
  uAmbientAge: WebGLUniformLocation | null;
  uMode: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
}

/**
 * Renders the animated XMB background wave onto a full-screen canvas using WebGL,
 * with a clean 2D fallback if WebGL is unavailable.
 */
export class WaveCanvas {
  private readonly canvas: HTMLCanvasElement;
  private glRes: GlResources | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private startMs = performance.now();
  private ambientStartMs = performance.now();
  private mode: WaveMode = 'boot';
  private introTime = 0;

  /** Bind the wave renderer to a canvas element. */
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initRenderer();
  }

  /** Switch the active visual mode of the wave background. */
  setMode(mode: WaveMode): void {
    if (this.mode !== mode && (mode === 'ambient' || mode === 'teaser')) {
      this.ambientStartMs = performance.now();
    }
    this.mode = mode;
  }

  /** Update the synchronized intro timestamp in seconds. */
  setIntroTime(seconds: number): void {
    this.introTime = seconds;
  }

  /** Start the 60fps render loop. */
  start(): void {
    this.resize();
    window.addEventListener('resize', this.resize);
    const tick = (): void => {
      this.renderFrame();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  /** Stop the render loop and remove window listeners. */
  stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.resize);
  }

  private initRenderer(): void {
    const gl = this.canvas.getContext('webgl', { alpha: false, antialias: true });
    if (gl) {
      const program = this.createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
      if (program) {
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW
        );
        gl.useProgram(program);
        const aPos = gl.getAttribLocation(program, 'a_position');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        this.glRes = {
          gl,
          uTime: gl.getUniformLocation(program, 'u_time'),
          uIntroTime: gl.getUniformLocation(program, 'u_introTime'),
          uAmbientAge: gl.getUniformLocation(program, 'u_ambientAge'),
          uMode: gl.getUniformLocation(program, 'u_mode'),
          uResolution: gl.getUniformLocation(program, 'u_resolution'),
        };
        return;
      }
    }

    this.ctx2d = this.canvas.getContext('2d');
  }

  private createProgram(
    gl: WebGLRenderingContext,
    vsSource: string,
    fsSource: string
  ): WebGLProgram | null {
    const compile = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSource);
    const fs = compile(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    return program;
  }

  private renderFrame(): void {
    const now = performance.now();
    const elapsedSec = (now - this.startMs) / 1000;
    const ambientAge = (now - this.ambientStartMs) / 1000;

    if (this.glRes) {
      const { gl, uTime, uIntroTime, uAmbientAge, uMode, uResolution } = this.glRes;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.uniform1f(uTime, elapsedSec);
      gl.uniform1f(uIntroTime, this.introTime);
      gl.uniform1f(uAmbientAge, ambientAge);
      const modeValue =
        this.mode === 'black'
          ? 0
          : this.mode === 'boot'
            ? 1
            : this.mode === 'intro'
              ? 2
              : this.mode === 'light'
                ? 3
                : this.mode === 'teaser'
                  ? 4
                  : 5;
      gl.uniform1f(uMode, modeValue);
      gl.uniform2f(uResolution, this.canvas.width, this.canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }

    if (this.ctx2d) {
      this.renderFallback2d(this.ctx2d, elapsedSec);
    }
  }

  private renderFallback2d(ctx: CanvasRenderingContext2D, elapsedSec: number): void {
    const { width, height } = this.canvas;
    if (this.mode === 'black') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (this.mode === 'boot') {
      ctx.fillStyle = '#03030a';
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (this.mode === 'light') {
      ctx.fillStyle = '#f8f1f9';
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (this.mode === 'intro') {
      const t = this.introTime;
      if (t >= 4.7) {
        ctx.fillStyle = '#f8f1f9';
      } else {
        const grad = ctx.createLinearGradient(0, height, width, 0);
        grad.addColorStop(0, t < 2.2 ? '#03030a' : '#002ce6');
        grad.addColorStop(1, t < 2.2 ? '#03030a' : '#e6a6ff');
        ctx.fillStyle = grad;
      }
      ctx.fillRect(0, 0, width, height);
      return;
    }

    if (this.mode === 'teaser') {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#07080c');
      grad.addColorStop(0.5, '#22242e');
      grad.addColorStop(1, '#06060b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      return;
    }

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#051340');
    grad.addColorStop(0.5, '#0e3894');
    grad.addColorStop(1, '#040e2d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();
    ctx.moveTo(0, height * 0.5);
    for (let x = 0; x <= width; x += 24) {
      const y = height * 0.5 + Math.sin(x * 0.004 - elapsedSec * 0.6) * (height * 0.07);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(155, 210, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  };
}
