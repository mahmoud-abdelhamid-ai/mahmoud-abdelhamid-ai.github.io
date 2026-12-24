import { ParticleField } from './field.js';
import { reducedMotion } from './preferences.js';

const TOUR_SECONDS = 4.5;

export function startMenu() {
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const setOpen = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
    setOpen(false);
    menu.focus();
  });
}

export function startHero(formations) {
  const hero = document.getElementById('hero');
  const field = new ParticleField(document.getElementById('field'), formations);
  const buttons = [...hero.querySelectorAll('.systems button')];
  const show = selected => {
    hero.dataset.accent = selected.dataset.accent;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    field.show(selected.dataset.system);
  };

  // One pass over the systems, ending on the first, so visitors see they can switch.
  const tour = [...buttons.slice(1), buttons[0]];
  const timer = setInterval(() => {
    show(tour.shift());
    if (!tour.length) clearInterval(timer);
  }, TOUR_SECONDS * 1000);
  if (reducedMotion.matches) clearInterval(timer);

  buttons.forEach(button => button.addEventListener('click', () => {
    clearInterval(timer);
    show(button);
  }));
  document.addEventListener('themechange', () => field.syncTheme());
  document.addEventListener('languagechange', () => field.syncTheme());
  show(buttons[0]);
}
