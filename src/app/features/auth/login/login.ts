import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { AuthService } from '../../../core/services/auth.service';
import { FormError } from '../../../shared/components/form-error/form-error';

@Component({
  selector: 'app-login',
  imports: [FormError, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  readonly t = texts;
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  form = this.fb.nonNullable.group({
    userNameOrEmail: ['', Validators.required],
    password: ['', Validators.required],
  });

  submitting = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: (session) => {
        if (session.mustChangePassword) {
          this.router.navigateByUrl('/auth/change-password');
          return;
        }
        // authGuard put the page the user asked for in returnUrl.
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/';
        this.router.navigateByUrl(returnUrl);
      },
      error: (error: HttpErrorResponse) => {
        // errorInterceptor stays silent on login, so every case is explained here.
        // Only a 401 is about the password. A stopped server must not send people to check theirs.
        this.errorMessage.set(
          error.status === 401
            ? errorText(error, texts().signIn.refused)
            : errorText(error),
        );
        this.submitting.set(false);
      },
    });
  }
}
