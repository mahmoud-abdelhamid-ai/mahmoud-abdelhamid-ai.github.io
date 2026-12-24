import { agentNetwork, between, onRing, onSphere, still } from '../shared/shapes.js';

const pickFrom = list => list[Math.floor(Math.random() * list.length)];
const nearby = ([x, y, z], spread) => {
  const offset = () => (Math.random() + Math.random() + Math.random() - 1.5) * spread;
  return [x + offset(), y + offset(), z + offset()];
};

const TOPICS = Array.from({ length: 16 }, () => onSphere([0, 0, 0], between(0.75, 1.15)).map((axis, index) => axis * [1.15, 0.85, 1][index]));
const QUERY = [0, 0, 0.1];
const NEAREST = [[0.62, 0.42, 0.35], [0.74, 0.2, 0.5], [0.52, 0.6, 0.15], [0.82, 0.46, 0.2], [0.42, 0.28, 0.62]];

function retrieval(share) {
  if (share < 0.5) return still(nearby(pickFrom(TOPICS), 0.3));
  if (share < 0.62) return still(onSphere(QUERY, 0.13));
  if (share < 0.7) return still(onRing(QUERY, 0.24));
  if (share < 0.86) return still(onSphere(pickFrom(NEAREST), 0.06));
  return [...onSphere(QUERY, 0.02), ...onSphere(pickFrom(NEAREST), 0.02)];
}

const LAYERS = [4, 7, 7, 7, 3].map((size, layer, all) => Array.from({ length: size }, (_, index) => [
  (layer / (all.length - 1) - 0.5) * 2.5,
  (index - (size - 1) / 2) * 0.27,
  Math.sin(index * 1.7 + layer) * 0.28,
]));

function model(share) {
  if (share < 0.55) return still(onSphere(pickFrom(LAYERS.flat()), 0.075));
  const layer = Math.floor(Math.random() * (LAYERS.length - 1));
  return [...onSphere(pickFrom(LAYERS[layer]), 0.01), ...onSphere(pickFrom(LAYERS[layer + 1]), 0.01)];
}

export const FORMATIONS = { retrieval, agents: agentNetwork, model };
