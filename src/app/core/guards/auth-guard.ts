import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Everything inside the main layout.
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn())
    return router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });

  // The first password: no other page opens before it is changed. The server refuses them too.
  if (auth.mustChangePassword()) return router.createUrlTree(['/auth/change-password']);

  return true;
};

// The change password page: any signed-in person, also before the first change.
export const signedInGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/auth/login']);
