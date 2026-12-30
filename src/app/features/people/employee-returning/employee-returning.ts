import { formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { errorText } from '../../../core/http-error';
import { dateText, nameOf, texts } from '../../../core/i18n/language';
import { Employee, EmployeeStatus, Returning } from '../../../core/models/employee.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { ManagerField, pickManager } from '../manager-field/manager-field';

// HR records that somebody came back: the same record, code, department and job title.
// Only the manager is chosen again, because the old one may have left too.
@Component({
  selector: 'app-employee-returning',
  imports: [FormError, ManagerField, Modal],
  templateUrl: './employee-returning.html',
})
export class EmployeeReturning implements OnInit {
  employee = input.required<Employee>();
  returned = output<EmployeeStatus>(); // the list shows who moved
  outdated = output<void>(); // the server refused it, so the list may be old
  closed = output<void>();

  private employeeService = inject(EmployeeService);
  private confirm = inject(ConfirmService);

  readonly t = texts;
  readonly nameOf = nameOf;
  readonly dateText = dateText;

  // The date of this computer, as text like the server wants it. toISOString() would give the day in London.
  readonly today = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  returnedOn = signal(this.today);

  // What the server says will happen. null = not loaded yet, or the server refused it.
  plan = signal<Returning | null>(null);
  loading = signal(true);
  canRetry = signal(false);
  managerId = signal('');

  leftOn = computed(() => this.plan()?.leftOn ?? this.employee().leftOn);
  dateError = computed(() => {
    const t = texts().employees;
    const leftOn = this.leftOn();
    if (!this.returnedOn()) return t.firstDayMissing;
    if (this.returnedOn() > this.today) return t.firstDayInFuture;
    if (leftOn && this.returnedOn() < leftOn) return t.firstDayBeforeLeaving;
    return '';
  });

  submitting = signal(false);
  submitted = signal(false); // Activate was pressed, so an empty list turns red
  errorMessage = signal('');
  touched = false; // HR changed something, so closing asks first

  ngOnInit(): void {
    this.loadPlan();
  }

  retry(): void {
    this.errorMessage.set('');
    this.loadPlan();
  }

  private loadPlan(): void {
    this.plan.set(null);
    this.canRetry.set(false);
    this.loading.set(true);
    this.employeeService.getReturning(this.employee().employeeId).subscribe({
      next: (plan) => {
        this.managerId.set(pickManager(plan.possibleManagers, this.managerId()));
        this.plan.set(plan);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.canRetry.set(error.status !== 422); // a rule says no: trying again gives the same answer
        this.loading.set(false);
        if ([404, 422].includes(error.status)) this.outdated.emit();
      },
    });
  }

  submit(event: Event): void {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    if (!this.plan() || this.submitting()) return;

    this.submitted.set(true);
    if (this.dateError() || !this.managerId()) {
      document.getElementById(this.dateError() ? 'returnedOn' : 'managerId')?.focus();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const request = { returnedOn: this.returnedOn(), managerEmployeeId: +this.managerId() };
    this.employeeService.activate(this.employee().employeeId, request).subscribe({
      next: (status) => this.returned.emit(status),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so the names on the screen are old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.touched && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}

/*
   Activate ──▶ GET returning ──┬── 422 ──▶ the reason, such as: the department still has a manager
                                │
                                ▼
           the first day back, who they report to, and who moves to them
                                │ Activate
                                ▼
            POST activate ──┬── 200 ──▶ the list shows who moved. The login stays disabled
                            └── 400, 409, 422 ──▶ the message, and GET returning again
*/
