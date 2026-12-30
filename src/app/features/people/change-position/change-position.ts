import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { ChangedPosition, Employee, PositionChange } from '../../../core/models/employee.model';
import { JobTitle } from '../../../core/models/job-title.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { ManagerField, pickManager } from '../manager-field/manager-field';
import { firstEmptyList, pickManagers, ReportChoices, toRequest } from '../report-choices/report-choices';

// Gives an employee a job title in another position, up or down. Two steps in one dialog:
// the job title shows what will happen to everybody, and only then HR can save.
@Component({
  selector: 'app-change-position',
  imports: [FormError, ManagerField, Modal, ReportChoices],
  templateUrl: './change-position.html',
})
export class ChangePosition implements OnInit {
  employee = input.required<Employee>();
  changed = output<ChangedPosition>(); // the list shows who moved
  outdated = output<void>(); // somebody was faster, such as with a transfer, so the list is old
  closed = output<void>();

  private employeeService = inject(EmployeeService);
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);

  readonly t = texts;
  readonly nameOf = nameOf;

  jobTitles = signal<JobTitle[]>([]);
  loadingTitles = signal(true);
  jobTitleId = signal('');

  // What the server says will happen. null = no job title yet, or the server refused it.
  plan = signal<PositionChange | null>(null);
  loadingPlan = signal(false);
  planError = signal(''); // such as: the department still has a manager

  managerId = signal(''); // who the person reports to
  choices = signal<Record<number, string>>({}); // who each person under them reports to: employeeId → managerId

  submitting = signal(false);
  submitted = signal(false); // Save was pressed, so the empty lists turn red
  errorMessage = signal('');

  private request?: Subscription;

  ngOnInit(): void {
    this.jobTitleService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => {
        // The same position is an edit, and an owner is not changed here.
        const now = this.employee().positionLevel;
        this.jobTitles.set(page.items.filter((title) => title.positionLevel !== now && title.positionLevel !== 'Owner'));
        this.loadingTitles.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loadingTitles.set(false);
      },
    });
  }

  chooseJobTitle(id: string): void {
    this.jobTitleId.set(id);
    this.errorMessage.set('');
    this.submitted.set(false);
    this.managerId.set('');
    this.choices.set({});
    this.loadPlan();
  }

  private loadPlan(): void {
    this.request?.unsubscribe(); // the answer for the job title chosen before
    this.plan.set(null);
    this.planError.set('');
    this.loadingPlan.set(!!this.jobTitleId());
    if (!this.jobTitleId()) return;

    this.request = this.employeeService.getPositionChange(this.employee().employeeId, +this.jobTitleId()).subscribe({
      next: (plan) => {
        this.showPlan(plan);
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

  // After a refused save, what HR chose stays when it still fits.
  private showPlan(plan: PositionChange): void {
    this.managerId.set(pickManager(plan.possibleManagers, this.managerId()));
    this.choices.set(pickManagers(plan.reports, this.choices()));
    this.plan.set(plan);
  }

  submit(event: Event): void {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    const plan = this.plan();
    if (!plan || this.submitting()) return;

    this.submitted.set(true);
    const missing = this.managerId() ? firstEmptyList(plan.reports, this.choices()) : 'managerId';
    if (missing) {
      document.getElementById(missing)?.focus(); // it can be out of sight in a long list
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const request = {
      jobTitleId: +this.jobTitleId(),
      managerEmployeeId: +this.managerId(),
      reports: toRequest(plan.reports, this.choices()),
    };
    this.employeeService.changePosition(this.employee().employeeId, request).subscribe({
      next: (changed) => this.changed.emit(changed),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so the lists on the screen are old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
        if (error.status === 409) this.outdated.emit();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.jobTitleId() && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}

/*
   job title ──▶ GET position-change ──┬── 422 ──▶ the reason, under the job title
                                       │
                                       ▼
              who the person reports to, the people under them, who moves to them
                                       │ Save
                                       ▼
                 PUT position ──┬── 200 ──▶ the list shows who moved
                                └── 400, 409, 422 ──▶ the message, and position-change again
*/
