import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API } from '../api/api-endpoints';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth-interceptor';

const session = (accessToken: string) => ({
  accessToken,
  accessTokenExpiresAtUtc: new Date(Date.now() + 3_600_000).toISOString(),
  refreshToken: 'refresh',
  refreshTokenExpiresAtUtc: '',
  user: { userId: '1', userName: 'sara', roles: ['Employee'] },
});

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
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

    auth.login({ userName: 'sara', password: 'x' }).subscribe();
    server.expectOne(API.auth.login).flush(session('old'));
  });

  afterEach(() => server.verify());

  it('refreshes once on 401 and resends the request with the new token', () => {
    let result: unknown;
    http.get('/data').subscribe((value) => (result = value));

    server.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    server.expectOne(API.auth.refresh).flush(session('new'));

    const retry = server.expectOne('/data');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush('ok');
    expect(result).toBe('ok');
  });

  it('keeps the user signed in when the resent request fails for another reason', () => {
    let status = 0;
    http.get('/data').subscribe({ error: (error) => (status = error.status) });

    server.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    server.expectOne(API.auth.refresh).flush(session('new'));
    server.expectOne('/data').flush(null, { status: 409, statusText: 'Conflict' });

    expect(status).toBe(409);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('signs the user out when the refresh fails', () => {
    http.get('/data').subscribe({ error: () => {} });

    server.expectOne('/data').flush(null, { status: 401, statusText: 'Unauthorized' });
    server.expectOne(API.auth.refresh).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isLoggedIn()).toBe(false);
  });
});
