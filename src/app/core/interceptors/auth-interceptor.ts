import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { BACKGROUND } from './background';

// These three work with the password or the cookie, not with the access token.
const WITHOUT_TOKEN = ['/auth/login', '/auth/refresh', '/auth/logout'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (WITHOUT_TOKEN.some((path) => req.url.endsWith(path))) return next(req);

  // A function, so the token is read at the moment of sending, after any refresh.
  const send = () => next(withToken(req, auth.accessToken));

  // The bell and similar: no refresh, no redirect. If the token has ended, it just fails quietly.
  if (req.context.get(BACKGROUND)) return send();

  // firstError: the 401 that brought us here, when there is one. It can have a message for the person.
  const refreshThenSend = (firstError?: HttpErrorResponse) =>
    auth.refresh().pipe(
      // BEFORE the retry on purpose: only a refused refresh signs the person out.
      // Status 0 or 500 is a server that does not answer, not the end of the session.
      catchError((refreshError: HttpErrorResponse) => {
        if (refreshError.status !== 401) return throwError(() => refreshError);

        auth.forceSignOut(pageToReturnTo(router.url));
        return throwError(() => firstError ?? refreshError);
      }),
      switchMap(send),
    );

  const answer = auth.isAccessTokenExpiring()
    ? refreshThenSend()
    : send().pipe(
        catchError((error: HttpErrorResponse) =>
          error.status === 401 ? refreshThenSend(error) : throwError(() => error),
        ),
      );

  return answer.pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 403) {
        const mustChange = error.error?.code === 'PASSWORD_CHANGE_REQUIRED';
        // The person has lost this page while it was open, so the menu must lose it too.
        if (!error.error?.code && auth.access()) auth.loadAccess(true).subscribe({ error: () => {} });
        router.navigate([mustChange ? '/auth/change-password' : '/forbidden']);
      }
      return throwError(() => error);
    }),
  );
};

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// After signing in again, nobody wants to land on the sign-in or change password page.
function pageToReturnTo(url: string): string | undefined {
  return url.startsWith('/auth') ? undefined : url;
}

/*
   request ── token ends in a minute? ── yes ──▶ refresh ──▶ send
                      │ no
                      ▼
                    send ── 401 ──▶ refresh ── ok ──▶ send again
                      │                └── 401 ──▶ sign-in page
                      └── 403 ──▶ change password page, or Forbidden and a new menu
*/
