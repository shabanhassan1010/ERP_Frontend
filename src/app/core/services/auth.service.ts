import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap, throwError, timer } from 'rxjs';
import { API } from '../api/api-endpoints';
import { inBackground } from '../interceptors/background';
import { ApiResponse } from '../models/api-response.model';
import { ChangePasswordRequest, LoginRequest, LoginResponse, MyAccess, PageKey } from '../models/auth.model';
import { errorText } from '../http-error';
import { readToken } from '../token';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toast = inject(ToastService);

  // In memory only, never in localStorage: a script on the page could read it there.
  // After a page reload it is empty, and restore() gets a new one with the cookie.
  private session = signal<LoginResponse | null>(null);

  isLoggedIn = computed(() => this.session() !== null);
  mustChangePassword = computed(() => this.session()?.mustChangePassword ?? false);
  roles = computed(() => {
    const session = this.session();
    return session ? readToken(session.accessToken).role : [];
  });

  // null for a login without an employee. HR uses it to know their own row.
  employeeId = computed(() => {
    const session = this.session();
    return session ? readToken(session.accessToken).employeeId : null;
  });

  // Who is signed in and which pages they may open. Empty until authGuard has loaded it.
  private myAccess = signal<MyAccess | null>(null);
  access = this.myAccess.asReadonly();
  displayName = computed(() => this.myAccess()?.displayName ?? '');

  // Only HR changes companies, departments and job titles. The system admin reads them.
  // It draws or hides the buttons. The server checks every request again.
  canEditOrganisation = computed(() => this.myAccess()?.roles.includes('HrAdmin') ?? false);

  // Only the system admin adds a department to the work domains. The other buttons there come with the row, as canEdit.
  canAddWorkDomains = computed(() => this.myAccess()?.roles.includes('SystemAdmin') ?? false);

  private refreshInFlight: Observable<LoginResponse> | null = null;

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  // True when less than one minute is left, so we refresh before the API rejects us.
  isAccessTokenExpiring(): boolean {
    const session = this.session();
    return !!session && new Date(session.accessTokenExpiresAt).getTime() - Date.now() < 60_000;
  }

  // Only to draw the screen. The server checks every request again.
  can(page: PageKey): boolean {
    return this.myAccess()?.pages.includes(page) ?? false;
  }

  // Not before the first password is changed: until then the server answers 403.
  // quietly: the person did not ask for it, so there is no toast and no refresh, and the old menu stays on an error.
  loadAccess(quietly = false): Observable<MyAccess> {
    return this.http.get<ApiResponse<MyAccess>>(API.me.access, quietly ? inBackground() : {}).pipe(
      map((response) => response.data),
      tap((access) => this.myAccess.set(access)),
    );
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
    const hadAccess = this.myAccess() !== null;

    this.refreshInFlight ??= this.start(API.auth.refresh, null).pipe(
      // Two tabs can send the same cookie together, and the second one gets 401.
      // By now the first tab has put a new cookie in the browser, so try once more.
      catchError((error: HttpErrorResponse) =>
        error.status === 401
          ? timer(300).pipe(switchMap(() => this.start(API.auth.refresh, null)))
          : throwError(() => error),
      ),
      // An admin may have changed the roles, and that is why the old token was refused. So the menu asks again.
      // Tabs share the cookie: when somebody else signed in from another tab, start() has emptied the
      // old person's access. Then the menu is empty, and an error must not be quiet.
      tap(() => {
        if (hadAccess) this.loadAccess(this.myAccess() !== null).subscribe({ error: () => {} });
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  // Runs once, before the first page opens (app.config.ts). No session (401) is not an error here.
  // Anything else is: the person may still have a session, and would not know why sign-in opens.
  restore(): Observable<unknown> {
    return this.refresh().pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401) this.toast.error(errorText(error));
        return of(null);
      }),
    );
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
    this.myAccess.set(null);
    this.router.navigate(['/auth/login'], { queryParams: returnUrl ? { returnUrl } : undefined });
  }

  private start(url: string, body: unknown): Observable<LoginResponse> {
    return this.http.post<ApiResponse<LoginResponse>>(url, body).pipe(
      map((response) => response.data),
      tap((session) => {
        const before = this.session();
        const samePerson =
          before && readToken(before.accessToken).sub === readToken(session.accessToken).sub;
        if (!samePerson) this.myAccess.set(null);
        this.session.set(session);
      }),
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
                        ↓
   authGuard → loadAccess() → access signal → can(page), displayName → menu and pageGuard
*/
