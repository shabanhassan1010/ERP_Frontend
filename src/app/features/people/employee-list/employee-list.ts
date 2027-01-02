import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { dateText, nameOf, texts } from '../../../core/i18n/language';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { DEFAULT_EMPLOYEE_FILTERS, Employee, EmployeeFilters, EmployeeStatus } from '../../../core/models/employee.model';
import { DEFAULT_LIST_FILTERS } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { DepartmentService } from '../../../core/services/department.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { RichText } from '../../../shared/components/rich-text/rich-text';
import { RowMenu } from '../../../shared/components/row-menu/row-menu';
import { ChangePosition } from '../change-position/change-position';
import { EmployeeForm } from '../employee-form/employee-form';
import { EmployeeLeaving } from '../employee-leaving/employee-leaving';
import { EmployeeReturning } from '../employee-returning/employee-returning';
import { EmployeeTransfer } from '../employee-transfer/employee-transfer';

// What a dialog has just done. A new employee, another position, a transfer, leaving and
// coming back all answer with the employee and the people who have another manager now.
type Done = EmployeeStatus & { what: 'added' | 'moved' | 'transferred' | 'left' | 'back' };

@Component({
  selector: 'app-employee-list',
  imports: [ChangePosition, EmployeeForm, EmployeeLeaving, EmployeeReturning, EmployeeTransfer, ListFiltersBar, Names, Pager, RichText, RowMenu],
  templateUrl: './employee-list.html',
})
export class EmployeeList implements OnInit {
  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private departmentService = inject(DepartmentService);

  private auth = inject(AuthService);

  canEdit = this.auth.canEditOrganisation;
  myEmployeeId = this.auth.employeeId; // nobody deactivates themselves

  readonly t = texts;
  readonly nameOf = nameOf;
  readonly dateText = dateText;

  filters = signal<EmployeeFilters>({ ...DEFAULT_EMPLOYEE_FILTERS });
  items = signal<Employee[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The dialogs. null = closed.
  editing = signal<Employee | 'new' | null>(null);
  moving = signal<Employee | null>(null); // to another position
  transferring = signal<Employee | null>(null); // to another department
  leaving = signal<Employee | null>(null);
  returning = signal<Employee | null>(null);

  // The message about the last change. It stays until HR closes it, because a toast is gone before
  // somebody has read the new code and the names of the people who moved.
  done = signal<Done | null>(null);

  // For the dropdowns of the filters. Inactive ones too: their people can still be looked up.
  companies = signal<Company[]>([]);
  departments = signal<Department[]>([]);

  // Why a dropdown of the filters is empty. The list has its own message.
  filterError = signal('');

  hasActiveFilters = computed(() => {
    const { search, isActive, companyId, departmentId } = this.filters();
    return !!(search || isActive !== DEFAULT_EMPLOYEE_FILTERS.isActive || companyId || departmentId);
  });

  private request?: Subscription;

  // From the form. Both have their own questions, such as the last day.
  changeStatus(employee: Employee): void {
    this.editing.set(null);
    (employee.isActive ? this.leaving : this.returning).set(employee);
  }

  ngOnInit(): void {
    this.load();
    this.loadFilterChoices();
  }

  // Also after "Try again": when the server was stopped, the dropdowns are empty too.
  loadFilterChoices(): void {
    this.filterError.set('');
    this.companyService.getPage({ ...DEFAULT_LIST_FILTERS, pageSize: 100 }).subscribe({
      next: (page) => this.companies.set(page.items),
      error: (error) => this.filterError.set(errorText(error)),
    });

    const { companyId } = this.filters();
    if (companyId) this.loadDepartments(companyId);
  }

  load(): void {
    // Stop the older request: a slow old answer must not replace a newer one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.request = this.employeeService.getPage(this.filters()).subscribe({
      next: (page) => {
        // The rows became fewer, and this page does not exist any more.
        if (page.items.length === 0 && page.page > 1) return this.goToPage(1);

        this.items.set(page.items);
        this.refreshDialogs();
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  // After "somebody was faster" the open dialog also shows the new department and code of its person.
  private refreshDialogs(): void {
    for (const dialog of [this.moving, this.transferring, this.leaving, this.returning]) {
      const row = this.items().find(({ employeeId }) => employeeId === dialog()?.employeeId);
      if (row) dialog.set(row);
    }
  }

  // Another filter gives another list, so it starts again at page 1.
  patchFilters(changes: Partial<EmployeeFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  // The departments belong to the company, so another company clears the chosen department.
  chooseCompany(companyId: string): void {
    this.patchFilters({ companyId, departmentId: '' });
    this.departments.set([]);
    this.filterError.set('');
    if (companyId) this.loadDepartments(companyId);
  }

  private loadDepartments(companyId: string): void {
    this.departmentService.getPage({ ...DEFAULT_DEPARTMENT_FILTERS, companyId, pageSize: 100 }).subscribe({
      next: (page) => {
        // The person may have chosen another company before this answer came.
        if (this.filters().companyId === companyId) this.departments.set(page.items);
      },
      error: (error) => this.filterError.set(errorText(error)),
    });
  }

  clearFilters(): void {
    this.departments.set([]);
    this.patchFilters({ ...DEFAULT_EMPLOYEE_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  // The whole list again, not only one row: the people who moved have another manager now.
  onDone(what: Done['what'], result: EmployeeStatus): void {
    this.done.set({ what, ...result });
    this.moving.set(null);
    this.transferring.set(null);
    this.leaving.set(null);
    this.returning.set(null);
    this.onSaved();
  }

  onSaved(): void {
    this.editing.set(null);
    this.load();
  }
}
