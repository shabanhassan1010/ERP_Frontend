import { PageKey } from '../core/models/auth.model';

// Every page that is BUILT and belongs in the menu. A new page adds one line here, with the key
// that the backend sends. The person sees it only when that key is in their own pages.
// The bell uses it too: a message opens the page of its pageKey.
export const MENU: { page: PageKey; label: string; path: string }[] = [
  { page: 'dashboard', label: 'Dashboard', path: '/dashboard' },
  { page: 'profile', label: 'Profile', path: '/profile' },
  { page: 'people', label: 'People', path: '/people' },
  { page: 'users', label: 'Logins', path: '/users' },
];
