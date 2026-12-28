import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API } from '../api/api-endpoints';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth-interceptor';
import { inBackground } from './background';

// The answer of the API: the envelope, and a token whose middle part can be read.
const token = (name: string) => `${name}.${btoa(JSON.stringify({ sub: '1', role: ['Employee'] }))}.s`;
const session = (name: string, minutes = 15, mustChangePassword = false) => ({
  success: true,
  message: '',
  data: {
    accessToken: token(name),
    accessTokenExpiresAt: new Date(Date.now() + minutes * 60_000).toISOString(),
    mustChangePassword,
  },
});
const refused = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    vi.useRealTimers();
    server.verify();
  });

  const signIn = (minutes = 15) => {
    auth.login({ userNameOrEmail: 'sara', password: 'x' }).subscribe();
    server.expectOne(API.auth.login).flush(session('old', minutes));
  };

  it('refreshes on 401 and resends the request with the new token', () => {
    signIn();
    let result: unknown;
    http.get('/data').subscribe((value) => (result = value));

    server.expectOne('/data').flush(null, refused);
    const refresh = server.expectOne(API.auth.refresh);
    expect(refresh.request.body).toBeNull(); // the cookie is enough
    refresh.flush(session('new'));

    const retry = server.expectOne('/data');
    expect(retry.request.headers.get('Authorization')).toBe(`Bearer ${token('new')}`);
    retry.flush('ok');
    expect(result).toBe('ok');
  });

  it('shares one refresh between requests, before the token ends', () => {
    signIn(0.5);
    http.get('/a').subscribe();
    http.get('/b').subscribe();

    server.expectOne(API.auth.refresh).flush(session('new'));
    server.expectOne('/a').flush('ok');
    server.expectOne('/b').flush('ok');
  });

  it('tries the refresh once more on 401, because another tab may have been faster', () => {
    signIn(0.5);
    http.get('/data').subscribe();

    server.expectOne(API.auth.refresh).flush(null, refused);
    vi.advanceTimersByTime(300);
    server.expectOne(API.auth.refresh).flush(session('new'));
    server.expectOne('/data').flush('ok');
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('signs the person out when the second refresh is refused too', () => {
    signIn();
    http.get('/data').subscribe({ error: () => {} });

    server.expectOne('/data').flush(null, refused);
    server.expectOne(API.auth.refresh).flush(null, refused);
    vi.advanceTimersByTime(300);
    server.expectOne(API.auth.refresh).flush(null, refused);
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('keeps the person signed in when the server does not answer the refresh', () => {
    signIn(0.5);
    http.get('/data').subscribe({ error: () => {} });

    server.expectOne(API.auth.refresh).error(new ProgressEvent('error'));
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('keeps the person signed in when the resent request fails for another reason', () => {
    signIn();
    let status = 0;
    http.get('/data').subscribe({ error: (error) => (status = error.status) });

    server.expectOne('/data').flush(null, refused);
    server.expectOne(API.auth.refresh).flush(session('new'));
    server.expectOne('/data').flush(null, { status: 409, statusText: 'Conflict' });
    expect(status).toBe(409);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('never refreshes for a background request', () => {
    signIn(0.5);
    http.get('/bell', inBackground()).subscribe({ error: () => {} });

    server.expectOne('/bell').flush(null, refused); // server.verify() proves there was no refresh
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('opens the change password page when the server asks for it', () => {
    signIn();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    http.get('/data').subscribe({ error: () => {} });

    server
      .expectOne('/data')
      .flush({ success: false, message: '', code: 'PASSWORD_CHANGE_REQUIRED' }, { status: 403, statusText: 'Forbidden' });
    expect(navigate).toHaveBeenCalledWith(['/auth/change-password']);
  });
});
