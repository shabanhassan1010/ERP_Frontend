import { Component } from '@angular/core';
import { language, setLanguage, texts } from '../../core/i18n/language';
import { setTheme, theme } from '../../core/theme';

// The language and the dark mode. In the header, and above the sign-in form for who can't read the page yet.
// The browser remembers both: the backend has no place for them yet.
@Component({
  selector: 'app-display-options',
  template: `
    <button type="button" [lang]="other()" (click)="changeLanguage()">{{ t().display.otherLanguage }}</button>
    <button type="button" class="icon" [attr.aria-label]="t().display.darkMode" [title]="t().display.darkMode"
            [attr.aria-pressed]="theme() === 'dark'" (click)="changeTheme()">
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        @if (theme() === 'dark') {
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
        } @else {
          <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z" />
        }
      </svg>
    </button>
  `,
  styleUrl: './display-options.css',
})
export class DisplayOptions {
  readonly t = texts;
  readonly theme = theme;

  other = () => (language() === 'ar' ? 'en' : 'ar') as 'en' | 'ar';

  changeLanguage(): void {
    setLanguage(this.other());
  }

  changeTheme(): void {
    setTheme(theme() === 'dark' ? 'light' : 'dark');
  }
}
