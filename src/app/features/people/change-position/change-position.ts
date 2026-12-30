import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { ChangedPosition, Employee, PositionChange, PossibleManager } from '../../../core/models/employee.model';
import { JobTitle } from '../../../core/models/job-title.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// Gives an employee a job title in another position, up or down. Two steps in one dialog:
// the job title shows what will happen to everybody, and only then HR can save.
@Component({
  selector: 'app-change-position',
  imports: [FormError, Modal],
  templateUrl: './change-position.html',
  styleUrl: './change-position.css',
})
export class ChangePosition implements OnInit {
  employee = input.required<Employee>();
  changed = output<ChangedPosition>(); // the list shows who moved
  closed = output<void>();

  private employeeService = inject(EmployeeService);
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);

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

  // The people that HR really has to choose for.
  private toChoose = computed(() => this.plan()?.reports.filter((report) => report.possibleManagers.length > 1) ?? []);

  // One list for everybody, when two or more people have the same names to choose from.
  sharedManagers = computed<PossibleManager[]>(() => {
    const lists = this.toChoose().map((report) => report.possibleManagers);
    const names = (list: PossibleManager[]) => list.map((manager) => manager.employeeId).sort().join();
    return lists.length > 1 && lists.every((list) => names(list) === names(lists[0])) ? lists[0] : [];
  });

  // The person who is chosen for all of them now, or '' when they differ.
  sharedChoice = computed(() => {
    const chosen = new Set(this.toChoose().map((report) => this.choices()[report.employeeId]));
    return chosen.size === 1 ? [...chosen][0] : '';
  });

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

  // One name is chosen for HR. After a refused save, what HR chose stays when it still fits.
  private showPlan(plan: PositionChange): void {
    const choose = (managers: PossibleManager[], before = '') => {
      if (managers.length === 1) return managers[0].employeeId.toString();
      return managers.some((manager) => manager.employeeId.toString() === before) ? before : '';
    };

    this.managerId.set(choose(plan.possibleManagers, this.managerId()));
    const before = this.choices();
    this.choices.set(
      Object.fromEntries(
        plan.reports.map((report) => [report.employeeId, choose(report.possibleManagers, before[report.employeeId])]),
      ),
    );
    this.plan.set(plan);
  }

  chooseFor(employeeId: number, managerId: string): void {
    this.choices.update((choices) => ({ ...choices, [employeeId]: managerId }));
  }

  chooseForAll(managerId: string): void {
    for (const report of this.toChoose()) this.chooseFor(report.employeeId, managerId);
  }

  submit(event: Event): void {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    const plan = this.plan();
    if (!plan || this.submitting()) return;

    this.submitted.set(true);
    const missing = this.firstEmptyList(plan);
    if (missing) {
      document.getElementById(missing)?.focus(); // it can be out of sight in a long list
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const request = {
      jobTitleId: +this.jobTitleId(),
      managerEmployeeId: +this.managerId(),
      // Also the people with one name: when that changed meanwhile, the server refuses it
      // and does not save something that HR never saw.
      reports: plan.reports.map(({ employeeId }) => ({ employeeId, managerEmployeeId: +this.choices()[employeeId] })),
    };
    this.employeeService.changePosition(this.employee().employeeId, request).subscribe({
      next: (changed) => this.changed.emit(changed),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so the lists on the screen are old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
      },
    });
  }

  // The id of the first list where nobody is chosen.
  private firstEmptyList(plan: PositionChange): string | null {
    if (!this.managerId()) return 'managerId';
    const report = plan.reports.find(({ employeeId }) => !this.choices()[employeeId]);
    return report ? `report-${report.employeeId}` : null;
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
