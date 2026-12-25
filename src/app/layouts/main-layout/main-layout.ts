import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

interface NavPage {
  path: string;
  label: string;
  cssClass: string; // kind-ticket / kind-task / kind-project gives the tab its paper colour
}

interface NavModule {
  path: string; // every page of the module starts with this
  label: string;
  adminOnly: boolean;
  pages: NavPage[];
}

// First row of the header: the ERP modules. Second row: the pages of the open module.
// Assets and Inventory become two more entries here.
const MODULES: NavModule[] = [
  { path: '/home', label: 'Home', adminOnly: false, pages: [] },
  {
    path: '/work',
    label: 'Work',
    adminOnly: false,
    pages: [
      { path: '/work/tickets', label: 'Tickets', cssClass: 'kind-ticket' },
      { path: '/work/tasks', label: 'Tasks', cssClass: 'kind-task' },
      { path: '/work/projects', label: 'Projects', cssClass: 'kind-project' },
    ],
  },
  { path: '/setup', label: 'Setup', adminOnly: true, pages: [] },
];

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  private auth = inject(AuthService);
  private router = inject(Router);

  displayName = this.auth.displayName;
  isDemo = environment.useDemoApi;

  // This is for convenience only: adminGuard and the backend are the real protection.
  modules = computed(() => MODULES.filter((module) => !module.adminOnly || this.auth.isAdmin()));

  // The current address as a signal, so the second row follows every navigation.
  private url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  pages = computed(() => MODULES.find((module) => this.url().startsWith(module.path))?.pages ?? []);

  signOut(): void {
    this.auth.logout();
  }
}
