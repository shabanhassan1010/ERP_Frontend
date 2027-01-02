import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding, withNavigationErrorHandler, withRouterConfig } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { errorInterceptor } from './core/interceptors/error-interceptor';
import { texts } from './core/i18n/language';
import { PageTitle } from './core/i18n/page-title';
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
    { provide: TitleStrategy, useExisting: PageTitle },
    provideRouter(
      routes,
      withComponentInputBinding(),
      // When openFormGuard stops the Back button, the history of the browser stays as it was.
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
      withNavigationErrorHandler(() =>
        inject(ToastService).error(texts().errors.pageNotLoaded),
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
