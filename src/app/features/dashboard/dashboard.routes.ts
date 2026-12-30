import { Routes } from '@angular/router';
import { titleOf } from '../../core/i18n/page-title';

// Everything under /dashboard. pageGuard('dashboard') is on the entry in app.routes.ts.
export const dashboardRoutes: Routes = [
  {
    path: '',
    title: titleOf('dashboard'),
    loadComponent: () => import('./dashboard-page/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'departments/:id',
    title: titleOf('department'),
    loadComponent: () => import('./department-page/department-page').then((m) => m.DepartmentPage),
  },
];
