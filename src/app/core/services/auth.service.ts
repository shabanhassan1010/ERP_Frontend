import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, Observable, shareReplay, tap } from 'rxjs';
import { API } from '../api/api-endpoints';
import { AuthResponse, CurrentUser, LoginRequest } from '../models/auth.model';
import { WorkDomainService } from './work-domain.service';

// 'erp.' prefix: the asset frontend uses 'ams.'. Both run on localhost:4200 during
// development, so sharing the same keys would mix the two sessions.
const ACCESS_TOKEN_KEY = 'erp.accessToken';
const REFRESH_TOKEN_KEY = 'erp.refreshToken';
const ACCESS_EXPIRES_KEY = 'erp.accessTokenExpiresAt';
const USER_KEY = 'erp.user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private workDomains = inject(WorkDomainService);

  // Private writable signal + read-only view: only this service can change the user.
  private user = signal<CurrentUser | null>(this.readStoredUser());
  readonly currentUser = this.user.asReadonly();

  isLoggedIn = computed(() => this.user() !== null);
  isAdmin = computed(() => this.user()?.roles?.includes('SystemAdmin') ?? false);
  displayName = computed(() => this.user()?.name ?? '');

  private refreshInFlight: Observable<AuthResponse> | null = null;

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  // True when less than one minute is left, so we refresh before the API rejects us.
  isAccessTokenExpiring(): boolean {
    const expiresAt = localStorage.getItem(ACCESS_EXPIRES_KEY);
    if (!expiresAt) return false;

    return new Date(expiresAt).getTime() - Date.now() < 60_000;
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(API.auth.login, credentials)
      .pipe(tap((response) => this.storeSession(response)));
  }

  // The server's current view of the user (role or status may have changed since login).
  me(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(API.auth.me).pipe(tap((user) => this.user.set(user)));
  }

  // If five requests need a refresh at the same time, they all share ONE refresh call.
  // shareReplay(1) gives the same response to every subscriber.
  refresh(): Observable<AuthResponse> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

    this.refreshInFlight = this.http.post<AuthResponse>(API.auth.refresh, { refreshToken }).pipe(
      tap((response) => this.storeSession(response)),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );

    return this.refreshInFlight;
  }

  logout(): void {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (refreshToken) {
      // An HTTP observable does nothing until someone subscribes.
      // The user is signed out here even if the server call fails, so the error is ignored.
      this.http.post(API.auth.logout, { refreshToken }).subscribe({ error: () => {} });
    }

    this.forceSignOut();
  }

  forceSignOut(returnUrl?: string): void {
    this.clearSession();
    this.router.navigate(['/auth/login'], {
      queryParams: returnUrl ? { returnUrl } : undefined,
    });
  }

  private storeSession(response: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    localStorage.setItem(ACCESS_EXPIRES_KEY, response.accessTokenExpiresAtUtc);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.user.set(response.user);
  }

  private clearSession(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ACCESS_EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
    this.workDomains.clearCache();
  }

  private readStoredUser(): CurrentUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as CurrentUser;
    } catch {
      return null;
    }
  }
}

/*
                        AuthService
                             |
           ┌─────────────────┼─────────────────┐
           ↓                 ↓                 ↓
         login()          logout()         refresh()
           ↓                 ↓                 ↓
     storeSession()    clearSession()    storeSession()
           └─────────────────┼─────────────────┘
                             ↓
                 localStorage + user signal
                             ↓
              isLoggedIn / isAdmin / displayName
                   ↓            ↓
               authGuard    adminGuard
*/
