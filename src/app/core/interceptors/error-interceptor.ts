import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';
import { BACKGROUND } from './background';
import { SHOWN_ON_PAGE } from './shown-on-page';
import { errorText } from '../http-error';

// These show their own message: the two forms, and AuthService for a refresh.
const SHOWS_ITS_OWN = ['/auth/login', '/auth/refresh', '/auth/change-password'];

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // authInterceptor has already opened another page (sign-in, change password or Forbidden).
      // The page or dialog that would show the message is gone, so only a toast can say why.
      const pageIsGone = error.status === 401 || error.status === 403;
      const shownElsewhere =
        req.context.get(BACKGROUND) ||
        SHOWS_ITS_OWN.some((path) => req.url.endsWith(path)) ||
        (req.context.get(SHOWN_ON_PAGE) && !pageIsGone);

      if (!shownElsewhere) toast.error(errorText(error));

      // Re-throw so the calling component still gets the error.
      return throwError(() => error);
    }),
  );
};
