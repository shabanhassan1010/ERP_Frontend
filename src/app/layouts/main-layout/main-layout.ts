import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, ElementRef, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { language, remember, texts } from '../../core/i18n/language';
import { AuthService } from '../../core/services/auth.service';
import { OpenFormService } from '../../core/services/open-form.service';
import { BrandMark } from '../brand-mark/brand-mark';
import { MENU, MenuPage } from '../menu';
import { DisplayOptions } from '../display-options/display-options';
import { NotificationBell } from '../notification-bell/notification-bell';

// Below this there is no room for a menu beside the page. main-layout.css has the same number.
const WIDE = '(min-width: 901px)';

function wasClosed(): boolean {
  try {
    return localStorage.getItem('menu') === 'closed';
  } catch {
    return false;
  }
}

// The frame of every signed-in page. The menu has three shapes:
// open beside the page, closed to icons with small names, and on a small screen over the page.
@Component({
  selector: 'app-main-layout',
  imports: [BrandMark, NgTemplateOutlet, DisplayOptions, NotificationBell, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrls: ['./main-layout.css', './menu.css'],
  host: {
    '[class.narrow]': 'isNarrow()',
    '(document:click)': 'clickAnywhere($event)',
    '(keydown.escape)': 'escape()',
  },
})
export class MainLayout {
  readonly t = texts;
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly openForm = inject(OpenFormService);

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

  // Where the person is, in the bar at the top: the page of the menu, and its list when it has one.
  place = computed(() => {
    const item = MENU.find((one) => this.url().startsWith(one.path));
    const list = item?.lists?.find((one) => this.url().startsWith(one.path));
    return item ? [texts().menu[item.page], ...(list ? [texts().titles[list.title]] : [])] : [];
  });

  initial = computed(() => [...this.displayName().trim()][0]?.toUpperCase() ?? '');

  // The page whose lists are open in the menu. It follows the address, and a click can change it until the next page.
  openPage = linkedSignal<string, MenuPage | null>({ source: this.url, computation: () => this.pageWithLists() });

  isClosed = signal(wasClosed()); // what the person chose; the browser remembers it
  isWide = signal(true);
  isNarrow = computed(() => this.isClosed() && this.isWide());
  arrowTurned = computed(() => this.isClosed() !== (language() === 'ar')); // it points to where the menu goes
  isOver = linkedSignal({ source: this.url, computation: () => false }); // on a small screen: the menu lies over the page

  // The page whose lists are beside the closed menu, and where its button is.
  beside = linkedSignal<string, MenuPage | null>({ source: this.url, computation: () => null });
  buttonTop = signal(0);

  shownPage = computed(() => (this.isNarrow() ? this.beside() : this.openPage()));

  private menuButton = viewChild<ElementRef<HTMLElement>>('menuButton');
  private element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private isPointing = false;

  constructor() {
    const wide = globalThis.matchMedia?.(WIDE); // the tests have none
    if (!wide) return;
    const follow = () => {
      this.isWide.set(wide.matches);
      this.isOver.set(false);
      this.beside.set(null);
    };
    follow();
    wide.addEventListener('change', follow);
    inject(DestroyRef).onDestroy(() => wide.removeEventListener('change', follow));
  }

  changeMenu(): void {
    this.isClosed.update((closed) => !closed);
    this.beside.set(null);
    remember('menu', this.isClosed() ? 'closed' : 'open');
  }

  toggle(page: MenuPage, event: Event): void {
    if (!this.isNarrow()) {
      this.openPage.update((open) => (open === page ? null : page));
    } else if (this.isPointing) {
      this.showBeside(page, event.currentTarget as HTMLElement); // the mouse opened them already
    } else {
      const isOpen = this.beside() === page;
      this.showBeside(isOpen ? null : page, event.currentTarget as HTMLElement);
    }
  }

  // A finger also sends this, just before its click, and the click would close the lists again.
  pointAt(event: PointerEvent, page: MenuPage | null): void {
    if (event.pointerType !== 'mouse' || !this.isNarrow()) return;
    this.isPointing = !!page;
    this.showBeside(page, event.currentTarget as HTMLElement);
  }

  private showBeside(page: MenuPage | null, from: HTMLElement): void {
    this.buttonTop.set(from.getBoundingClientRect().top);
    this.beside.set(page);
  }

  // The keyboard went on to the next page of the menu.
  leave(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !(event.currentTarget as HTMLElement).contains(next)) this.beside.set(null);
  }

  // A link can be the page that is open already, and then the address does not change. A form on it closes.
  afterClick(event: Event): void {
    const link = (event.target as HTMLElement).closest('a');
    if (!link) return;
    if (link.getAttribute('href') === this.url()) this.openForm.current()?.close();
    this.isOver.set(false);
    this.beside.set(null);
  }

  clickAnywhere(event: Event): void {
    if (this.beside() && !(event.target as HTMLElement).closest('.group')) this.beside.set(null);
  }

  // The keyboard goes back to the button that opened it, because what it was on is gone.
  escape(): void {
    if (this.isOver()) {
      this.isOver.set(false);
      this.menuButton()?.nativeElement.focus();
    } else if (this.beside()) {
      this.element.querySelector<HTMLElement>('.group button[aria-expanded=true]')?.focus();
      this.beside.set(null);
    }
  }

  signOut(): void {
    this.auth.logout();
  }
}
