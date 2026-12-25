// src/app/core/guards/auth-guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';


// route     : the current route
// state     : the current state for router
// state.Url : represent Url which user to use it
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: state.url },         // save component which user enter it  =>  /auth/login?returnUrl=/work/tickets/15
  });
};


/*
                                                                    Not Logged In
                                                                          ↓
                                                                      authGuard
                                                                          ↓
                                                                      /auth/login
*/
