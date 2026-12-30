import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';

// One page for the first password (LG-03) and for changing it any time from the profile (LG-05).
@Component({
  selector: 'app-change-password',
  imports: [FormError, ReactiveFormsModule, RouterLink],
  templateUrl: './change-password.html',
  styleUrl: '../login/login.css',
})
export class ChangePassword {
  readonly t = texts;
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  isFirst = this.auth.mustChangePassword();
  submitting = signal(false);
  errorMessage = signal('');

  // The rules that can be checked here. Common passwords and the user name are checked by the server.
  form = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: [
      '',
      [Validators.required, Validators.minLength(8), Validators.maxLength(128), Validators.pattern(/^(?=.*[A-Z])(?=.*[0-9])/)],
    ],
    confirmPassword: ['', Validators.required],
  });

  submit(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid || v.newPassword !== v.confirmPassword) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.auth.changePassword(v).subscribe({
      next: () => {
        this.toast.success(texts().changePassword.done);
        // The first time it is part of signing in, so the person's first page opens. Later they came from the profile.
        this.router.navigateByUrl(this.isFirst ? '/' : '/profile');
      },
      error: (error: HttpErrorResponse) => {
        const message = errorText(error);
        // 401 = the fifth wrong try. authInterceptor has opened the sign-in page, so this page is gone.
        if (error.status === 401) this.toast.error(message);
        this.errorMessage.set(message);
        this.submitting.set(false);
      },
    });
  }

  signOut(): void {
    this.auth.logout();
  }
}
