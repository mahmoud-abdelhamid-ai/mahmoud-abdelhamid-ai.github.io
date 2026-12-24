import { pick, reducedMotion } from './preferences.js';
import { addWire, routeWire } from './wires.js';

const PLAYBACK_SPEED = 6;
const STEP_MILLISECONDS = 620;
const SECONDS_UNIT = { en: 's', ar: 'ثانية' };
const STATES = ['live', 'done', 'bad'];

const pause = milliseconds => new Promise(resolve => { setTimeout(resolve, milliseconds); });

function setState(element, state) {
  element.classList.remove(...STATES);
  if (state) element.classList.add(state);
}

/**
 * Plays a list of steps over a diagram of nodes.
 * A step is { wire: [from, to], log: { en, ar }, tone }, where tone is 'good', 'bad' or absent.
 */
export class Flow {
  constructor(demo, wirePairs) {
    this.log = demo.querySelector('.log');
    this.clock = demo.querySelector('.clock');
    this.answer = demo.querySelector('.answer');
    this.nodes = new Map([...demo.querySelectorAll('[data-node]')].map(node => [node.dataset.node, node]));
    const svg = demo.querySelector('.wires');
    this.wires = new Map(wirePairs.map(pair => [pair.join('>'), { path: addWire(svg), pair }]));
    this.runId = 0;
    new ResizeObserver(() => this.route()).observe(svg);
  }

  route() {
    for (const { path, pair: [from, to] } of this.wires.values()) {
      routeWire(path, this.nodes.get(from), this.nodes.get(to));
    }
  }

  findWire(from, to) {
    return (this.wires.get(`${from}>${to}`) ?? this.wires.get(`${to}>${from}`)).path;
  }

  lock(isLocked) {
    this.nodes.forEach((node, name) => node.classList.toggle('locked', isLocked(name)));
  }

  reset() {
    this.runId += 1;
    clearInterval(this.ticker);
    this.log.replaceChildren();
    this.clock.textContent = '';
    this.answer.textContent = '';
    this.nodes.forEach(node => setState(node));
    this.wires.forEach(({ path }) => setState(path));
  }

  settle() {
    for (const element of [...this.nodes.values(), ...[...this.wires.values()].map(({ path }) => path)]) {
      if (element.classList.contains('live')) setState(element, 'done');
    }
  }

  enter({ wire, node, log, tone }) {
    this.settle();
    const target = this.nodes.get(node ?? wire[1]);
    const state = tone === 'bad' ? 'bad' : 'live';
    setState(target, state);
    if (wire) setState(this.findWire(...wire), state);
    const line = document.createElement('li');
    line.textContent = pick(log);
    line.dir = 'auto';
    if (tone) line.classList.add(tone);
    this.log.append(line);
    this.log.scrollTop = this.log.scrollHeight;
  }

  startClock(seconds, slow) {
    this.clock.classList.toggle('slow', slow);
    const started = performance.now();
    const show = elapsed => { this.clock.textContent = `${elapsed.toFixed(elapsed === seconds ? 0 : 1)} ${pick(SECONDS_UNIT)}`; };
    if (reducedMotion.matches) {
      show(seconds);
      return;
    }
    this.ticker = setInterval(() => {
      const elapsed = Math.min(seconds, ((performance.now() - started) / 1000) * PLAYBACK_SPEED);
      show(elapsed);
      if (elapsed === seconds) clearInterval(this.ticker);
    }, 50);
  }

  async run({ steps, outcome, seconds, slow = false }) {
    this.reset();
    const run = this.runId;
    if (seconds) this.startClock(seconds, slow);
    const stepLength = seconds ? (seconds * 1000) / PLAYBACK_SPEED / steps.length : STEP_MILLISECONDS;
    for (const step of steps) {
      this.enter(step);
      if (!reducedMotion.matches) await pause(stepLength);
      if (run !== this.runId) return;
    }
    this.settle();
    this.answer.textContent = pick(outcome);
  }
}

export function renderChoices(container, choices, { selected, onSelect }) {
  container.replaceChildren(...choices.map(choice => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = pick(choice.label);
    button.classList.toggle('attack', Boolean(choice.hostile));
    button.setAttribute('aria-pressed', String(choice === selected));
    button.addEventListener('click', () => {
      for (const sibling of container.children) sibling.setAttribute('aria-pressed', String(sibling === button));
      onSelect(choice);
    });
    return button;
  }));
}

export function whenFirstSeen(element, start) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    start();
  }, { threshold: 0.35 });
  observer.observe(element);
}
