import { Component, inject, input, output, signal, viewChild } from '@angular/core';
import { errorText } from '../../../core/http-error';
import { serverText, texts } from '../../../core/i18n/language';
import { Employee } from '../../../core/models/employee.model';
import { User } from '../../../core/models/user.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { UserService } from '../../../core/services/user.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { RichText } from '../../../shared/components/rich-text/rich-text';
import { EmployeePicker } from '../../../shared/components/employee-picker/employee-picker';

// Ties a login that was made before its employee record, such as the first HR login, to that record.
@Component({
  selector: 'app-link-employee',
  imports: [EmployeePicker, FormError, Modal, RichText],
  templateUrl: './link-employee.html',
})
export class LinkEmployee {
  user = input.required<User>();
  linked = output<User>();
  outdated = output<void>(); // the server refused it, so the list behind may be old
  closed = output<void>();

  private userService = inject(UserService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private picker = viewChild.required(EmployeePicker);

  readonly t = texts;

  submitting = signal(false);
  submitted = signal(false);
  errorMessage = signal('');
  employee = signal<Employee | null>(null);

  submit(event: Event): void {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    if (this.submitting()) return;
    this.submitted.set(true);

    const employee = this.employee();
    if (!employee) return;

    this.submitting.set(true);
    this.errorMessage.set('');
    this.userService.linkEmployee(this.user().id, employee.employeeId).subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.linked.emit(response.data);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Another admin was faster: with this employee, or with this login.
        if (error.status === 409 || error.status === 422) {
          this.picker().reload();
          this.outdated.emit();
        }
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.employee() && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
