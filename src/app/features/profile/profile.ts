import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrentUser, UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

const ROLE_NAMES: Record<UserRole, string> = {
  SystemAdmin: 'System administrator',
  HrAdmin: 'HR administrator',
  Employee: 'Employee',
};

@Component({
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private auth = inject(AuthService);

  profile = signal<CurrentUser | null>(null);
  loading = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.auth.me().subscribe({
      next: (user) => {
        this.profile.set(user);
        this.loading.set(false);
      },
      error: () => {
        // Without this the page would be blank after the toast disappears.
        this.errorMessage.set('Your profile could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  roleNames(user: CurrentUser): string {
    return user.roles.map((role) => ROLE_NAMES[role]).join(', ');
  }
}
