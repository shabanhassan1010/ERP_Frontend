import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../core/i18n/language';
import { roleNames } from '../../core/models/auth.model';
import { MyProfile } from '../../core/models/profile.model';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';

// Shows only what the server really sends today: the names from GET /me/access, the roles inside the token,
// and the position from GET /me/profile. "Login roles" and "Position" are two things: the system
// administrator gives the roles, and HR changes the position.
@Component({
  selector: 'app-profile',
  imports: [RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  readonly t = texts;
  private auth = inject(AuthService);
  private profileService = inject(ProfileService);

  displayName = this.auth.displayName;
  userName = computed(() => this.auth.access()?.userName);
  roleNames = computed(() => roleNames(this.auth.roles()));
  profile = signal<MyProfile | null>(null); // null = not loaded

  ngOnInit(): void {
    this.profileService.getMine().subscribe({
      next: (profile) => this.profile.set(profile),
      error: () => {}, // errorInterceptor shows the reason, and the rest of the page still works
    });
  }
}
