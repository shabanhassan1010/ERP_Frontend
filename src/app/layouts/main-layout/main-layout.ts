import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PageKey } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

// Every page that is BUILT and belongs in the menu. A new page adds one line here, with the key
// that the backend sends. The person sees it only when that key is in their own pages.
const MENU: { page: PageKey; label: string; path: string }[] = [
  { page: 'profile', label: 'My profile', path: '/profile' },
  { page: 'people', label: 'People and departments', path: '/people' },
  { page: 'users', label: 'Users and logins', path: '/users' },
];

// The frame of every signed-in page.
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  private auth = inject(AuthService);

  displayName = this.auth.displayName;
  menu = computed(() => MENU.filter((item) => this.auth.can(item.page)));

  signOut(): void {
    this.auth.logout();
  }
}
