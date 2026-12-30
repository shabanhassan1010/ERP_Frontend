import { Component, computed, DestroyRef, effect, inject, input, OnInit, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { errorText } from '../../core/http-error';
import { nameOf, serverText, texts } from '../../core/i18n/language';
import { roleNames } from '../../core/models/auth.model';
import { Employee } from '../../core/models/employee.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../core/models/paged-result.model';
import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { EmployeeService } from '../../core/services/employee.service';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { ListFiltersBar } from '../../shared/components/list-filters/list-filters';
import { Pager } from '../../shared/components/pager/pager';
import { RichText } from '../../shared/components/rich-text/rich-text';
import { RowMenu } from '../../shared/components/row-menu/row-menu';
import { ChangeRoles } from './change-roles/change-roles';
import { LinkEmployee } from './link-employee/link-employee';
import { LoginForm } from './login-form/login-form';
import { ResetPassword } from './reset-password/reset-password';

// The list of logins, and everything that an admin does with one. A login is never deleted, only disabled.
@Component({
  selector: 'app-users',
  imports: [ChangeRoles, LinkEmployee, ListFiltersBar, LoginForm, Pager, ResetPassword, RichText, RowMenu],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements OnInit {
  private userService = inject(UserService);
  private auth = inject(AuthService);
  private employeeService = inject(EmployeeService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  // /users?newLoginFor=20: the bell opens the form "Create login" for this employee.
  newLoginFor = input<string>();
  // /users?loginOf=20: the bell shows the login of this employee, who came back and can't sign in yet.
  loginOf = input<string>();

  // For the template.
  readonly t = texts;
  readonly roleNames = roleNames;

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<User[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');
  busyId = signal<string | null>(null); // the row that is being enabled or disabled

  // The dialogs. null = closed.
  creating = signal<'employee' | 'hr' | null>(null);
  linking = signal<User | null>(null);
  changingRoles = signal<User | null>(null);
  resetting = signal<User | null>(null);
  newEmployee = signal<Employee | null>(null); // chosen before the form opens

  // The last new login or new password. It stays until the admin closes it, because it says what to tell the person.
  passOn = signal<{ user: User; isNew: boolean } | null>(null);

  hasActiveFilters = computed(() => !!(this.filters().search || this.filters().isActive));

  private dialogIsOpen = computed(() => !!(this.creating() || this.linking() || this.changingRoles() || this.resetting()));

  private request?: Subscription;

  constructor() {
    // An effect and not ngOnInit: the bell also works when this page is already open.
    effect(() => {
      const id = Number(this.newLoginFor());
      if (id) untracked(() => this.openFormFor(id));
    });
    effect(() => {
      const id = Number(this.loginOf());
      if (id) untracked(() => this.showLoginOf(id));
    });
  }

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
        // After a refusal the open form also needs the new row: the login may have an employee by now.
        this.changingRoles.update((user) => user && (page.items.find((item) => item.id === user.id) ?? user));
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

  openForm(kind: 'employee' | 'hr', employee: Employee | null = null): void {
    this.passOn.set(null); // the message is about the login before this one
    this.newEmployee.set(employee);
    this.creating.set(kind);
  }

  // Every admin gets the message "needs a login", so another one may have been faster.
  private openFormFor(employeeId: number): void {
    this.employeeService
      .getOne(employeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (employee) => {
          this.emptyAddress();
          if (employee.hasLogin) this.toast.info(texts().users.hasLogin(nameOf(employee)));
          else if (!employee.isActive) this.toast.info(texts().users.notActive(nameOf(employee)));
          else if (!this.dialogIsOpen()) this.openForm('employee', employee); // never over an open dialog
        },
        error: () => this.emptyAddress(), // errorInterceptor shows the reason
      });
  }

  // Only that login in the list, with "Enable" in its row. The server searches by the code.
  private showLoginOf(employeeId: number): void {
    this.employeeService
      .getOne(employeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (employee) => {
          this.emptyAddress();
          this.patchFilters({ search: employee.employeeCode, isActive: '' });
        },
        error: () => this.emptyAddress(), // errorInterceptor shows the reason
      });
  }

  // After a link of the bell: a reload must not open it again, and a second click must.
  private emptyAddress(): void {
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true });
  }

  onCreated(user: User): void {
    this.creating.set(null);
    this.passOn.set({ user, isNew: true });
    this.load();
  }

  onLinked(user: User): void {
    this.linking.set(null);
    this.load();

    // An admin who linked their own login has a new name and new pages, so the header asks again.
    // The old access token stops at the link: authInterceptor gets a new one by itself.
    if (this.isMe(user)) this.reloadMyPages();
  }

  onRolesSaved(user: User): void {
    this.changingRoles.set(null);
    if (this.isMe(user)) this.reloadMyPages();

    // Admins who gave up their own role can't load this list any more.
    if (this.isMe(user) && !user.roles.includes('SystemAdmin')) this.router.navigate(['/profile']);
    else this.load();
  }

  openReset(user: User): void {
    this.passOn.set(null);
    this.resetting.set(user);
  }

  onPasswordReset(user: User): void {
    this.resetting.set(null);
    this.passOn.set({ user, isNew: false });
    this.load();
  }

  async setEnabled(user: User, isEnabled: boolean): Promise<void> {
    if (!isEnabled) {
      const t = texts().users;
      const sure = await this.confirm.ask({
        title: t.disableTitle(user.employeeName ?? user.userName),
        message: t.disableText,
        confirmText: t.disableConfirm,
        cancelText: t.keepOn,
        danger: true,
      });
      if (!sure) return;
    }

    this.busyId.set(user.id);
    this.userService.setEnabled(user.id, isEnabled).subscribe({
      next: (response) => {
        // Only this row changes, so it stays in its place and the admin sees the new status.
        this.items.update((items) => items.map((item) => (item.id === user.id ? response.data : item)));
        this.toast.success(serverText(response.message));
        this.busyId.set(null);
      },
      error: () => this.busyId.set(null), // errorInterceptor shows the reason
    });
  }

  isMe(user: User): boolean {
    return user.userName === this.auth.access()?.userName;
  }

  private reloadMyPages(): void {
    this.auth.loadAccess().subscribe({ error: () => {} }); // errorInterceptor shows the reason
  }
}
