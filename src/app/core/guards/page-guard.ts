import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PageKey } from '../models/auth.model';
import { AuthService } from '../services/auth.service';

// On the route of a page that not everybody has: canActivate: [pageGuard('users')].
// canActivate and not canMatch: canMatch runs BEFORE authGuard of the main layout,
// so after a reload the list of pages would still be empty.
export const pageGuard =
  (page: PageKey): CanActivateFn =>
  () => {
    const auth = inject(AuthService);

    // The list could not be loaded. "No access" would be wrong, so the page opens and shows
    // its own error. The server still checks every request.
    if (!auth.access()) return true;

    return auth.can(page) || inject(Router).createUrlTree(['/forbidden']);
  };

/*
   open a page ──▶ authGuard ── loads the pages of this person ──▶ pageGuard('users')
                                                                     │        │
                                                            in pages │        │ not in pages
                                                                     ▼        ▼
                                                                   page    /forbidden
*/
