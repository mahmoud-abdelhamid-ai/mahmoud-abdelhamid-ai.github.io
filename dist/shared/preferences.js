const root = document.documentElement;
const THEME_LABELS = {
  dark: { en: 'Switch to light mode', ar: 'التبديل إلى الوضع الفاتح' },
  light: { en: 'Switch to dark mode', ar: 'التبديل إلى الوضع الداكن' },
};
const translated = [...document.querySelectorAll('[data-ar]')];
const themeButton = document.getElementById('theme');
const languageButton = document.getElementById('language');

export const pick = pair => pair[root.lang];
export const isRtl = () => root.dir === 'rtl';
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Storage access throws when the browser blocks site data; preferences are optional.
function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function savePreference(key, choice) {
  try { localStorage.setItem(key, choice); } catch { /* the choice still applies to this visit */ }
}

function labelThemeButton() {
  themeButton.setAttribute('aria-label', pick(THEME_LABELS[root.dataset.theme]));
}

function applyLanguage(language) {
  root.lang = language;
  root.dir = language === 'ar' ? 'rtl' : 'ltr';
  translated.forEach(element => { element.textContent = element.dataset[language]; });
  languageButton.textContent = language === 'ar' ? 'English' : 'العربية';
  languageButton.lang = language === 'ar' ? 'en' : 'ar';
  labelThemeButton();
}

translated.forEach(element => { element.dataset.en = element.textContent; });
applyLanguage(readPreference('portfolio-lang') === 'ar' ? 'ar' : 'en');

languageButton.addEventListener('click', () => {
  const language = root.lang === 'ar' ? 'en' : 'ar';
  savePreference('portfolio-lang', language);
  applyLanguage(language);
  document.dispatchEvent(new Event('languagechange'));
});
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  savePreference('portfolio-theme', root.dataset.theme);
  labelThemeButton();
  document.dispatchEvent(new Event('themechange'));
});
