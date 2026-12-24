import { startHero, startMenu } from '../shared/page.js';
import { startBorsa } from './borsa.js';
import { FORMATIONS } from './formations.js';
import { startHakeem } from './hakeem.js';
import { startReader } from './reader.js';

const ATTACK_COUNT = 16;

document.querySelectorAll('.cells').forEach(row => {
  row.append(...Array.from({ length: ATTACK_COUNT }, () => document.createElement('i')));
});
startMenu();
startHero(FORMATIONS);
startBorsa();
startReader();
startHakeem();
