import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { MENU } from './menu';

// The address "/": opens the first page of this person. The server chooses it (homePage), so the
// screen never asks "is it a manager?". Without an answer, or when that page is not built: the profile.
export const homeGuard: CanActivateFn = () => {
  const homePage = inject(AuthService).access()?.homePage;
  const path = MENU.find((item) => item.page === homePage)?.path ?? '/profile';

  return inject(Router).createUrlTree([path]);
};
