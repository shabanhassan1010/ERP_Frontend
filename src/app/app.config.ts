import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { errorInterceptor } from './core/interceptors/error-interceptor';
import { AuthService } from './core/services/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    // Order matters: errorInterceptor is outside, so it sees an error only AFTER
    // authInterceptor has tried to refresh the token and resend the request.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),

    // Before the first page: continue the session with the cookie, or the guards would see nobody signed in.
    provideAppInitializer(() => inject(AuthService).restore()),

    // withComponentInputBinding: the :id in a route arrives as the component's id input.
    provideRouter(routes, withComponentInputBinding()),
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
