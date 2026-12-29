import { Component, inject, input, OnInit, output, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { Employee } from '../../../core/models/employee.model';
import { User } from '../../../core/models/user.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { UserService } from '../../../core/services/user.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { EmployeePicker } from '../employee-picker/employee-picker';

// One dialog for both kinds of login: of an employee (with the choice of the employee),
// and of the first person in HR, who can't have an employee record yet.
@Component({
  selector: 'app-login-form',
  imports: [EmployeePicker, FormError, Modal, ReactiveFormsModule],
  templateUrl: './login-form.html',
  styleUrl: './login-form.css',
})
export class LoginForm implements OnInit {
  kind = input.required<'employee' | 'hr'>();
  forEmployee = input<Employee | null>(null); // already chosen, by a click on "needs a login" in the bell
  created = output<User>();
  closed = output<void>();

  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private confirm = inject(ConfirmService);
  private picker = viewChild(EmployeePicker);

  submitting = signal(false);
  submitted = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);
  employee = signal<Employee | null>(null);

  // The email that we filled in, to know whether the admin has changed it.
  private filledEmail = '';

  // The same rules as the backend. The password rules are those of "Change password".
  form = this.fb.nonNullable.group({
    userName: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9._-]{3,30}$/)]],
    email: ['', [Validators.email, Validators.maxLength(256)]],
    password: [
      '',
      [Validators.required, Validators.minLength(8), Validators.maxLength(128), Validators.pattern(/^(?=.*[A-Z])(?=.*[0-9])/)],
    ],
  });

  ngOnInit(): void {
    this.chooseEmployee(this.forEmployee());
  }

  // The server does not take the email from the employee record, so the form fills it.
  // What the admin typed stays. Only an email that we filled in goes with another employee.
  chooseEmployee(employee: Employee | null): void {
    this.employee.set(employee);
    const { email } = this.form.controls;
    if (email.value !== this.filledEmail) return;

    this.filledEmail = employee?.email ?? '';
    email.setValue(this.filledEmail);
  }

  submit(): void {
    if (this.submitting()) return;
    this.submitted.set(true);

    const employee = this.employee();
    if (this.form.invalid || (this.kind() === 'employee' && !employee)) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    const fields = { userName: v.userName, email: v.email.trim() || null, password: v.password };
    const create = employee
      ? this.userService.createForEmployee({ ...fields, employeeId: employee.employeeId })
      : this.userService.createHrAdmin(fields);

    create.subscribe({
      next: (user) => this.created.emit(user),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // The user name is taken, or the employee is not free any more. Look again who still needs a login.
        if (error.status === 409 || error.status === 422) this.picker()?.reload();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if ((this.form.dirty || this.employee() !== this.forEmployee()) && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
