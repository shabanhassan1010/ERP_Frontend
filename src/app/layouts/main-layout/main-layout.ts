import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

// The frame of every signed-in page. The menu of modules comes with the first module
// that has finished endpoints, and the person's name with GET /me/access (LG-06).
@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  private auth = inject(AuthService);

  signOut(): void {
    this.auth.logout();
  }
}
