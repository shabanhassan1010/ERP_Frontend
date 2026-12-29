import { Routes } from '@angular/router';
import { pageGuard } from './core/guards/page-guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes-guard';
import { authGuard, signedInGuard } from './core/guards/auth-guard';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { MainLayout } from './layouts/main-layout/main-layout';

// Only pages whose endpoints are finished in the backend are here.
// A module gets one entry, and its pages live in features/<module>/<module>.routes.ts.
export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayout,
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'change-password',
        canActivate: [signedInGuard],
        loadComponent: () =>
          import('./features/auth/change-password/change-password').then((m) => m.ChangePassword),
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },

  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'profile', pathMatch: 'full' },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'people',
        canActivate: [pageGuard('people')],
        loadChildren: () => import('./features/people/people.routes').then((m) => m.peopleRoutes),
      },
      {
        path: 'users',
        canActivate: [pageGuard('users')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./features/users/users').then((m) => m.Users),
      },
    ],
  },

  {
    path: 'forbidden',
    loadComponent: () => import('./shared/components/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    path: '**',
    loadComponent: () => import('./shared/components/not-found/not-found').then((m) => m.NotFound),
  },
];
