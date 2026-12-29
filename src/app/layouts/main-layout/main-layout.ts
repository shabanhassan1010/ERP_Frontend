import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MENU } from '../menu';
import { NotificationBell } from '../notification-bell/notification-bell';

// The frame of every signed-in page.
@Component({
  selector: 'app-main-layout',
  imports: [NotificationBell, RouterOutlet, RouterLink, RouterLinkActive],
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
