import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Params, Router } from '@angular/router';
import { catchError, EMPTY, filter, fromEvent, merge, Subject, Subscription, switchMap, timer } from 'rxjs';
import { errorText } from '../../core/http-error';
import { dateText, serverText, texts } from '../../core/i18n/language';
import { UserNotification } from '../../core/models/notification.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { MENU } from '../menu';

// How often the bell asks for the number of unread messages.
export const BELL_INTERVAL_MS = 20_000;

const PAGE_SIZE = 20;

// The bell in the header. It lives in the main layout, so it starts after sign-in (and after the
// first password is changed) and stops at sign-out, together with the layout.
@Component({
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.css',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'closeWithKeyboard()',
  },
})
export class NotificationBell {
  private notificationService = inject(NotificationService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private bell = viewChild.required<ElementRef<HTMLButtonElement>>('bell');

  readonly t = texts;
  readonly serverText = serverText;

  unread = signal(0);
  badge = computed(() => (this.unread() > 99 ? '99+' : String(this.unread())));
  label = computed(() => texts().bell.label(this.unread()));

  isOpen = signal(false);
  items = signal<UserNotification[]>([]);
  totalCount = signal(0);
  loading = signal(false);
  errorMessage = signal('');
  hasMore = computed(() => this.items().length < this.totalCount());

  private hasCount = false;
  private askNow = new Subject<void>();
  private request?: Subscription;

  // The access token that the server refused. The bell never refreshes it, because a refresh counts as
  // use and the session would never end. It waits until the person does something that brings a new one.
  private refusedToken: string | null = null;

  constructor() {
    merge(timer(0, BELL_INTERVAL_MS), fromEvent(document, 'visibilitychange'), this.askNow)
      .pipe(
        filter(() => document.visibilityState === 'visible' && this.auth.accessToken !== this.refusedToken),
        // switchMap: after "mark as read" an older answer must not bring the old number back.
        switchMap(() => {
          const token = this.auth.accessToken;
          return this.notificationService.getUnreadCount().pipe(
            // Caught here and not outside: an error would end the timer.
            catchError((error: HttpErrorResponse) => {
              if (error.status === 401) this.refusedToken = token;
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((count) => {
        const changed = count !== this.unread();
        // A new message can be "Your job title has changed" or "You joined a team", and then the person has other pages now.
        // The first number is not news: the pages were loaded a moment ago.
        if (this.hasCount && count > this.unread()) this.auth.loadAccess(true).subscribe({ error: () => {} });
        this.hasCount = true;
        this.unread.set(count);
        if (changed && this.isOpen()) this.loadNewest();
      });
  }

  // "Today, 2:30 PM" is quicker to read than a date. The year shows only when it is another one.
  timeText(createdAt: string): string {
    const t = texts().bell;
    const date = new Date(createdAt);
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return `${t.today} ${dateText(createdAt, 'h:mm a')}`;
    if (date.toDateString() === yesterday.toDateString()) return `${t.yesterday} ${dateText(createdAt, 'h:mm a')}`;
    const day = date.getFullYear() === today.getFullYear() ? 'd MMM' : 'd MMM y';
    return `${dateText(createdAt, day)}${t.comma} ${dateText(createdAt, 'h:mm a')}`;
  }

  toggle(): void {
    if (this.isOpen()) return this.close();

    this.isOpen.set(true);
    this.items.set([]); // a minute ago is old, and after a change of person it is somebody else's
    this.totalCount.set(0);
    this.load();
    this.askNow.next(); // the number and the list are from the same moment
  }

  close(): void {
    this.isOpen.set(false);
    this.request?.unsubscribe();
    this.loading.set(false);
  }

  closeWithKeyboard(): void {
    if (!this.isOpen()) return;
    this.close();
    this.bell().nativeElement.focus();
  }

  // composedPath and not contains(): the clicked button may be gone from the page by now.
  onDocumentClick(event: Event): void {
    if (this.isOpen() && !event.composedPath().includes(this.host.nativeElement)) this.close();
  }

  // The first page, or the next older one after "Show older".
  load(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    const page = Math.floor(this.items().length / PAGE_SIZE) + 1;
    this.request = this.notificationService.getPage(page, PAGE_SIZE).subscribe({
      next: (result) => {
        this.show(result.items, result.totalCount);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  // The number changed while the list is open. The person did not ask, so an error stays quiet:
  // the list they see is still right, only not new.
  private loadNewest(): void {
    if (this.loading()) return; // that answer is new enough

    this.request?.unsubscribe();
    this.request = this.notificationService.getPage(1, PAGE_SIZE, true).subscribe({
      next: (result) => this.show(result.items, result.totalCount),
      error: () => {},
    });
  }

  // Adds rows to the list. A new message moves the pages of the server by one, so a row can come twice.
  private show(rows: UserNotification[], totalCount: number): void {
    const byId = new Map([...this.items(), ...rows].map((item) => [item.id, item]));
    this.items.set([...byId.values()].sort((a, b) => b.id - a.id)); // the id only goes up: the newest first
    this.totalCount.set(totalCount);
  }

  // Marks it as read, and opens its page when it has one. The page does not wait for the answer.
  open(item: UserNotification): void {
    if (!item.readAt) {
      this.notificationService
        .markRead(item.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: () => this.setRead(item.id), error: () => {} }); // errorInterceptor shows the reason
    }

    const path = this.pathOf(item);
    if (!path) return;

    this.close();
    // Every message with one of these pages is about one team or one department, and that has its own page. It may be open already, so the navigation must also run for the same address.
    if ((item.pageKey === 'teams' || item.pageKey === 'work-domains') && item.recordId) {
      this.router.navigate([path, item.recordId], { onSameUrlNavigation: 'reload' });
      return;
    }
    this.router.navigate([path], { queryParams: this.recordOf(item) });
  }

  // Two messages are about the login of one employee, and the page Logins opens it.
  private recordOf(item: UserNotification): Params {
    if (item.type === 'NEEDS_LOGIN' && item.recordId) return { newLoginFor: item.recordId };
    if (item.type === 'LOGIN_STILL_DISABLED' && item.recordId) return { loginOf: item.recordId };
    return {};
  }

  // null: no page, a page that is not built yet, or one that this person can't open.
  pathOf(item: UserNotification): string | null {
    const page = MENU.find((entry) => entry.page === item.pageKey);
    return page && this.auth.can(page.page) ? page.path : null;
  }

  markAllRead(): void {
    this.notificationService
      .markAllRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.setRead(), error: () => {} }); // errorInterceptor shows the reason
  }

  // Without an id: all of them.
  private setRead(id?: number): void {
    const readAt = new Date().toISOString();
    this.items.update((items) =>
      items.map((item) => (!item.readAt && (id === undefined || item.id === id) ? { ...item, readAt } : item)),
    );
    this.unread.update((count) => (id === undefined ? 0 : Math.max(0, count - 1)));
    this.askNow.next(); // the server knows the real number
  }
}

/*
   every 20 seconds ─┐
   the tab is seen ──┼──▶ unread-count (never refreshes) ──▶ number ── changed and open? ──▶ newest page
   after a change ───┘            │ 401
                                  ▼
                 waits for a new access token, from something that the person does
*/
