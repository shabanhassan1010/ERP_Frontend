import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { texts } from '../../core/i18n/language';
import { AuthService } from '../../core/services/auth.service';
import { MENU } from '../menu';
import { DisplayOptions } from '../display-options/display-options';
import { NotificationBell } from '../notification-bell/notification-bell';

// The frame of every signed-in page.
@Component({
  selector: 'app-main-layout',
  imports: [DisplayOptions, NotificationBell, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  readonly t = texts;
  private auth = inject(AuthService);

  displayName = this.auth.displayName;
  menu = computed(() => MENU.filter((item) => this.auth.can(item.page)));

  signOut(): void {
    this.auth.logout();
  }
}
