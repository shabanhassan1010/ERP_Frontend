import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { texts } from '../../core/i18n/language';
import { AuthService } from '../../core/services/auth.service';
import { MENU, MenuPage } from '../menu';
import { DisplayOptions } from '../display-options/display-options';
import { NotificationBell } from '../notification-bell/notification-bell';

// The frame of every signed-in page.
@Component({
  selector: 'app-main-layout',
  imports: [DisplayOptions, NotificationBell, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  readonly t = texts;
  private auth = inject(AuthService);
  private router = inject(Router);

  displayName = this.auth.displayName;
  menu = computed(() => MENU.filter((item) => this.auth.can(item.page)));

  private url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  // The page of the menu that has the list on the screen. null: another page.
  pageWithLists = computed(
    () => MENU.find((item) => item.lists?.some((list) => this.url().startsWith(list.path)))?.page ?? null,
  );

  // The page whose lists are open in the menu. It follows the address, and a click can change it until the next page.
  openPage = linkedSignal<string, MenuPage | null>({ source: this.url, computation: () => this.pageWithLists() });

  toggle(page: MenuPage): void {
    this.openPage.update((open) => (open === page ? null : page));
  }

  // On a phone the lists are a row that slides, and the open one can be outside it.
  showInRow(isActive: boolean, link: HTMLElement): void {
    if (isActive) link.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  signOut(): void {
    this.auth.logout();
  }
}
