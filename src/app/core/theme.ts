import { signal } from '@angular/core';
import { remember } from './i18n/language';

export type Theme = 'light' | 'dark';

const page = document.documentElement;
const current = signal<Theme>(page.dataset['theme'] === 'dark' ? 'dark' : 'light'); // chosen by the script in index.html

export const theme = current.asReadonly();

// The colours themselves are in styles.css, under :root[data-theme='dark'].
export function setTheme(theme: Theme): void {
  current.set(theme);
  page.dataset['theme'] = theme;
  remember('theme', theme);
}
