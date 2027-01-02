import { Routes } from '@angular/router';
import { openFormGuard } from '../../core/guards/open-form-guard';
import { titleOf } from '../../core/i18n/page-title';
import { PeoplePage } from './people-page/people-page';

// Everything under /people. pageGuard('people') is on the entry in app.routes.ts.
export const peopleRoutes: Routes = [
  {
    path: '',
    component: PeoplePage,
    children: [
      { path: '', redirectTo: 'companies', pathMatch: 'full' },
      {
        path: 'companies',
        title: titleOf('companies'),
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./company-list/company-list').then((m) => m.CompanyList),
      },
      {
        path: 'branches',
        title: titleOf('branches'),
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./branch-list/branch-list').then((m) => m.BranchList),
      },
      {
        path: 'departments',
        title: titleOf('departments'),
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./department-list/department-list').then((m) => m.DepartmentList),
      },
      {
        path: 'job-titles',
        title: titleOf('jobTitles'),
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./job-title-list/job-title-list').then((m) => m.JobTitleList),
      },
      {
        path: 'employees',
        title: titleOf('employees'),
        canDeactivate: [openFormGuard],
        loadComponent: () => import('./employee-list/employee-list').then((m) => m.EmployeeList),
      },
    ],
  },
];
