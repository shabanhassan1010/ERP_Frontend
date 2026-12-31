import { Texts } from '../core/i18n/en';
import { PageKey } from '../core/models/auth.model';

// Every page that is BUILT and belongs in the menu. A new page adds one line here, with the key
// that the backend sends, and its name in `menu` of core/i18n/en.ts and ar.ts. The person sees it only when that key is in their own pages.
// The bell uses it too: a message opens the page of its pageKey.
export type MenuPage = Extract<PageKey, keyof Texts['menu']>;

export const MENU: { page: MenuPage; path: string }[] = [
  { page: 'dashboard', path: '/dashboard' },
  { page: 'profile', path: '/profile' },
  { page: 'people', path: '/people' },
  { page: 'teams', path: '/teams' },
  { page: 'users', path: '/users' },
];
