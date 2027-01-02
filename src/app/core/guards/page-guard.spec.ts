import { Component } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from '../api/api-endpoints';
import { authInterceptor } from '../interceptors/auth-interceptor';
import { homeGuard } from '../../layouts/home-guard';
import { MainLayout } from '../../layouts/main-layout/main-layout';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth-guard';
import { pageGuard } from './page-guard';

@Component({ template: 'page' })
class Page {}

const session = (userId: string, mustChangePassword = false) => ({
  data: {
    accessToken: `h.${btoa(JSON.stringify({ sub: userId, role: [] }))}.s`,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    mustChangePassword,
  },
});
const access = (displayName: string, pages: string[], homePage = 'profile') => ({
  data: { userName: 'user', displayName, roles: [], pages, homePage },
});

// The real guards and the real main layout, with a small list of routes.
describe('pages of each person', () => {
  let server: HttpTestingController;
  let auth: AuthService;
  let router: Router;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: MainLayout,
            canActivate: [authGuard],
            children: [
              { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },
              { path: 'dashboard', component: Page, canActivate: [pageGuard('dashboard')] },
              { path: 'profile', component: Page },
              { path: 'users', component: Page, canActivate: [pageGuard('users')] },
            ],
          },
          { path: '**', component: Page },
        ]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    server.match(API.me.unreadNotifications); // the bell in the header asks by itself
    server.verify();
  });

  const signIn = (userId = '1', mustChangePassword = false) => {
    auth.login({ userNameOrEmail: 'user', password: 'x' }).subscribe();
    server.expectOne(API.auth.login).flush(session(userId, mustChangePassword));
  };

  // The guard waits for the server, so the answer is given while the navigation is open.
  const open = async (url: string, answer: object | null) => {
    const navigation = harness.navigateByUrl(url);
    await vi.waitFor(() => {
      const request = server.expectOne(API.me.access);
      if (answer) request.flush(answer);
      else request.flush(null, { status: 500, statusText: 'Error' });
    });
    await navigation;
    harness.detectChanges();
  };

  const side = () => harness.routeNativeElement!.querySelector('.side')!;
  const menu = () => [...side().querySelectorAll('nav a')].map((a) => a.textContent!.trim());

  it('opens a page that the person has', async () => {
    signIn();
    await open('/users', access('admin', ['profile', 'users']));
    expect(router.url).toBe('/users');
  });

  it('opens Forbidden for the address of a page that the person does not have', async () => {
    signIn();
    await open('/users', access('Nada', ['profile', 'tickets']));
    expect(router.url).toBe('/forbidden');
  });

  it('draws only built pages in the menu, ignores unknown keys, and shows the name', async () => {
    signIn();
    await open('/profile', access('Nada Ali', ['profile', 'tickets', 'a-later-page']));
    expect(menu()).toEqual(['Profile']);
    expect(side().textContent).toContain('Nada Ali');
  });

  it('opens the first page that the server chose, after a sign-in or a reload of /', async () => {
    signIn();
    await open('/', access('Yasser', ['profile', 'dashboard'], 'dashboard'));
    expect(router.url).toBe('/dashboard');
    expect(menu()).toEqual(['Dashboard', 'Profile']);
  });

  it.each(['profile', 'a-later-page'])('opens the profile when the first page is %s', async (homePage) => {
    signIn();
    await open('/', access('Nada', ['profile'], homePage));
    expect(router.url).toBe('/profile');
  });

  it('opens the profile when the server fails', async () => {
    signIn();
    const navigation = harness.navigateByUrl('/');
    // Twice: for "/", and then for the profile, because the first try brought nothing.
    for (let tries = 0; tries < 2; tries++)
      await vi.waitFor(() => server.expectOne(API.me.access).flush(null, { status: 500, statusText: 'Error' }));
    await navigation;
    expect(router.url).toBe('/profile');
  });

  it('asks once, not on every page', async () => {
    signIn();
    await open('/profile', access('admin', ['profile', 'users']));
    await harness.navigateByUrl('/users'); // server.verify() proves there was no second request
    expect(router.url).toBe('/users');
  });

  it('does not ask before the first password is changed', async () => {
    signIn('1', true);
    await harness.navigateByUrl('/profile');
    expect(router.url).toBe('/auth/change-password');
  });

  it('does not say "no access" when the server fails', async () => {
    signIn();
    await open('/users', null);
    expect(router.url).toBe('/users');
    expect(menu()).toEqual([]);
  });

  it('forgets the pages at sign out', async () => {
    signIn();
    await open('/profile', access('admin', ['profile', 'users']));
    auth.forceSignOut();
    expect(auth.can('users')).toBe(false);
    expect(auth.displayName()).toBe('');
  });

  it('keeps the menu on a refresh, and follows when another person signed in from another tab', async () => {
    signIn('1');
    await open('/profile', access('admin', ['profile', 'users']));

    auth.refresh().subscribe();
    server.expectOne(API.auth.refresh).flush(session('1'));
    expect(auth.can('users')).toBe(true); // still there while the menu asks again
    server.expectOne(API.me.access).flush(access('admin', ['profile', 'users']));

    auth.refresh().subscribe();
    server.expectOne(API.auth.refresh).flush(session('2'));
    expect(auth.can('users')).toBe(false);
    server.expectOne(API.me.access).flush(access('Nada', ['profile']));
    expect(auth.displayName()).toBe('Nada');
  });
});
