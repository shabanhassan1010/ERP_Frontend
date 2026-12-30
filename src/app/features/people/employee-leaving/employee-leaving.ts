import { formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { Employee, EmployeeStatus, Leaving } from '../../../core/models/employee.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { Choices, firstEmptyList, pickManagers, ReportChoices, toRequest } from '../report-choices/report-choices';

// HR records that somebody left the company. The dialog first shows who needs another manager.
@Component({
  selector: 'app-employee-leaving',
  imports: [FormError, Modal, ReportChoices],
  templateUrl: './employee-leaving.html',
})
export class EmployeeLeaving implements OnInit {
  employee = input.required<Employee>();
  left = output<EmployeeStatus>(); // the list shows who moved
  outdated = output<void>(); // the server refused it, so the list may be old
  closed = output<void>();

  private employeeService = inject(EmployeeService);
  private confirm = inject(ConfirmService);

  readonly t = texts;
  readonly nameOf = nameOf;

  // The date of this computer, as text like the server wants it. toISOString() would give the day in London.
  readonly today = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  leftOn = signal(this.today);
  dateError = computed(() => {
    const t = texts().employees;
    const { hireDate } = this.employee();
    if (!this.leftOn()) return t.lastDayMissing;
    if (this.leftOn() > this.today) return t.lastDayInFuture;
    if (hireDate && this.leftOn() < hireDate) return t.lastDayBeforeHire;
    return '';
  });

  // Who is under this person. null = not loaded yet, or the server refused it.
  plan = signal<Leaving | null>(null);
  loading = signal(true);
  canRetry = signal(false);
  choices = signal<Choices>({});

  submitting = signal(false);
  submitted = signal(false); // Deactivate was pressed, so the empty lists turn red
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
    this.employeeService.getLeaving(this.employee().employeeId).subscribe({
      next: (plan) => {
        this.choices.set(pickManagers(plan.reports, this.choices()));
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
    const plan = this.plan();
    if (!plan || this.submitting()) return;

    this.submitted.set(true);
    const missing = this.dateError() ? 'leftOn' : firstEmptyList(plan.reports, this.choices());
    if (missing) {
      document.getElementById(missing)?.focus(); // it can be out of sight in a long list
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const request = { leftOn: this.leftOn(), reports: toRequest(plan.reports, this.choices()) };
    this.employeeService.deactivate(this.employee().employeeId, request).subscribe({
      next: (status) => this.left.emit(status),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so the lists on the screen are old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
        if (error.status === 409) this.outdated.emit(); // such as: just moved to another department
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
   Deactivate ──▶ GET leaving ──┬── 422 ──▶ the reason: the owner, yourself, or not active already
                                │
                                ▼
              the last working day, and a manager for everybody under them
                                │ Deactivate
                                ▼
          POST deactivate ──┬── 200 ──▶ the list shows who moved. The login is disabled
                            └── 400, 409, 422 ──▶ the message, and GET leaving again
*/
