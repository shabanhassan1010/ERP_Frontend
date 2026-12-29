import { Routes } from '@angular/router';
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
        title: 'Companies - ERP',
        loadComponent: () => import('./company-list/company-list').then((m) => m.CompanyList),
      },
      {
        path: 'branches',
        title: 'Branches - ERP',
        loadComponent: () => import('./branch-list/branch-list').then((m) => m.BranchList),
      },
      {
        path: 'departments',
        title: 'Departments - ERP',
        loadComponent: () => import('./department-list/department-list').then((m) => m.DepartmentList),
      },
      {
        path: 'job-titles',
        title: 'Job titles - ERP',
        loadComponent: () => import('./job-title-list/job-title-list').then((m) => m.JobTitleList),
      },
      {
        path: 'employees',
        title: 'Employees - ERP',
        loadComponent: () => import('./employee-list/employee-list').then((m) => m.EmployeeList),
      },
    ],
  },
];
