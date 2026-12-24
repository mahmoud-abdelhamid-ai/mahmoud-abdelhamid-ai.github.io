import { startHero, startMenu } from '../shared/page.js';
import { startAsk } from './ask.js';
import { startEvaluation } from './evaluation.js';
import { FORMATIONS } from './formations.js';
import { startTrace } from './trace.js';

startMenu();
startHero(FORMATIONS);
startAsk();
startTrace();
startEvaluation();
