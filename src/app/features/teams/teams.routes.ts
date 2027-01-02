import { Routes } from '@angular/router';
import { openFormGuard } from '../../core/guards/open-form-guard';
import { titleOf } from '../../core/i18n/page-title';

// Everything under /teams. pageGuard('teams') is on the entry in app.routes.ts.
export const teamsRoutes: Routes = [
  {
    path: '',
    title: titleOf('teams'),
    canDeactivate: [openFormGuard],
    loadComponent: () => import('./team-list/team-list').then((m) => m.TeamList),
  },
  {
    path: ':id',
    title: titleOf('team'),
    canDeactivate: [openFormGuard],
    loadComponent: () => import('./team-page/team-page').then((m) => m.TeamPage),
  },
];
