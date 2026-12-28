import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { extractErrorMessage } from '../../../core/http-error';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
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
        const fallback =
          error.status === 0
            ? 'The ERP server is not answering. Check that it is running, then try again.'
            : 'The username or password is incorrect. Check both and try again.';
        this.errorMessage.set(extractErrorMessage(error, fallback));
        this.submitting.set(false);
      },
    });
  }
}
