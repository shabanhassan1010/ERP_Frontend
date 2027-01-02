import { formatDate, registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar-EG';
import { computed, signal } from '@angular/core';
import { ar } from './ar';
import { en, Texts } from './en';
import { inArabic, inEnglish } from './marks';
import { toArabic } from './server-ar';

registerLocaleData(localeAr); // the names of the months

export type Language = 'en' | 'ar';

// Not a service: errorText() and the models also need the words, and they have no inject().
const page = document.documentElement;
const current = signal<Language>(page.lang === 'ar' ? 'ar' : 'en'); // chosen by the script in index.html

export const language = current.asReadonly();

// All words of the chosen language. In a component: `readonly t = texts;`, and in its template {{ t().common.cancel }}.
export const texts = computed<Texts>(() => (current() === 'ar' ? ar : en));

// The whole page changes at once, without a reload, so nothing that was typed is lost.
export function setLanguage(language: Language): void {
  current.set(language);
  page.lang = language;
  page.dir = language === 'ar' ? 'rtl' : 'ltr';
  remember('language', language);
}

// The name in the language of the screen. The Arabic one is optional, so the English one is always the answer without it.
// Most names inside another row, such as the department of an employee, come from the server only in English.
export function nameOf(row: { nameEn: string; nameAr?: string | null }): string {
  return (current() === 'ar' && row.nameAr) || row.nameEn;
}

// 'Omar, ALX-IT-001', also in an <option>.
export function personText(person: { nameEn: string; employeeCode: string }): string {
  const mark = current() === 'ar' ? inArabic : inEnglish;
  return mark(person.nameEn) + texts().comma + mark(person.employeeCode);
}

// A message that the server wrote. It writes only English today, see server-ar.ts.
export function serverText(message: string): string {
  return current() === 'ar' ? toArabic(message) : message;
}

// '30 Dec 2026' or '30 ديسمبر 2026'
export function dateText(date: string | null | undefined, format = 'd MMM y'): string {
  return date ? formatDate(date, format, texts().locale) : '';
}

// The browser can forbid it, and then the choice lasts until the page closes.
export function remember(key: 'language' | 'theme' | 'menu', value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

/*
   index.html, before the first paint ──▶ <html lang dir data-theme>
                                                │
   the button العربية / English ──▶ setLanguage ──▶ language ──▶ texts, nameOf, serverText, dateText ──▶ every page
*/
