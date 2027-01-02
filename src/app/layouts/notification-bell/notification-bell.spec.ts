import { Component } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API } from '../../core/api/api-endpoints';
import { authInterceptor } from '../../core/interceptors/auth-interceptor';
import { errorInterceptor } from '../../core/interceptors/error-interceptor';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { BELL_INTERVAL_MS, NotificationBell } from './notification-bell';

@Component({ template: '' })
class Page {}

const session = (name: string) => ({
  data: {
    accessToken: `h.${btoa(JSON.stringify({ sub: '1', role: [], name }))}.s`,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    mustChangePassword: false,
  },
});
const message = (id: number, more: object = {}) => ({
  id, type: 'NEW_EMPLOYEE', title: `Message ${id}`, body: null, pageKey: null, recordId: null,
  createdAt: '2026-12-29T10:00:00Z', readAt: null, ...more,
});
const list = (items: object[], totalCount = items.length) => ({ data: { items, totalCount, page: 1, pageSize: 20 } });

// With both real interceptors: that the bell never refreshes is the point.
const access = { userName: 'x', displayName: 'x', roles: [], pages: ['profile', 'users'] };

describe('the bell', () => {
  let server: HttpTestingController;
  let auth: AuthService;
  let fixture: ComponentFixture<NotificationBell>;
  let visibility: DocumentVisibilityState;

  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'users', component: Page }, { path: 'profile', component: Page }]),
        provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.login({ userNameOrEmail: 'x', password: 'x' }).subscribe();
    server.expectOne(API.auth.login).flush(session('first'));
    auth.loadAccess().subscribe();
    server.expectOne(API.me.access).flush({ data: access });
    fixture = TestBed.createComponent(NotificationBell);
    fixture.detectChanges();
    vi.advanceTimersByTime(0);
  });

  afterEach(() => {
    server.match(API.me.access); // a new message asks for the pages again: it has its own test
    server.verify();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const root = () => fixture.nativeElement as HTMLElement;
  const bell = () => root().querySelector<HTMLButtonElement>('.bell')!;
  const badge = () => root().querySelector('.badge')?.textContent;
  const rows = () => [...root().querySelectorAll<HTMLButtonElement>('.message')];
  const press = (name: string) => {
    [...root().querySelectorAll('button')].find((b) => b.textContent!.trim() === name)!.click();
    fixture.detectChanges();
  };
  const click = (element: HTMLElement) => {
    element.click();
    fixture.detectChanges();
  };
  const count = (n: number) => {
    server.expectOne(API.me.unreadNotifications).flush({ data: n });
    fixture.detectChanges();
  };
  const refuse = (url: string) => server.expectOne(url).flush(null, { status: 401, statusText: 'x' });
  const page = () => server.expectOne((r) => r.url === API.me.notifications);
  const open = (n: number, answer: object) => {
    count(n);
    click(bell());
    page().flush(answer);
    count(n);
  };

  it('asks at once and then every 20 seconds, and shows the number', () => {
    count(0);
    expect(badge()).toBeUndefined();
    vi.advanceTimersByTime(BELL_INTERVAL_MS - 1);
    server.expectNone(API.me.unreadNotifications);
    vi.advanceTimersByTime(1);
    count(120);
    expect(badge()).toBe('99+');
    expect(bell().getAttribute('aria-label')).toBe('Notifications, 120 not read');
  });

  it('asks for the pages again when a new message comes, because the job title may have changed', () => {
    count(1); // the first number is not news
    server.expectNone(API.me.access);
    vi.advanceTimersByTime(BELL_INTERVAL_MS);
    count(2);
    server.expectOne(API.me.access).flush({ data: { ...access, pages: ['profile', 'dashboard'] } });
    expect(auth.can('dashboard')).toBe(true);
    vi.advanceTimersByTime(BELL_INTERVAL_MS);
    count(1); // read in another tab
    server.expectNone(API.me.access);
  });

  it('stops while the tab is hidden, and asks at once when it is seen again', () => {
    count(1);
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(3 * BELL_INTERVAL_MS);
    server.expectNone(API.me.unreadNotifications);
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    count(2);
    expect(badge()).toBe('2');
  });

  it('never refreshes after a 401: it waits for a new token, and then goes on', () => {
    refuse(API.me.unreadNotifications);
    vi.advanceTimersByTime(5 * BELL_INTERVAL_MS); // server.verify() proves: no refresh, no other try
    server.expectNone(API.me.unreadNotifications);
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);

    auth.refresh().subscribe(); // the person did something
    server.expectOne(API.auth.refresh).flush(session('second'));
    server.expectOne(API.me.access).flush({ data: access }); // the menu follows a refresh
    vi.advanceTimersByTime(BELL_INTERVAL_MS);
    count(3);
    expect(badge()).toBe('3');
  });

  it('goes on after a server error, without a toast', () => {
    server.expectOne(API.me.unreadNotifications).flush(null, { status: 500, statusText: 'x' });
    expect(TestBed.inject(ToastService).toasts()).toEqual([]);
    vi.advanceTimersByTime(BELL_INTERVAL_MS);
    count(1);
  });

  it('stops when the layout is gone, at sign-out', () => {
    count(0);
    fixture.destroy();
    vi.advanceTimersByTime(2 * BELL_INTERVAL_MS); // server.verify() proves there was no request
  });

  it('refreshes when the person opens the list: that is use', () => {
    count(1);
    click(bell());
    count(1);
    page().flush(null, { status: 401, statusText: 'x' });
    server.expectOne(API.auth.refresh).flush(session('second'));
    server.expectOne(API.me.access).flush({ data: access }); // the menu follows a refresh
    page().flush(list([message(1)]));
    fixture.detectChanges();
    expect(rows().length).toBe(1);
  });

  it('marks a message without a page as read, and stays open', () => {
    open(2, list([message(2), message(1)]));
    click(rows()[0]);
    server.expectOne(API.me.readNotification(2)).flush(null, { status: 204, statusText: 'x' });
    count(1);
    expect(rows()[0].classList).not.toContain('unread');
    expect(rows()[1].classList).toContain('unread');
    expect(badge()).toBe('1');

    click(rows()[0]); // read already: nothing is sent
  });

  it('opens "Create login" for the employee of NEEDS_LOGIN', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    open(1, list([message(1, { type: 'NEEDS_LOGIN', pageKey: 'users', recordId: 20 })]));
    click(rows()[0]);
    server.expectOne(API.me.readNotification(1)).flush(null, { status: 204, statusText: 'x' });
    count(0);
    expect(navigate).toHaveBeenCalledWith(['/users'], { queryParams: { newLoginFor: 20 } });
    expect(rows()).toEqual([]); // closed
  });

  it('opens the login of an employee who came back', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const read = { readAt: '2026-12-29T11:00:00Z' };
    open(0, list([message(1, { type: 'LOGIN_STILL_DISABLED', pageKey: 'users', recordId: 20, ...read })]));
    click(rows()[0]);
    expect(navigate).toHaveBeenCalledWith(['/users'], { queryParams: { loginOf: 20 } });
  });

  it.each(['KEY_PERSON_MISSING', 'KEY_PERSON_CHANGED', 'TEAM_MEMBER_ADDED'])('opens the team of %s, also when that page is open already', (type) => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(auth, 'can').mockReturnValue(true);
    const read = { readAt: '2026-12-29T11:00:00Z' };
    open(0, list([message(1, { type, pageKey: 'teams', recordId: 7, ...read })]));
    click(rows()[0]);
    expect(navigate).toHaveBeenCalledWith(['/teams', 7], { onSameUrlNavigation: 'reload' });
  });

  it.each(['DOMAIN_ROLE', 'SETUP_ADMIN_MISSING'])('opens the department of %s', (type) => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(auth, 'can').mockReturnValue(true);
    open(0, list([message(1, { type, pageKey: 'work-domains', recordId: 5, readAt: '2026-12-29T11:00:00Z' })]));
    click(rows()[0]);
    expect(navigate).toHaveBeenCalledWith(['/work-domains', 5], { onSameUrlNavigation: 'reload' });
  });

  it('opens the profile for a new position or manager, and nothing for NEW_REPORT', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const read = { readAt: '2026-12-29T11:00:00Z' };
    const items = [
      message(2, { type: 'NEW_REPORT', ...read }),
      message(1, { type: 'POSITION_CHANGED', pageKey: 'profile', recordId: 20, ...read }),
    ];
    open(0, list(items));
    click(rows()[0]);
    expect(navigate).not.toHaveBeenCalled();
    click(rows()[1]);
    expect(navigate).toHaveBeenCalledWith(['/profile'], { queryParams: {} });
  });

  it('opens nothing for a page that is not built or not theirs', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    const read = { readAt: '2026-12-29T11:00:00Z' };
    open(0, list([message(2, { pageKey: 'tickets', ...read }), message(1, { pageKey: 'people', ...read })]));
    rows().forEach(click);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('marks all as read, and keeps them in the list', () => {
    open(2, list([message(2), message(1)]));
    press('Mark all as read');
    server.expectOne(API.me.readAllNotifications).flush(null, { status: 204, statusText: 'x' });
    count(0);
    expect(rows().length).toBe(2);
    expect(root().querySelector('.unread')).toBeNull();
    expect(badge()).toBeUndefined();
  });

  it('puts a new message on top while the list is open, and does not repeat a row after "Show older"', () => {
    const first = Array.from({ length: 20 }, (_, i) => message(25 - i)); // 25 to 6
    open(25, list(first, 25));

    vi.advanceTimersByTime(BELL_INTERVAL_MS);
    count(26);
    page().flush(list([message(26), ...first.slice(0, 19)], 26));
    fixture.detectChanges();
    expect(rows()[0].textContent).toContain('Message 26');

    press('Show older');
    const older = page();
    expect(older.request.params.get('page')).toBe('2');
    older.flush(list([6, 5, 4, 3, 2, 1].map((id) => message(id)), 26)); // 6 comes a second time
    fixture.detectChanges();
    expect(rows().length).toBe(26);
    expect(root().textContent).not.toContain('Show older');
  });

  it('closes on Escape and on a click outside, and says when the list could not be loaded', () => {
    count(0);
    click(bell());
    count(0);
    page().flush({ message: 'The database is not available.' }, { status: 500, statusText: 'x' });
    fixture.detectChanges();
    expect(root().querySelector('[role=alert]')!.textContent).toContain('The database is not available.');
    press('Try again');
    page().flush(list([]));
    fixture.detectChanges();
    expect(root().textContent).toContain('No notifications yet');

    root().querySelector('h2')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(bell().getAttribute('aria-expanded')).toBe('false');

    click(bell());
    page().flush(list([]));
    count(0);
    document.body.click();
    fixture.detectChanges();
    expect(bell().getAttribute('aria-expanded')).toBe('false');
  });
});
