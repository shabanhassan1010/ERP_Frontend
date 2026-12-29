import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withNavigationErrorHandler } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { errorInterceptor } from './core/interceptors/error-interceptor';
import { AuthService } from './core/services/auth.service';
import { ToastService } from './core/services/toast.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    // Order matters: errorInterceptor is outside, so it sees an error only AFTER
    // authInterceptor has tried to refresh the token and resend the request.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),

    // Before the first page: continue the session with the cookie, or the guards would see nobody signed in.
    provideAppInitializer(() => inject(AuthService).restore()),

    // withComponentInputBinding: the :id in a route arrives as the component's id input.
    // withNavigationErrorHandler: the code of a page is a file from the web server. When it can't be
    // loaded, a click on the menu would do nothing at all.
    provideRouter(
      routes,
      withComponentInputBinding(),
      withNavigationErrorHandler(() =>
        inject(ToastService).error('This page could not be opened. Check your connection, then reload the page.'),
      ),
    ),
  ],
};

/*
      Component → Service → HttpClient
                                │
                                ▼
                        errorInterceptor   (toast when the request finally fails)
                                │
                                ▼
                        authInterceptor    (Bearer token, refresh + retry on 401)
                                │
                                ▼
                           Backend API
*/
