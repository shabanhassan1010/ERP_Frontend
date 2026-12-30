import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, filter, map, merge, Observable, of, switchMap, tap } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, personText, serverText, texts } from '../../../core/i18n/language';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { CreatedEmployee, Employee, PossibleManager } from '../../../core/models/employee.model';
import { JobTitle } from '../../../core/models/job-title.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepartmentService } from '../../../core/services/department.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for a new employee and for an edit. The list opens it with @if and closes it on an output.
@Component({
  selector: 'app-employee-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './employee-form.html',
})
export class EmployeeForm implements OnInit {
  employee = input.required<Employee | null>(); // null = a new one
  created = output<CreatedEmployee>(); // the list shows the new code, and who moved
  saved = output<void>(); // after an edit
  outdated = output<void>(); // somebody was faster, such as with a transfer, so the list is old
  closed = output<void>();

  private fb = inject(FormBuilder);
  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private departmentService = inject(DepartmentService);
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;
  readonly personText = personText;

  submitting = signal(false);
  errorMessage = signal('');
  companies = signal<Company[]>([]);
  departments = signal<Department[]>([]);
  jobTitles = signal<JobTitle[]>([]);

  managers = signal<PossibleManager[]>([]);
  loadingManagers = signal(false);
  managersError = signal(''); // such as: the company has no owner yet

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = this.fb.nonNullable.group({
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    nameAr: ['', Validators.maxLength(150)],
    companyId: ['', Validators.required], // only to find the department. It is not sent
    departmentId: ['', Validators.required],
    jobTitleId: ['', Validators.required],
    // Disabled = there is nobody to choose, and then it is not required either.
    managerEmployeeId: [{ value: '', disabled: true }, Validators.required],
    email: ['', [Validators.email, Validators.maxLength(256)]],
    hireDate: [''],
  });

  constructor() {
    const { companyId, departmentId, jobTitleId } = this.form.controls;

    // Another company has other departments. switchMap drops the answer of the company chosen before.
    companyId.valueChanges
      .pipe(
        tap(() => {
          this.departments.set([]);
          departmentId.setValue(''); // also empties the managers, below
        }),
        switchMap((id) => (id ? this.activeDepartments(id) : of([]))),
        takeUntilDestroyed(),
      )
      .subscribe((departments) => this.departments.set(departments));

    // The department and the job title together decide who the person can report to.
    merge(departmentId.valueChanges, jobTitleId.valueChanges)
      .pipe(
        // In an edit the department and the position stay, so the list stays too.
        filter(() => !this.employee()),
        tap(() => {
          // What the earlier choice left: its list, its message, and its request that switchMap stops.
          this.showManagers([]);
          this.managersError.set('');
          this.loadingManagers.set(false);
        }),
        switchMap(() =>
          departmentId.value && jobTitleId.value
            ? this.possibleManagers(+departmentId.value, +jobTitleId.value)
            : of([]),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((managers) => this.showManagers(managers));
  }

  ngOnInit(): void {
    this.jobTitleService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => this.jobTitles.set(this.allowedJobTitles(page.items)),
      error: (error) => this.errorMessage.set(errorText(error)),
    });

    const employee = this.employee();
    if (employee) {
      this.fill(employee);
      this.possibleManagers(employee.departmentId, employee.jobTitleId).subscribe((managers) =>
        this.showManagers(managers),
      );
      return; // the company and the department stay, so no dropdowns for them
    }

    this.companyService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => this.companies.set(page.items),
      error: (error) => this.errorMessage.set(errorText(error)),
    });
  }

  private fill(employee: Employee): void {
    this.form.setValue(
      {
        nameEn: employee.nameEn,
        nameAr: employee.nameAr ?? '',
        companyId: employee.companyId.toString(),
        departmentId: employee.departmentId.toString(),
        jobTitleId: employee.jobTitleId.toString(),
        managerEmployeeId: employee.managerEmployeeId?.toString() ?? '',
        email: employee.email ?? '',
        hireDate: employee.hireDate ?? '',
      },
      // Nothing was chosen by a person here, so the dropdowns must not load or clear anything.
      { emitEvent: false },
    );
  }

  // An edit accepts only titles of the same position. Another position is the dialog change-position.
  private allowedJobTitles(jobTitles: JobTitle[]): JobTitle[] {
    const employee = this.employee();
    return employee ? jobTitles.filter((title) => title.positionLevel === employee.positionLevel) : jobTitles;
  }

  // Shows the list, and chooses for HR when there is nothing to choose.
  private showManagers(managers: PossibleManager[]): void {
    this.managers.set(managers);
    const control = this.form.controls.managerEmployeeId;
    const employee = this.employee();

    if (!employee) control.setValue(managers.length === 1 ? managers[0].employeeId.toString() : '');

    // In an edit the manager of today can always stay, also when that person is not in the list any more.
    if (managers.length > 0 || employee?.managerEmployeeId) control.enable();
    else control.disable();
  }

  private possibleManagers(departmentId: number, jobTitleId: number): Observable<PossibleManager[]> {
    this.loadingManagers.set(true);
    this.managersError.set('');

    return this.employeeService.getPossibleManagers(departmentId, jobTitleId).pipe(
      // Caught here and not outside: an error would end valueChanges, and the next choice would do nothing.
      catchError((error) => {
        this.managersError.set(errorText(error));
        return of([]);
      }),
      tap(() => this.loadingManagers.set(false)),
    );
  }

  private activeDepartments(companyId: string): Observable<Department[]> {
    return this.departmentService.getPage({ ...DEFAULT_DEPARTMENT_FILTERS, ...FOR_DROPDOWN, companyId }).pipe(
      map((page) => page.items),
      catchError((error) => {
        this.errorMessage.set(errorText(error));
        return of([]);
      }),
    );
  }

  // Read by the template. An owner has no "Reports to" field.
  isOwner(): boolean {
    const id = +this.form.controls.jobTitleId.value;
    const chosen = this.jobTitles().find((title) => title.jobTitleId === id);
    return (chosen?.positionLevel ?? this.employee()?.positionLevel) === 'Owner';
  }

  hasJobTitle(jobTitleId: number): boolean {
    return this.jobTitles().some((title) => title.jobTitleId === jobTitleId);
  }

  hasManager(employeeId: number): boolean {
    return this.managers().some((manager) => manager.employeeId === employeeId);
  }

  submit(): void {
    if (this.loadingManagers()) return; // who the person reports to is not known yet
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    // A PUT saves a missing field as empty, so every field is always sent.
    const fields = {
      jobTitleId: +v.jobTitleId,
      nameEn: v.nameEn.trim(),
      nameAr: v.nameAr.trim() || null,
      email: v.email.trim() || null,
      hireDate: v.hireDate || null,
      managerEmployeeId: v.managerEmployeeId ? +v.managerEmployeeId : null,
    };

    const employee = this.employee();
    if (employee) {
      this.employeeService.update(employee.employeeId, fields).subscribe({
        next: (response) => {
          this.toast.success(serverText(response.message));
          this.saved.emit();
        },
        error: (error) => this.showError(error),
      });
    } else {
      this.employeeService.create({ ...fields, departmentId: +v.departmentId }).subscribe({
        next: (created) => this.created.emit(created),
        error: (error) => this.showError(error),
      });
    }
  }

  // Such as 409: the company already has an owner. Or 422: the department already has a manager. The dialog stays open, with what was typed.
  private showError(error: Parameters<typeof errorText>[0]): void {
    this.errorMessage.set(errorText(error));
    this.submitting.set(false);
    if (this.employee() && error.status === 409) this.outdated.emit();
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}

/*
   company ──▶ departments of the company
                    │
        department + job title ──▶ GET /employees/possible-managers
                                          │
                 ┌────────────────┬───────┴────────┬──────────────────┐
              nobody           one person     two or more            422
           (an owner)          chosen for     HR has to         no owner yet:
         no field at all          HR            choose        shows the message
*/
