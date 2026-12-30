import { Routes } from '@angular/router';
import { pageGuard } from './core/guards/page-guard';
import { authGuard, signedInGuard } from './core/guards/auth-guard';
import { AuthLayout } from './layouts/auth-layout/auth-layout';
import { homeGuard } from './layouts/home-guard';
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
        title: 'Sign in - ERP',
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'change-password',
        title: 'Change password - ERP',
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
      // The first page: the server chooses it for each person. A redirectTo would run before authGuard has asked.
      { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },
      {
        path: 'dashboard',
        canActivate: [pageGuard('dashboard')],
        loadChildren: () => import('./features/dashboard/dashboard.routes').then((m) => m.dashboardRoutes),
      },
      {
        path: 'profile',
        title: 'Profile - ERP',
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'people',
        canActivate: [pageGuard('people')],
        loadChildren: () => import('./features/people/people.routes').then((m) => m.peopleRoutes),
      },
      {
        path: 'users',
        title: 'Logins - ERP',
        canActivate: [pageGuard('users')],
        loadComponent: () => import('./features/users/users').then((m) => m.Users),
      },
    ],
  },

  {
    path: 'forbidden',
    title: 'No access - ERP',
    loadComponent: () => import('./shared/components/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    path: '**',
    title: 'Page not found - ERP',
    loadComponent: () => import('./shared/components/not-found/not-found').then((m) => m.NotFound),
  },
];
