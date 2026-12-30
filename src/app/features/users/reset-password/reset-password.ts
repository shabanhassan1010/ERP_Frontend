import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { User } from '../../../core/models/user.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { UserService } from '../../../core/services/user.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { RichText } from '../../../shared/components/rich-text/rich-text';
import { PasswordField, passwordRules } from '../password-field/password-field';

// For a person who forgot the password. The admin types a new one and passes it on: the system sends it to nobody.
@Component({
  selector: 'app-reset-password',
  imports: [FormError, Modal, PasswordField, ReactiveFormsModule, RichText],
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  user = input.required<User>();
  saved = output<User>();
  outdated = output<void>(); // the server refused it, so the list behind may be old
  closed = output<void>();

  private userService = inject(UserService);
  private confirm = inject(ConfirmService);

  readonly t = texts;

  submitting = signal(false);
  errorMessage = signal('');

  form = inject(FormBuilder).nonNullable.group({ password: ['', passwordRules] });

  submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) return this.form.markAllAsTouched();

    this.submitting.set(true);
    this.errorMessage.set('');
    this.userService.resetPassword(this.user().id, this.form.getRawValue().password).subscribe({
      next: (user) => this.saved.emit(user),
      error: (error) => {
        // The password stays in the form: after a 409 the admin only presses the button again.
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        if ([404, 409, 422].includes(error.status)) this.outdated.emit();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
