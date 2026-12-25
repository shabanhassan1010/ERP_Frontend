import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth-interceptor';
import { errorInterceptor } from './core/interceptors/error-interceptor';
import { demoInterceptors } from './demo/demo';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    // Order matters: errorInterceptor is outside, so it sees an error only AFTER
    // authInterceptor has tried to refresh the token and resend the request.
    // demoInterceptors is empty in production. In development it can answer instead of the backend.
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, ...demoInterceptors])),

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
