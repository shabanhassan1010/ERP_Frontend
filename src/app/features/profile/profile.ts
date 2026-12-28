import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserRole } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

const ROLE_NAMES: Record<UserRole, string> = {
  SystemAdmin: 'System administrator',
  HrAdmin: 'HR administrator',
  Employee: 'Employee',
};

// Shows only what the server really sends today: the roles inside the access token.
// The name, email, job title and department come when the backend has GET /me/profile.
@Component({
  selector: 'app-profile',
  imports: [RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private auth = inject(AuthService);

  roleNames = computed(() => this.auth.roles().map((role) => ROLE_NAMES[role] ?? role).join(', '));
}
