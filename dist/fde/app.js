const ATTACK_COUNT = 16;
const TITLES = {
  en: 'Mahmoud Abdelhamid | Forward Deployed Engineer',
  ar: 'محمود عبد الحميد | مهندس ذكاء اصطناعي لدى العملاء',
};

const root = document.documentElement;
const byId = id => document.getElementById(id);
const translated = [...document.querySelectorAll('[data-ar]')];
translated.forEach(element => { element.dataset.en = element.textContent; });

// Storage access throws when the browser blocks site data; preferences are optional.
function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function savePreference(key, choice) {
  try { localStorage.setItem(key, choice); } catch { /* the choice still applies to this visit */ }
}

function labelThemeButton() {
  const goesTo = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const labels = { en: { light: 'Light mode', dark: 'Dark mode' }, ar: { light: 'وضع فاتح', dark: 'وضع داكن' } };
  byId('theme').textContent = labels[root.lang][goesTo];
}

function applyLanguage(language) {
  root.lang = language;
  root.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = TITLES[language];
  translated.forEach(element => { element.textContent = element.dataset[language]; });
  byId('language').textContent = language === 'ar' ? 'English' : 'العربية';
  byId('language').lang = language === 'ar' ? 'en' : 'ar';
  labelThemeButton();
}

function setMenuOpen(open) {
  byId('nav').classList.toggle('open', open);
  byId('menu').setAttribute('aria-expanded', String(open));
}

function playRace() {
  const race = byId('race');
  race.classList.remove('playing');
  void race.offsetWidth; // forces a reflow so the animation restarts
  race.classList.add('playing');
}

document.querySelectorAll('.cells').forEach(row => {
  row.append(...Array.from({ length: ATTACK_COUNT }, () => document.createElement('i')));
});

if (!root.dataset.theme) {
  root.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
applyLanguage(readPreference('portfolio-lang') === 'ar' ? 'ar' : 'en');
playRace();

byId('language').addEventListener('click', () => {
  const language = root.lang === 'ar' ? 'en' : 'ar';
  savePreference('portfolio-lang', language);
  applyLanguage(language);
});
byId('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  savePreference('portfolio-theme', root.dataset.theme);
  labelThemeButton();
});
byId('menu').addEventListener('click', () => setMenuOpen(!byId('nav').classList.contains('open')));
byId('nav').addEventListener('click', event => { if (event.target.closest('a')) setMenuOpen(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && byId('nav').classList.contains('open')) {
    setMenuOpen(false);
    byId('menu').focus();
  }
});
byId('replay').addEventListener('click', playRace);
