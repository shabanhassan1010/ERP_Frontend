import { formatDate } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { ChangedOwner, Company, OwnerChange } from '../../../core/models/company.model';
import { Employee } from '../../../core/models/employee.model';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { EmployeePicker } from '../../../shared/components/employee-picker/employee-picker';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { Choices, firstEmptyList, pickManagers, ReportChoices, toRequest } from '../report-choices/report-choices';

// Gives a company another owner. The old one leaves the company, so HR sees everything first,
// and is asked once more before the save.
@Component({
  selector: 'app-change-owner',
  imports: [EmployeePicker, FormError, Modal, ReportChoices],
  templateUrl: './change-owner.html',
})
export class ChangeOwner {
  company = input.required<Company>();
  changed = output<ChangedOwner>(); // the list shows the new code, and who moved
  closed = output<void>();

  private companyService = inject(CompanyService);
  private confirm = inject(ConfirmService);

  readonly t = texts;
  readonly nameOf = nameOf;

  newOwner = signal<Employee | null>(null);

  // The date of this computer, as text like the server wants it. toISOString() would give the day in London.
  readonly today = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  changedOn = signal(this.today);
  // The server also refuses a day before one of the two started in the department of today. Only it knows that day.
  dateError = computed(() => {
    const t = texts().owner;
    const hireDate = this.newOwner()?.hireDate;
    if (!this.changedOn()) return t.dayMissing;
    if (this.changedOn() > this.today) return t.dayInFuture;
    if (hireDate && this.changedOn() < hireDate) return t.dayBeforeHire;
    return '';
  });

  // What the server says will happen. null = nobody is chosen yet, or the server refused it.
  plan = signal<OwnerChange | null>(null);
  loadingPlan = signal(false);
  planError = signal(''); // such as: the company has no owner yet

  choices = signal<Choices>({});

  submitting = signal(false);
  submitted = signal(false); // Change owner was pressed, so the empty lists turn red
  errorMessage = signal('');

  private planRequest?: Subscription;

  // Another person has other people under them, so nothing of the earlier choice stays.
  choose(person: Employee | null): void {
    this.newOwner.set(person);
    this.errorMessage.set('');
    this.submitted.set(false);
    this.choices.set({});
    this.loadPlan();
  }

  private loadPlan(): void {
    this.planRequest?.unsubscribe(); // the answer for the person chosen before
    this.plan.set(null);
    this.planError.set('');
    const person = this.newOwner();
    this.loadingPlan.set(!!person);
    if (!person) return;

    this.planRequest = this.companyService.getOwnerChange(this.company().companyId, person.employeeId).subscribe({
      next: (plan) => {
        // After a refused save, what HR chose stays when it still fits.
        this.choices.set(pickManagers(plan.reports, this.choices()));
        this.plan.set(plan);
        this.loadingPlan.set(false);
      },
      error: (error) => {
        // After a refused save the same reason is at the top of the form already.
        const reason = errorText(error);
        if (reason !== this.errorMessage()) this.planError.set(reason);
        this.loadingPlan.set(false);
      },
    });
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    const plan = this.plan();
    const person = this.newOwner();
    if (!plan || !person || this.submitting()) return;

    this.submitted.set(true);
    const missing = this.dateError() ? 'changedOn' : firstEmptyList(plan.reports, this.choices());
    if (missing) {
      document.getElementById(missing)?.focus(); // it can be out of sight in a long list
      return;
    }

    const t = texts().owner;
    const sure = await this.confirm.ask({
      title: t.sureTitle(nameOf(person), nameOf(this.company())),
      message: t.sureText(plan.oldOwner.nameEn),
      confirmText: t.change,
      cancelText: t.keep,
      danger: true,
    });
    if (sure) this.save(plan);
  }

  private save(plan: OwnerChange): void {
    this.submitting.set(true);
    this.errorMessage.set('');
    const request = {
      employeeId: plan.newOwner.employeeId,
      changedOn: this.changedOn(),
      reports: toRequest(plan.reports, this.choices()),
    };
    this.companyService.changeOwner(this.company().companyId, request).subscribe({
      next: (result) => this.changed.emit(result),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so what is on the screen is old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.newOwner() && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}

/*
   the new owner ──▶ GET owner-change ──┬── 422 ──▶ the reason, under the list of people
                                        ▼
        the old owner leaves, who moves to the new one, a manager for the people of the new one
                                        │ Change owner, and "are you sure?"
                                        ▼
              PUT owner ──┬── 200 ──▶ the list of companies says what happened
                          └── 400, 409, 422 ──▶ the message, and GET owner-change again
*/
