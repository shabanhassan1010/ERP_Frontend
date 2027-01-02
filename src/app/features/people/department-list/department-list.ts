import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { Branch } from '../../../core/models/branch.model';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_DEPARTMENT_FILTERS, Department, DepartmentFilters } from '../../../core/models/department.model';
import { DEFAULT_LIST_FILTERS } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { BranchService } from '../../../core/services/branch.service';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepartmentService } from '../../../core/services/department.service';
import { ToastService } from '../../../core/services/toast.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { RowMenu } from '../../../shared/components/row-menu/row-menu';
import { DepartmentForm } from '../department-form/department-form';

@Component({
  selector: 'app-department-list',
  imports: [DepartmentForm, ListFiltersBar, Names, Pager, RowMenu],
  templateUrl: './department-list.html',
})
export class DepartmentList implements OnInit {
  private departmentService = inject(DepartmentService);
  private companyService = inject(CompanyService);
  private branchService = inject(BranchService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  canEdit = inject(AuthService).canEditOrganisation;

  readonly t = texts;
  readonly nameOf = nameOf;

  filters = signal<DepartmentFilters>({ ...DEFAULT_DEPARTMENT_FILTERS });
  items = signal<Department[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The form: 'new', the row to edit, or null = closed.
  editing = signal<Department | 'new' | null>(null);
  // The row whose status is being changed, so its button can't be pressed twice.
  busyId = signal<number | null>(null);

  // For the dropdowns of the filters. Inactive ones too: their rows can still be looked up.
  companies = signal<Company[]>([]);
  branches = signal<Branch[]>([]);

  // Why a dropdown of the filters is empty. The list has its own message.
  filterError = signal('');

  hasActiveFilters = computed(() => {
    const { search, isActive, companyId, branchId } = this.filters();
    return !!(search || isActive || companyId || branchId);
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
    if (companyId) this.loadBranches(companyId);
  }

  load(): void {
    // Stop the older request: a slow old answer must not replace a newer one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.request = this.departmentService.getPage(this.filters()).subscribe({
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
  patchFilters(changes: Partial<DepartmentFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  // The branches belong to the company, so another company clears the chosen branch.
  chooseCompany(companyId: string): void {
    this.patchFilters({ companyId, branchId: '' });
    this.branches.set([]);
    this.filterError.set('');
    if (companyId) this.loadBranches(companyId);
  }

  private loadBranches(companyId: string): void {
    this.branchService.getPage({ ...DEFAULT_LIST_FILTERS, companyId, pageSize: 100 }).subscribe({
      next: (page) => {
        // The person may have chosen another company before this answer came.
        if (this.filters().companyId === companyId) this.branches.set(page.items);
      },
      error: (error) => this.filterError.set(errorText(error)),
    });
  }

  clearFilters(): void {
    this.branches.set([]);
    this.patchFilters({ ...DEFAULT_DEPARTMENT_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  onSaved(): void {
    this.editing.set(null);
    this.load();
  }

  async setActive(department: Department, isActive: boolean): Promise<void> {
    if (!isActive) {
      const sure = await this.confirm.ask({
        title: texts().list.deactivateTitle(nameOf(department)),
        message: texts().departments.deactivateText,
        confirmText: texts().list.deactivate,
        cancelText: texts().list.keepActive,
        danger: true,
      });
      if (!sure) return;
    }

    this.editing.set(null); // the button is also in the form
    this.busyId.set(department.departmentId);
    this.departmentService.setActive(department.departmentId, isActive).subscribe({
      next: (response) => {
        // Only this row changes, so it stays in its place and the person sees the new status.
        this.items.update((items) =>
          items.map((item) => (item.departmentId === department.departmentId ? response.data : item)),
        );
        this.toast.success(serverText(response.message));
        this.busyId.set(null);
      },
      error: () => this.busyId.set(null), // errorInterceptor shows the reason
    });
  }
}
