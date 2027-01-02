import { effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { Texts } from './en';
import { texts } from './language';

type TitleKey = keyof Texts['titles'];

// In a route: title: titleOf('companies'). Only to let the compiler check the key.
export const titleOf = (key: TitleKey): string => key;

// The browser tab, also when the language changes while the page is open.
@Injectable({ providedIn: 'root' })
export class PageTitle extends TitleStrategy {
  private title = inject(Title);
  private key = signal<TitleKey | null>(null);

  constructor() {
    super();
    effect(() => {
      const key = this.key();
      this.title.setTitle(key ? `${texts().titles[key]} - ${texts().appName}` : texts().appName);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set((this.buildTitle(snapshot) as TitleKey) ?? null);
  }
}
