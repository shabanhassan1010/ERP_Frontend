import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap, throwError, timer } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { ChangePasswordRequest, LoginRequest, LoginResponse } from '../models/auth.model';
import { readToken } from '../token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  // In memory only, never in localStorage: a script on the page could read it there.
  // After a page reload it is empty, and restore() gets a new one with the cookie.
  private session = signal<LoginResponse | null>(null);

  isLoggedIn = computed(() => this.session() !== null);
  mustChangePassword = computed(() => this.session()?.mustChangePassword ?? false);
  roles = computed(() => {
    const session = this.session();
    return session ? readToken(session.accessToken).role : [];
  });

  private refreshInFlight: Observable<LoginResponse> | null = null;

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  // True when less than one minute is left, so we refresh before the API rejects us.
  isAccessTokenExpiring(): boolean {
    const session = this.session();
    return !!session && new Date(session.accessTokenExpiresAt).getTime() - Date.now() < 60_000;
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.start(API.auth.login, request);
  }

  // The old tokens stop with the old password. The answer has new ones, so this device continues.
  changePassword(request: ChangePasswordRequest): Observable<LoginResponse> {
    return this.start(API.auth.changePassword, request);
  }

  // The browser adds the cookie by itself, so there is no body.
  // If five requests need a refresh at the same time, they all share ONE call.
  refresh(): Observable<LoginResponse> {
    this.refreshInFlight ??= this.start(API.auth.refresh, null).pipe(
      // Two tabs can send the same cookie together, and the second one gets 401.
      // By now the first tab has put a new cookie in the browser, so try once more.
      catchError((error: HttpErrorResponse) =>
        error.status === 401
          ? timer(300).pipe(switchMap(() => this.start(API.auth.refresh, null)))
          : throwError(() => error),
      ),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  // Runs once, before the first page opens (app.config.ts). No session is not an error here.
  restore(): Observable<unknown> {
    return this.refresh().pipe(catchError(() => of(null)));
  }

  // Leaves only when the server has ended the session. If it can't be reached, the cookie
  // still works, so saying "signed out" would be wrong. errorInterceptor shows the reason.
  logout(): void {
    this.http.post(API.auth.logout, null).subscribe({
      next: () => this.forceSignOut(),
      error: () => {},
    });
  }

  forceSignOut(returnUrl?: string): void {
    this.session.set(null);
    this.router.navigate(['/auth/login'], { queryParams: returnUrl ? { returnUrl } : undefined });
  }

  private start(url: string, body: unknown): Observable<LoginResponse> {
    return this.http.post<ApiResponse<LoginResponse>>(url, body).pipe(
      map((response) => response.data),
      tap((session) => this.session.set(session)),
    );
  }
}

/*
     login()   changePassword()   refresh()  ◀── restore() when the page opens
        └───────────────┼───────────────┘
                        ↓
          access token → session signal (memory)
          refresh token → cookie erp_refresh (the browser only)
                        ↓
   isLoggedIn / mustChangePassword / roles → guards and pages
*/
