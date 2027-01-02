import { Routes } from '@angular/router';
import { openFormGuard } from '../../core/guards/open-form-guard';
import { titleOf } from '../../core/i18n/page-title';

// Everything under /work-domains. pageGuard('work-domains') is on the entry in app.routes.ts.
export const workDomainsRoutes: Routes = [
  {
    path: '',
    title: titleOf('workDomains'),
    canDeactivate: [openFormGuard],
    loadComponent: () => import('./work-domain-list/work-domain-list').then((m) => m.WorkDomainList),
  },
  {
    path: ':id',
    title: titleOf('workDomain'),
    canDeactivate: [openFormGuard],
    loadComponent: () => import('./work-domain-page/work-domain-page').then((m) => m.WorkDomainPage),
  },
];
