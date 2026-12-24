import { agentNetwork, inDisc, onCube, onPage, onRing, still } from '../shared/shapes.js';

const analysisBlock = index => [0.55 + (index % 3) * 0.33, 0.68 - Math.floor(index / 3) * 0.34, 0];

function lending(share) {
  if (share < 0.45) {
    const page = Math.floor((share / 0.45) * 4);
    return still(onPage([-1.05 + page * 0.09, page * 0.05 - 0.08, 0.5 - page * 0.32], 0.85, 1.15));
  }
  const block = analysisBlock(Math.floor(Math.random() * 15));
  if (share < 0.82) return still(onCube(block, 0.09));
  return [...onPage([-0.95, 0, 0.1], 0.6, 1), ...onCube(block, 0.05)];
}

function insurance(share) {
  if (share < 0.18) return still(onRing([-0.65, 0, 0], 0.72));
  if (share < 0.35) return still(onRing([0.05, 0, 0], 0.54));
  if (share < 0.5) return still(onRing([0.7, 0, 0], 0.36));
  return [...inDisc([-1.7, 0, 0], 0.85), ...inDisc([1.7, 0, 0], 0.05)];
}

export const FORMATIONS = { brokerage: agentNetwork, lending, insurance };
