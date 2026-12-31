import { Texts } from '../core/i18n/en';
import { PageKey } from '../core/models/auth.model';

// Every page that is BUILT and belongs in the menu. A new page adds one line here, with the key
// that the backend sends, and its name in `menu` of core/i18n/en.ts and ar.ts. The person sees it only when that key is in their own pages.
// The bell uses it too: a message opens the page of its pageKey.
export type MenuPage = Extract<PageKey, keyof Texts['menu']>;

// A page with `lists` opens and closes in the menu, and its lists are under it. Their names are in `titles`.
export interface MenuItem {
  page: MenuPage;
  path: string;
  lists?: { path: string; title: keyof Texts['titles'] }[];
}

export const MENU: MenuItem[] = [
  { page: 'dashboard', path: '/dashboard' },
  { page: 'profile', path: '/profile' },
  {
    page: 'people',
    path: '/people',
    // The order of the first setup: an employee needs a company, a department and a job title.
    lists: [
      { path: '/people/companies', title: 'companies' },
      { path: '/people/branches', title: 'branches' },
      { path: '/people/departments', title: 'departments' },
      { path: '/people/job-titles', title: 'jobTitles' },
      { path: '/people/employees', title: 'employees' },
    ],
  },
  { page: 'teams', path: '/teams' },
  { page: 'users', path: '/users' },
];
