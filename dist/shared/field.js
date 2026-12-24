import { buildFormation, chaos } from './shapes.js';
import { isRtl, reducedMotion } from './preferences.js';

const MORPH_SECONDS = 1.8;
const STAGGER = 0.6;
const FLOATS_PER_PARTICLE = 6;
const STRIDE = FLOATS_PER_PARTICLE * 4;
const NARROW_WIDTH = 760;

const VERTEX = `
attribute vec3 fromA, fromB, toA, toB;
attribute vec2 seed;
uniform float time, morph, pixel, flip, zoom, aspect;
uniform vec2 centre, tilt, pointer;
varying float tint, fade;
void main() {
  float travel = fract(seed.x + time * 0.13);
  float moving = step(0.001, distance(toA, toB));
  float m = smoothstep(0.0, 1.0, clamp(morph * ${(1 + STAGGER).toFixed(1)} - seed.y * ${STAGGER.toFixed(1)}, 0.0, 1.0));
  vec3 p = mix(mix(fromA, fromB, travel), mix(toA, toB, travel), m);
  p += sin(m * 3.14159) * 0.4 * vec3(sin(seed.x * 41.0), cos(seed.y * 53.0), sin(seed.x * 97.0));
  p += 0.012 * vec3(sin(time + seed.x * 60.0), cos(time * 0.8 + seed.y * 60.0), 0.0);
  p.x *= flip;
  float cy = cos(tilt.x), sy = sin(tilt.x), cx = cos(tilt.y), sx = sin(tilt.y);
  p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
  p = vec3(p.x, cx * p.y - sx * p.z, cx * p.z + sx * p.y);
  float depth = 3.4 / (3.4 - p.z);
  vec2 screen = p.xy * depth * zoom * vec2(1.0 / aspect, 1.0) + centre;
  vec2 away = (screen - pointer) * vec2(aspect, 1.0);
  float push = 0.09 * exp(-dot(away, away) * 26.0);
  screen += normalize(away + 0.0001) * push * vec2(1.0 / aspect, 1.0);
  gl_Position = vec4(screen, 0.0, 1.0);
  gl_PointSize = pixel * depth * (1.5 + seed.y * 1.6 + moving * m * 0.9);
  tint = max(step(0.45, seed.y), moving * m);
  fade = smoothstep(0.55, 1.5, depth) * mix(1.0, sin(travel * 3.14159), moving * m);
}`;
const FRAGMENT = `
precision mediump float;
uniform vec3 ink, accent;
uniform float strength;
varying float tint, fade;
void main() {
  float edge = 1.0 - smoothstep(0.3, 0.5, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(mix(ink, accent, tint), edge * fade * strength);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createProgram(gl) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return program;
}

function bindAttribute(gl, program, buffer, { name, size, stride, offset }) {
  const location = gl.getAttribLocation(program, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset);
}

function readColor(element, property) {
  const hex = getComputedStyle(element).getPropertyValue(property).trim().slice(1);
  const full = hex.length === 3 ? [...hex].map(digit => digit + digit).join('') : hex;
  return [0, 2, 4].map(start => parseInt(full.slice(start, start + 2), 16) / 255);
}

const smooth = amount => amount * amount * (3 - 2 * amount);

export class ParticleField {
  constructor(canvas, places) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!this.gl) return;
    this.count = innerWidth < NARROW_WIDTH ? 7000 : 15000;
    this.formations = Object.fromEntries(Object.entries({ chaos, ...places }).map(([name, place]) => [name, buildFormation(place, this.count)]));
    this.seeds = Float32Array.from({ length: this.count * 2 }, Math.random);
    this.program = createProgram(this.gl);
    this.uniforms = new Map();
    this.from = this.formations.chaos;
    this.to = this.formations.chaos;
    this.morph = 1;
    this.time = 0;
    this.pointer = [9, 9];
    this.lean = [0, 0];
    this.createBuffers();
    this.syncTheme();
    this.accent = this.targetAccent;
    this.watch();
  }

  createBuffers() {
    const { gl, program } = this;
    this.fromBuffer = gl.createBuffer();
    this.toBuffer = gl.createBuffer();
    for (const [prefix, buffer] of [['from', this.fromBuffer], ['to', this.toBuffer]]) {
      bindAttribute(gl, program, buffer, { name: `${prefix}A`, size: 3, stride: STRIDE, offset: 0 });
      bindAttribute(gl, program, buffer, { name: `${prefix}B`, size: 3, stride: STRIDE, offset: 12 });
    }
    const seedBuffer = gl.createBuffer();
    bindAttribute(gl, program, seedBuffer, { name: 'seed', size: 2, stride: 0, offset: 0 });
    gl.bufferData(gl.ARRAY_BUFFER, this.seeds, gl.STATIC_DRAW);
    this.uploadFormations();
    gl.enable(gl.BLEND);
  }

  uploadFormations() {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fromBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.from, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.toBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.to, gl.DYNAMIC_DRAW);
  }

  // Lets a new morph start from where the particles are now, not from the last finished shape.
  currentPoints() {
    if (this.morph >= 1) return this.to;
    return this.to.map((target, index) => {
      const delay = this.seeds[Math.floor(index / FLOATS_PER_PARTICLE) * 2 + 1];
      const progress = Math.min(1, Math.max(0, this.morph * (1 + STAGGER) - delay * STAGGER));
      return this.from[index] + (target - this.from[index]) * smooth(progress);
    });
  }

  show(name) {
    if (!this.gl) return;
    this.from = this.currentPoints();
    this.to = this.formations[name];
    this.morph = reducedMotion.matches ? 1 : 0;
    this.uploadFormations();
    this.syncTheme();
  }

  syncTheme() {
    if (!this.gl) return;
    const { gl, canvas } = this;
    const dark = document.documentElement.dataset.theme === 'dark';
    this.ink = readColor(canvas, '--muted');
    this.targetAccent = readColor(canvas, '--accent');
    this.strength = dark ? 0.85 : 0.75;
    // Additive light reads as glow on dark, but would wash out to white on a light page.
    gl.blendFuncSeparate(gl.SRC_ALPHA, dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (reducedMotion.matches) this.drawStill();
  }

  watch() {
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    new IntersectionObserver(([entry]) => this.setRunning(entry.isIntersecting)).observe(this.canvas);
    addEventListener('pointermove', event => this.trackPointer(event), { passive: true });
    reducedMotion.addEventListener('change', () => this.setRunning(true));
  }

  trackPointer({ clientX, clientY }) {
    const box = this.canvas.getBoundingClientRect();
    this.pointer = [((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2];
  }

  resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    this.canvas.width = this.canvas.clientWidth * ratio;
    this.canvas.height = this.canvas.clientHeight * ratio;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (reducedMotion.matches) this.drawStill();
  }

  setRunning(running) {
    cancelAnimationFrame(this.frame);
    if (!running) return;
    if (reducedMotion.matches) {
      this.drawStill();
      return;
    }
    let previous = performance.now();
    const tick = now => {
      this.advance(Math.min(0.05, (now - previous) / 1000));
      previous = now;
      this.draw();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  drawStill() {
    this.morph = 1;
    this.accent = this.targetAccent;
    this.draw();
  }

  advance(seconds) {
    this.time += seconds;
    this.morph = Math.min(1, this.morph + seconds / MORPH_SECONDS);
    const ease = Math.min(1, seconds * 3);
    const inside = this.pointer.every(axis => Math.abs(axis) <= 1);
    const lean = inside ? this.pointer : [0, 0];
    this.lean = this.lean.map((angle, axis) => angle + (lean[axis] - angle) * ease);
    this.accent = this.accent.map((channel, index) => channel + (this.targetAccent[index] - channel) * ease);
  }

  uniform(name) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    return this.uniforms.get(name);
  }

  // Wide screens put the shape beside the headline; narrow ones put it in the gap below the copy.
  placement() {
    const { clientWidth, clientHeight } = this.canvas;
    const flip = isRtl() ? -1 : 1;
    if (clientWidth >= NARROW_WIDTH) return { centre: [0.5 * flip, 0.14], zoom: Math.min(0.58, 0.4 * clientWidth / clientHeight), flip };
    const systems = document.querySelector('.systems').offsetTop;
    const gapMiddle = systems - 160;
    return { centre: [0, 1 - (gapMiddle / clientHeight) * 2], zoom: (0.58 * clientWidth) / clientHeight, flip };
  }

  draw() {
    const { gl, canvas } = this;
    if (!canvas.width || !canvas.height) return;
    const { centre, zoom, flip } = this.placement();
    const numbers = { time: this.time, morph: this.morph, flip, zoom, strength: this.strength };
    numbers.pixel = canvas.width / canvas.clientWidth;
    numbers.aspect = canvas.width / canvas.height;
    for (const [name, amount] of Object.entries(numbers)) gl.uniform1f(this.uniform(name), amount);
    gl.uniform2fv(this.uniform('centre'), centre);
    gl.uniform2fv(this.uniform('pointer'), this.pointer);
    gl.uniform2f(this.uniform('tilt'), (0.35 + Math.sin(this.time * 0.3) * 0.35) * flip + this.lean[0] * 0.3, 0.34 - this.lean[1] * 0.2);
    gl.uniform3fv(this.uniform('ink'), this.ink);
    gl.uniform3fv(this.uniform('accent'), this.accent);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }
}
