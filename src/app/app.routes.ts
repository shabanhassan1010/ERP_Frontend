import { Routes } from '@angular/router';
import { openFormGuard } from './core/guards/open-form-guard';
import { pageGuard } from './core/guards/page-guard';
import { authGuard, signedInGuard } from './core/guards/auth-guard';
import { titleOf } from './core/i18n/page-title';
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
        title: titleOf('signIn'),
        loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
      },
      {
        path: 'change-password',
        title: titleOf('changePassword'),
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
        title: titleOf('profile'),
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'people',
        canActivate: [pageGuard('people')],
        loadChildren: () => import('./features/people/people.routes').then((m) => m.peopleRoutes),
      },
      {
        path: 'teams',
        canActivate: [pageGuard('teams')],
        loadChildren: () => import('./features/teams/teams.routes').then((m) => m.teamsRoutes),
      },
      {
        path: 'work-domains',
        canActivate: [pageGuard('work-domains')],
        loadChildren: () => import('./features/work-domains/work-domains.routes').then((m) => m.workDomainsRoutes),
      },
      {
        path: 'users',
        title: titleOf('users'),
        canActivate: [pageGuard('users')],
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./features/users/users').then((m) => m.Users),
      },
    ],
  },

  {
    path: 'forbidden',
    title: titleOf('forbidden'),
    loadComponent: () => import('./shared/components/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    path: '**',
    title: titleOf('notFound'),
    loadComponent: () => import('./shared/components/not-found/not-found').then((m) => m.NotFound),
  },
];
