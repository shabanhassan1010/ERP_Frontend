import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { errorText } from '../../../core/http-error';
import { serverText, texts } from '../../../core/i18n/language';
import { UserRole } from '../../../core/models/auth.model';
import { User } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserService } from '../../../core/services/user.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { RichText } from '../../../shared/components/rich-text/rich-text';

// Gives or takes the two roles that an admin decides. The role Employee is only shown:
// it always goes together with the employee record.
@Component({
  selector: 'app-change-roles',
  imports: [FormError, Modal, RichText],
  templateUrl: './change-roles.html',
  styleUrl: './change-roles.css',
})
export class ChangeRoles implements OnInit {
  user = input.required<User>();
  saved = output<User>();
  outdated = output<void>(); // the server refused it, so the list behind may be old
  closed = output<void>();

  private userService = inject(UserService);
  private auth = inject(AuthService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;

  submitting = signal(false);
  errorMessage = signal('');
  systemAdmin = signal(false);
  hrAdmin = signal(false);

  // Everything that the server must save, not only what changed.
  roles = computed(() => {
    const roles: UserRole[] = [];
    if (this.systemAdmin()) roles.push('SystemAdmin');
    if (this.hrAdmin()) roles.push('HrAdmin');
    if (this.user().employeeId !== null) roles.push('Employee');
    return roles;
  });

  ngOnInit(): void {
    this.systemAdmin.set(this.had('SystemAdmin'));
    this.hrAdmin.set(this.had('HrAdmin'));
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    if (this.submitting() || this.roles().length === 0) return;
    if (this.losesOwnAdmin() && !(await this.askToGiveUpAdmin())) return;

    this.submitting.set(true);
    this.errorMessage.set('');
    this.userService.changeRoles(this.user().id, this.roles()).subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        if ([404, 409, 422].includes(error.status)) this.outdated.emit();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    const changed = this.systemAdmin() !== this.had('SystemAdmin') || this.hrAdmin() !== this.had('HrAdmin');
    if (changed && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }

  private had(role: UserRole): boolean {
    return this.user().roles.includes(role);
  }

  private losesOwnAdmin(): boolean {
    const isMe = this.user().userName === this.auth.access()?.userName;
    return isMe && this.had('SystemAdmin') && !this.systemAdmin();
  }

  private askToGiveUpAdmin(): Promise<boolean> {
    const t = texts().users;
    return this.confirm.ask({
      title: t.giveUpTitle,
      message: t.giveUpText,
      confirmText: t.giveUp,
      cancelText: t.keepRole,
      danger: true,
    });
  }
}
