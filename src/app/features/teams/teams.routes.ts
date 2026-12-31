import { Routes } from '@angular/router';
import { titleOf } from '../../core/i18n/page-title';

// Everything under /teams. pageGuard('teams') is on the entry in app.routes.ts.
export const teamsRoutes: Routes = [
  {
    path: '',
    title: titleOf('teams'),
    loadComponent: () => import('./team-list/team-list').then((m) => m.TeamList),
  },
  {
    path: ':id',
    title: titleOf('team'),
    loadComponent: () => import('./team-page/team-page').then((m) => m.TeamPage),
  },
];
