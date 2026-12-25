import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanMatchFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin()) {
    return true;
  }

  // canMatch runs BEFORE the parent's authGuard. Without this check, a signed-out user
  // opening an admin link would see "Forbidden" instead of the login page.
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/auth/login'], {
      queryParams: { returnUrl: router.currentNavigation()?.extractedUrl.toString() },
    });
  }

  return router.createUrlTree(['/forbidden']);
};

/*
                    adminGuard
                        ↓
        ┌───────────────┼───────────────┐
      Admin            User        Not signed in
        ↓               ↓               ↓
      Allow         /forbidden   /auth/login?returnUrl=...
*/
