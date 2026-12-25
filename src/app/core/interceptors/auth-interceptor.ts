// HttpErrorResponse: Represents an HTTP error returned from the backend.
// HttpInterceptorFn: Type used to define a functional HTTP interceptor.
// HttpRequest: Represents an HTTP request sent from Angular.
import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';                    // inject(): Allows us to get Angular services using Dependency Injection.
import { Router } from '@angular/router';                  // Router: Used to navigate between Angular application routes.
import { catchError, Observable, of, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';     // AuthService: Our authentication service that manages tokens, refresh, logout, etc.

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Defines a functional HTTP interceptor.
  // req: The current HTTP request.
  // next: Sends the request to the next interceptor or to the backend.

  const auth = inject(AuthService);          // Gets an instance of AuthService using Angular Dependency Injection......
  const router = inject(Router);             // Gets an instance of Angular Router using Dependency Injection.

  // Checks whether the current request is a Login or Refresh request. We do not add the access token to these requests.
  const isAuthCall = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');
  
  // Token about to expire → refresh first, otherwise continue immediately.
  const prepare$: Observable<unknown> = (!isAuthCall && auth.isAccessTokenExpiring()) ? auth.refresh() : of(null);

  return prepare$.pipe(
    // The token is read HERE, after any refresh has finished. Reading it before
    // the pipe would attach the old, expired one.
    switchMap(() => next(isAuthCall ? req : withToken(req, auth.accessToken))),

    catchError((error: HttpErrorResponse) => 
    {   // Sends the request to the backend and starts processing the response.
      if (error.status === 403) 
      {
        router.navigate(['/forbidden']);       // Navigates the user to the Forbidden page.
        return throwError(() => error);
      }

      if (error.status !== 401 || isAuthCall) 
      {
        return throwError(() => error);
      }

      return auth.refresh().pipe(
        // This catchError sits BEFORE the retry on purpose: only a failed refresh signs the
        // user out. If the retried request fails (400, 409, 500…) the user stays signed in
        // and the error goes to errorInterceptor like any other error.
        catchError((refreshError) =>
        {
          auth.forceSignOut(router.url);
          return throwError(() => refreshError);
        }),
        // Refresh succeeded → send the original request again with the new token.
        switchMap(() => next(withToken(req, auth.accessToken))),
      );
    }),
  );
};


// Helper function that adds an access token to an HTTP request.
// req:   The original HTTP request
// token: The access token, or null if no token exists.
// Returns a new HttpRequest.
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> 
{
  if (!token) 
    return req;
 // If there is no access token, return the original request unchanged.
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}
