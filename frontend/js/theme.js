const THEME_KEY = 'hm_theme';

function readTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'device'; } catch (_) { return 'device'; }
}

function writeTheme(v) {
  try { localStorage.setItem(THEME_KEY, v); } catch (_) { /* ignore */ }
}

function applyTheme(mode) {
  const doc = document.documentElement;
  if (mode === 'dark') {
    doc.setAttribute('data-theme', 'dark');
  } else if (mode === 'light') {
    doc.removeAttribute('data-theme');
  } else {
    // device: follow prefers-color-scheme
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (prefersDark) doc.setAttribute('data-theme', 'dark'); else doc.removeAttribute('data-theme');
  }
}

function initTheme() {
  const mode = readTheme();
  applyTheme(mode);
  // listen to system changes if device selected
  const mql = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (mql && typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', () => {
      if (readTheme() === 'device') applyTheme('device');
    });
  } else if (mql && typeof mql.addListener === 'function') {
    mql.addListener(() => { if (readTheme() === 'device') applyTheme('device'); });
  }
}

function setTheme(mode) {
  writeTheme(mode);
  applyTheme(mode);
}

export { initTheme, setTheme, readTheme };
