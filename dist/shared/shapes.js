// Each particle travels between two points, A and B; a still particle has A equal to B.
// A formation is a flat list of [ax, ay, az, bx, by, bz] per particle.
const TAU = Math.PI * 2;
export const between = (low, high) => low + Math.random() * (high - low);
export const still = point => [...point, ...point];

export function onSphere([x, y, z], radius) {
  const height = between(-1, 1);
  const angle = between(0, TAU);
  const ring = Math.sqrt(1 - height * height) * radius;
  return [x + Math.cos(angle) * ring, y + height * radius, z + Math.sin(angle) * ring];
}

function onDatabase([x, y, z]) {
  const angle = between(0, TAU);
  const disc = Math.floor(Math.random() * 3);
  const height = Math.random() < 0.6 ? 0.075 * Math.sign(between(-1, 1)) : between(-0.075, 0.075);
  return [x + Math.cos(angle) * 0.26, y + (disc - 1) * 0.21 + height, z + Math.sin(angle) * 0.26];
}

export function onPage([x, y, z], width, height) {
  const LINES = 11;
  if (Math.random() < 0.3) {
    const along = between(-0.5, 0.5);
    const side = Math.random() < 0.5 ? -0.5 : 0.5;
    return Math.random() < 0.5
      ? [x + along * width, y + side * height, z]
      : [x + side * width, y + along * height, z];
  }
  const line = Math.floor(Math.random() * LINES);
  const lineLength = 0.45 + 0.35 * Math.abs(Math.sin(line * 2.3));
  return [x + (-0.4 + Math.random() * lineLength) * width, y + (0.4 - line * 0.08) * height, z];
}

export function onCube([x, y, z], size) {
  const point = [between(-1, 1), between(-1, 1), between(-1, 1)];
  point[Math.floor(Math.random() * 3)] = Math.random() < 0.5 ? -1 : 1;
  return [x + point[0] * size, y + point[1] * size, z + point[2] * size];
}

export function onRing([x, y, z], radius) {
  const around = between(0, TAU);
  const tube = between(0, TAU);
  const distance = radius + Math.cos(tube) * 0.035;
  return [x + Math.sin(tube) * 0.035, y + Math.cos(around) * distance, z + Math.sin(around) * distance];
}

export function inDisc([x, y, z], radius) {
  const angle = between(0, TAU);
  const distance = Math.sqrt(Math.random()) * radius;
  return [x, y + Math.cos(angle) * distance, z + Math.sin(angle) * distance];
}

export function chaos() {
  return still([between(-1.9, 1.9), between(-1.3, 1.3), between(-1.2, 1.2)]);
}

const SUPERVISOR = [0, 0, 0];
const DATABASES = [[-1.05, 0.55, 0.2], [1.05, 0.62, -0.25], [0.95, -0.62, 0.4]];
const PRODUCT_DOCS = [-1, -0.6, -0.1];

export function agentNetwork(share) {
  if (share < 0.28) return still(onSphere(SUPERVISOR, 0.36));
  if (share < 0.67) return still(onDatabase(DATABASES[Math.floor(((share - 0.28) / 0.39) * 3)]));
  if (share < 0.8) return still(onPage(PRODUCT_DOCS, 0.5, 0.66));
  const source = [...DATABASES, PRODUCT_DOCS][Math.floor(Math.random() * 4)];
  const ends = [onSphere(SUPERVISOR, 0.05), onSphere(source, 0.05)];
  return Math.random() < 0.5 ? ends.flat() : ends.reverse().flat();
}

export function buildFormation(place, count) {
  const points = new Float32Array(count * 6);
  for (let index = 0; index < count; index++) points.set(place(index / count), index * 6);
  return points;
}
