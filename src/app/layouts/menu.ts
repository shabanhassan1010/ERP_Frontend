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
  icon: string; // the lines of a 24 by 24 drawing
  lists?: { path: string; title: keyof Texts['titles'] }[];
}

export const MENU: MenuItem[] = [
  { page: 'dashboard', path: '/dashboard', icon: 'M4 20h16M6.5 16.5V11M12 16.5V5M17.5 16.5V8.5' },
  { page: 'profile', path: '/profile', icon: 'M8.4 8a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0M5 20c.4-4 3-6 7-6s6.6 2 7 6' },
  {
    page: 'people',
    path: '/people',
    icon: 'M4 20V5.5L13 3v17M13 9h7v11M3 20h18M7.5 8.5h2M7.5 12h2M7.5 15.5h2M16.5 13v0M16.5 16.5v0',
    // The order of the first setup: an employee needs a company, a department and a job title.
    lists: [
      { path: '/people/companies', title: 'companies' },
      { path: '/people/branches', title: 'branches' },
      { path: '/people/departments', title: 'departments' },
      { path: '/people/job-titles', title: 'jobTitles' },
      { path: '/people/employees', title: 'employees' },
    ],
  },
  {
    page: 'teams',
    path: '/teams',
    icon: 'M5.5 8.5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M14.7 9.5a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0M2.5 19.5c.3-3.7 2.5-5.5 6-5.5s5.7 1.8 6 5.5M16 14.5c3.3-.3 5.2 1.3 5.5 4.5',
  },
  { page: 'work-domains', path: '/work-domains', icon: 'M3.5 13 6.5 5h11l3 8v6h-17zM3.5 13h5l1.5 2.5h4l1.5-2.5h5' },
  { page: 'users', path: '/users', icon: 'M4 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M11 12l9-9M16 7l3 3M13.5 9.5l2 2' },
];
