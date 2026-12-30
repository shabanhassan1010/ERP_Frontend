import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { ChangedPosition, CreatedEmployee, DEFAULT_EMPLOYEE_FILTERS, Employee, EmployeeFilters } from '../../../core/models/employee.model';
import { DEFAULT_LIST_FILTERS } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { DepartmentService } from '../../../core/services/department.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Pager } from '../../../shared/components/pager/pager';
import { ChangePosition } from '../change-position/change-position';
import { EmployeeForm } from '../employee-form/employee-form';

// No "Deactivate" and no transfer here: the backend has no endpoint for them yet (HR-04, HR-05).
@Component({
  selector: 'app-employee-list',
  imports: [ChangePosition, DatePipe, EmployeeForm, ListFiltersBar, Pager],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  private employeeService = inject(EmployeeService);
  private companyService = inject(CompanyService);
  private departmentService = inject(DepartmentService);

  canEdit = inject(AuthService).canEditOrganisation;

  filters = signal<EmployeeFilters>({ ...DEFAULT_EMPLOYEE_FILTERS });
  items = signal<Employee[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The form dialog: 'new', the row to edit, or null = closed.
  editing = signal<Employee | 'new' | null>(null);

  // The last added employee. It stays until HR closes it, because a toast is gone before
  // somebody has read the new code and the names of the people who moved.
  added = signal<CreatedEmployee | null>(null);

  // The dialog "Change position", and what it did. This message stays too.
  moving = signal<Employee | null>(null);
  changed = signal<ChangedPosition | null>(null);

  // For the dropdowns of the filters. Inactive ones too: their people can still be looked up.
  companies = signal<Company[]>([]);
  departments = signal<Department[]>([]);

  // Why a dropdown of the filters is empty. The list has its own message.
  filterError = signal('');

  hasActiveFilters = computed(() => {
    const { search, isActive, companyId, departmentId } = this.filters();
    return !!(search || isActive || companyId || departmentId);
  });

  private request?: Subscription;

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
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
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
  onCreated(created: CreatedEmployee): void {
    this.changed.set(null); // one message at a time
    this.added.set(created);
    this.onSaved();
  }

  onChanged(changed: ChangedPosition): void {
    this.added.set(null);
    this.changed.set(changed);
    this.moving.set(null);
    this.load();
  }

  onSaved(): void {
    this.editing.set(null);
    this.load();
  }
}
