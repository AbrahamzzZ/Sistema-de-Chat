import { els } from './dom.js';

const STORAGE_KEY = 'chatTheme';

function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
}

function updateButtonTitle() {
    if (els.themeToggle) {
        els.themeToggle.title = isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    }
}

function applyTheme(theme) {
    const root = document.documentElement;

    root.classList.add('theme-transition');
    setTimeout(() => root.classList.remove('theme-transition'), 350);

    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');

    updateButtonTitle();
}

export function initTheme() {
    updateButtonTitle();

    els.themeToggle?.addEventListener('click', () => {
        const next = isDark() ? 'light' : 'dark';
        localStorage.setItem(STORAGE_KEY, next);
        applyTheme(next);
    });

    window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => {
        if (!localStorage.getItem(STORAGE_KEY)) applyTheme(e.matches ? 'dark' : 'light');
    });
}
