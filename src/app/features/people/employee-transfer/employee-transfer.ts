import { formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { Employee, EmployeeStatus, PositionChange } from '../../../core/models/employee.model';
import { JobTitle } from '../../../core/models/job-title.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepartmentService } from '../../../core/services/department.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';
import { ManagerField, pickManager } from '../manager-field/manager-field';
import { Choices, firstEmptyList, pickManagers, ReportChoices, toRequest } from '../report-choices/report-choices';

// Moves an employee to another department, also of another company. Two steps in one dialog:
// the department and the job title show what will happen to everybody, and only then HR can save.
@Component({
  selector: 'app-employee-transfer',
  imports: [FormError, ManagerField, Modal, ReportChoices],
  templateUrl: './employee-transfer.html',
})
export class EmployeeTransfer implements OnInit {
  employee = input.required<Employee>();
  transferred = output<EmployeeStatus>(); // the list shows the new code, and who moved
  outdated = output<void>(); // somebody was faster, so the list is old
  closed = output<void>();

  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private departmentService = inject(DepartmentService);
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);

  readonly t = texts;
  readonly nameOf = nameOf;

  companies = signal<Company[]>([]);
  jobTitles = signal<JobTitle[]>([]);
  private activeDepartments = signal<Department[]>([]);
  departments = computed(() =>
    this.activeDepartments().filter((department) => department.departmentId !== this.employee().departmentId),
  );
  loadingDepartments = signal(false);

  companyId = signal(''); // only to find the department. It is not sent
  departmentId = signal('');
  jobTitleId = signal('');

  // The date of this computer, as text like the server wants it. toISOString() would give the day in London.
  readonly today = formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  transferredOn = signal(this.today);
  // The server also refuses a day before the start in the department of today. Only it knows that day.
  dateError = computed(() => {
    const t = texts().employees;
    const { hireDate } = this.employee();
    if (!this.transferredOn()) return t.transferDayMissing;
    if (this.transferredOn() > this.today) return t.transferDayInFuture;
    if (hireDate && this.transferredOn() < hireDate) return t.transferDayBeforeHire;
    return '';
  });

  // What the server says will happen. null = not everything is chosen yet, or the server refused it.
  plan = signal<PositionChange | null>(null);
  loadingPlan = signal(false);
  planError = signal(''); // such as: the department still has a manager

  managerId = signal('');
  choices = signal<Choices>({});

  submitting = signal(false);
  submitted = signal(false); // Transfer was pressed, so the empty lists turn red
  errorMessage = signal('');
  touched = false; // HR changed something, so closing asks first

  private departmentsRequest?: Subscription;
  private planRequest?: Subscription;

  ngOnInit(): void {
    const { companyId, jobTitleId } = this.employee();

    // Most people stay in their company and keep their job title, so both are chosen already.
    this.companyService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => {
        this.companies.set(page.items);
        if (page.items.some((company) => company.companyId === companyId)) this.showCompany(companyId.toString());
      },
      error: (error) => this.errorMessage.set(errorText(error)),
    });

    this.jobTitleService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => {
        this.jobTitles.set(page.items.filter((title) => title.positionLevel !== 'Owner'));
        if (!this.jobTitles().some((title) => title.jobTitleId === jobTitleId)) return; // not active any more
        this.jobTitleId.set(jobTitleId.toString());
        this.loadPlan(); // the department can be chosen before this answer comes
      },
      error: (error) => this.errorMessage.set(errorText(error)),
    });
  }

  chooseCompany(id: string): void {
    this.touched = true;
    this.showCompany(id);
  }

  // Another company has other departments.
  private showCompany(id: string): void {
    this.companyId.set(id);
    this.departmentId.set('');
    this.activeDepartments.set([]);
    this.newPlan();

    this.departmentsRequest?.unsubscribe(); // the answer for the company chosen before
    this.loadingDepartments.set(!!id);
    if (!id) return;

    this.departmentsRequest = this.departmentService
      .getPage({ ...DEFAULT_DEPARTMENT_FILTERS, ...FOR_DROPDOWN, companyId: id })
      .subscribe({
        next: (page) => {
          this.activeDepartments.set(page.items);
          this.loadingDepartments.set(false);
        },
        error: (error) => {
          this.errorMessage.set(errorText(error));
          this.loadingDepartments.set(false);
        },
      });
  }

  chooseDepartment(id: string): void {
    this.touched = true;
    this.departmentId.set(id);
    this.newPlan();
  }

  chooseJobTitle(id: string): void {
    this.touched = true;
    this.jobTitleId.set(id);
    this.newPlan();
  }

  // Another place has other managers, so nothing of the earlier choice stays.
  private newPlan(): void {
    this.errorMessage.set('');
    this.submitted.set(false);
    this.managerId.set('');
    this.choices.set({});
    this.loadPlan();
  }

  private loadPlan(): void {
    this.planRequest?.unsubscribe(); // the answer for what was chosen before
    this.plan.set(null);
    this.planError.set('');
    const ready = !!this.departmentId() && !!this.jobTitleId();
    this.loadingPlan.set(ready);
    if (!ready) return;

    this.planRequest = this.employeeService
      .getTransfer(this.employee().employeeId, +this.departmentId(), +this.jobTitleId())
      .subscribe({
        next: (plan) => {
          // After a refused save, what HR chose stays when it still fits.
          this.managerId.set(pickManager(plan.possibleManagers, this.managerId()));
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

  submit(event: Event): void {
    event.preventDefault(); // no Angular form here, so the browser would reload the page
    const plan = this.plan();
    if (!plan || this.submitting()) return;

    this.submitted.set(true);
    const missing = this.firstMissing(plan);
    if (missing) {
      document.getElementById(missing)?.focus(); // it can be out of sight in a long list
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const request = {
      departmentId: +this.departmentId(),
      jobTitleId: +this.jobTitleId(),
      transferredOn: this.transferredOn(),
      managerEmployeeId: +this.managerId(),
      reports: toRequest(plan.reports, this.choices()),
    };
    this.employeeService.transfer(this.employee().employeeId, request).subscribe({
      next: (status) => this.transferred.emit(status),
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody changed the people meanwhile, so the lists on the screen are old.
        if ([400, 409, 422].includes(error.status)) this.loadPlan();
        if (error.status === 409) this.outdated.emit();
      },
    });
  }

  private firstMissing(plan: PositionChange): string | null {
    if (this.dateError()) return 'transferredOn';
    if (!this.managerId()) return 'managerId';
    return firstEmptyList(plan.reports, this.choices());
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.touched && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}

/*
   company ──▶ its departments, without the one of today
                    │
        department + job title ──▶ GET transfer ──┬── 422 ──▶ the reason, under the job title
                                                   ▼
        who the person reports to, a manager for the people who stay behind, who moves to the person
                                                   │ Transfer
                                                   ▼
              POST transfer ──┬── 200 ──▶ the list shows the new code and who moved
                              └── 400, 409, 422 ──▶ the message, and GET transfer again
*/
