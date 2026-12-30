import { Routes } from '@angular/router';

// Everything under /dashboard. pageGuard('dashboard') is on the entry in app.routes.ts.
export const dashboardRoutes: Routes = [
  {
    path: '',
    title: 'Dashboard - ERP',
    loadComponent: () => import('./dashboard-page/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'departments/:id',
    title: 'Department - ERP',
    loadComponent: () => import('./department-page/department-page').then((m) => m.DepartmentPage),
  },
];
