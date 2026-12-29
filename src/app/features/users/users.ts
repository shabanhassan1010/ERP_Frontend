import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../core/http-error';
import { roleNames } from '../../core/models/auth.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../core/models/paged-result.model';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { ListFiltersBar } from '../../shared/components/list-filters/list-filters';
import { Pager } from '../../shared/components/pager/pager';
import { LinkEmployee } from './link-employee/link-employee';
import { LoginForm } from './login-form/login-form';

// The list of logins. Changing roles, a new password and disabling a login come with their
// endpoints (LG-08 to LG-10).
@Component({
  selector: 'app-users',
  imports: [LinkEmployee, ListFiltersBar, LoginForm, Pager],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private userService = inject(UserService);
  private auth = inject(AuthService);

  readonly roleNames = roleNames; // for the template

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<User[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The dialogs. null = closed.
  creating = signal<'employee' | 'hr' | null>(null);
  linking = signal<User | null>(null);

  // The last new login. It stays until the admin closes it, because it says what to tell the person.
  created = signal<User | null>(null);

  hasActiveFilters = computed(() => !!(this.filters().search || this.filters().isActive));

  private request?: Subscription;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    // Stop the older request: a slow old answer must not replace a newer one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.request = this.userService.getPage(this.filters()).subscribe({
      next: (page) => {
        // The rows became fewer, and this page does not exist any more.
        if (page.items.length === 0 && page.page > 1) return this.goToPage(1);

        this.items.set(page.items);
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  // Another filter gives another list, so it starts again at page 1.
  patchFilters(changes: Partial<ListFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  clearFilters(): void {
    this.patchFilters({ ...DEFAULT_LIST_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  openForm(kind: 'employee' | 'hr'): void {
    this.created.set(null); // the message is about the login before this one
    this.creating.set(kind);
  }

  onCreated(user: User): void {
    this.creating.set(null);
    this.created.set(user);
    this.load();
  }

  onLinked(user: User): void {
    this.linking.set(null);
    this.load();

    // An admin who linked their own login has a new name and new pages, so the header asks again.
    // The old access token stops at the link: authInterceptor gets a new one by itself.
    if (user.userName === this.auth.access()?.userName) {
      this.auth.loadAccess().subscribe({ error: () => {} }); // errorInterceptor shows the reason
    }
  }
}
