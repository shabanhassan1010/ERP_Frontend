import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HasUnsavedChanges } from '../../core/guards/unsaved-changes-guard';
import { errorText } from '../../core/http-error';
import { User } from '../../core/models/user.model';
import { UserService } from '../../core/services/user.service';
import { FormError } from '../../shared/components/form-error/form-error';

// The backend can only create an HR login today. The list of logins, the logins of employees,
// the roles and the password reset come with their endpoints (LG-07 to LG-10).
@Component({
  selector: 'app-users',
  imports: [FormError, ReactiveFormsModule],
  templateUrl: './users.html',
  styleUrl: './users.css',
})
export class Users implements HasUnsavedChanges {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  submitting = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);
  created = signal<User | null>(null);

  // The same rules as the backend. The password rules are those of "Change password".
  form = this.fb.nonNullable.group({
    userName: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{3,30}$/)]],
    email: ['', [Validators.email, Validators.maxLength(256)]],
    password: [
      '',
      [Validators.required, Validators.minLength(8), Validators.maxLength(128), Validators.pattern(/^(?=.*[A-Z])(?=.*[0-9])/)],
    ],
  });

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.created.set(null);

    const v = this.form.getRawValue();
    this.userService
      .createHrAdmin({ userName: v.userName, email: v.email.trim() || null, password: v.password })
      .subscribe({
        next: (user) => {
          this.created.set(user);
          this.form.reset(); // also forgets the password, and there is nothing unsaved any more
          this.showPassword.set(false);
          this.submitting.set(false);
        },
        error: (error) => {
          this.errorMessage.set(errorText(error));
          this.submitting.set(false);
        },
      });
  }
}
