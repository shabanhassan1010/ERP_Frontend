import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { texts } from '../../../core/i18n/language';

// The rules of "Change password". The server also refuses common passwords and one with the user name in it.
export const passwordRules = [
  Validators.required,
  Validators.minLength(8),
  Validators.maxLength(128),
  Validators.pattern(/^(?=.*[A-Z])(?=.*[0-9])/),
];

// A password that the admin types for somebody else: for a new login, or after a forgotten password.
// It can be shown, because the admin has to pass it on.
@Component({
  selector: 'app-password-field',
  imports: [ReactiveFormsModule],
  templateUrl: './password-field.html',
})
export class PasswordField {
  readonly t = texts;

  control = input.required<FormControl<string>>();
  label = input.required<string>();
  hint = input.required<string>(); // comes after the rules

  show = signal(false);
}
