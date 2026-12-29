import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { Company } from '../../../core/models/company.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Pager } from '../../../shared/components/pager/pager';
import { CompanyForm } from '../company-form/company-form';

@Component({
  selector: 'app-company-list',
  imports: [CompanyForm, ListFiltersBar, Pager],
  templateUrl: './company-list.html',
})
export class CompanyList implements OnInit {
  private companyService = inject(CompanyService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  canEdit = inject(AuthService).canEditOrganisation;

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<Company[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The form dialog: 'new', the row to edit, or null = closed.
  editing = signal<Company | 'new' | null>(null);
  // The row whose status is being changed, so its button can't be pressed twice.
  busyId = signal<number | null>(null);

  hasActiveFilters = computed(() => {
    const { search, isActive } = this.filters();
    return !!(search || isActive);
  });

  private request?: Subscription;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    // Stop the older request: a slow old answer must not replace a newer one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.request = this.companyService.getPage(this.filters()).subscribe({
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
  patchFilters(changes: Partial<ListFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  clearFilters(): void {
    this.patchFilters({ ...DEFAULT_LIST_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  onSaved(): void {
    this.editing.set(null);
    this.load();
  }

  async setActive(company: Company, isActive: boolean): Promise<void> {
    if (!isActive) {
      const sure = await this.confirm.ask({
        title: `Deactivate ${company.nameEn}?`,
        message: "You won't be able to add branches or departments to it. Nothing is deleted, and you can activate it again later.",
        confirmText: 'Deactivate',
        cancelText: 'Keep active',
        danger: true,
      });
      if (!sure) return;
    }

    this.busyId.set(company.companyId);
    this.companyService.setActive(company.companyId, isActive).subscribe({
      next: (response) => {
        // Only this row changes, so it stays in its place and the person sees the new status.
        this.items.update((items) =>
          items.map((item) => (item.companyId === company.companyId ? response.data : item)),
        );
        this.toast.success(response.message);
        this.busyId.set(null);
      },
      error: () => this.busyId.set(null), // errorInterceptor shows the reason
    });
  }
}
