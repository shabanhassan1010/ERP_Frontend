import { inject } from '@angular/core';
import { CanDeactivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { OpenFormService } from '../services/open-form.service';

// On every page that opens a form. The form has no address of its own, so the Back button of the browser
// only closes it and the list stays. It asks first when something was typed.
export const openFormGuard: CanDeactivateFn<unknown> = async () => {
  const form = inject(OpenFormService).current();
  if (!form || !inject(AuthService).isLoggedIn()) return true; // after "Sign out" there is nothing left to save

  const isBack = inject(Router).getCurrentNavigation()?.trigger === 'popstate';
  return (await form.close()) && !isBack;
};
