import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { roleNames } from '../../core/models/auth.model';
import { AuthService } from '../../core/services/auth.service';

// Shows only what the server really sends today: the roles inside the access token.
// The email, job title and department come when the backend has GET /me/profile.
@Component({
  selector: 'app-profile',
  imports: [RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private auth = inject(AuthService);

  roleNames = computed(() => roleNames(this.auth.roles()));
}
