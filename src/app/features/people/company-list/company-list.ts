import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { dateText, nameOf, serverText, texts } from '../../../core/i18n/language';
import { ChangedOwner, Company } from '../../../core/models/company.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { RichText } from '../../../shared/components/rich-text/rich-text';
import { RowMenu } from '../../../shared/components/row-menu/row-menu';
import { ChangeOwner } from '../change-owner/change-owner';
import { CompanyForm } from '../company-form/company-form';

@Component({
  selector: 'app-company-list',
  imports: [ChangeOwner, CompanyForm, ListFiltersBar, Names, Pager, RichText, RowMenu],
  templateUrl: './company-list.html',
})
export class CompanyList implements OnInit {
  private companyService = inject(CompanyService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  canEdit = inject(AuthService).canEditOrganisation;

  readonly t = texts;
  readonly nameOf = nameOf;
  readonly dateText = dateText;

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<Company[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The form dialog: 'new', the row to edit, or null = closed.
  editing = signal<Company | 'new' | null>(null);
  changingOwner = signal<Company | null>(null);
  // What HR has just done. It stays until HR closes it: a toast is gone before somebody has read the names.
  ownerChanged = signal<ChangedOwner | null>(null);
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

  // The rows stay the same: they don't show the owner.
  onOwnerChanged(result: ChangedOwner): void {
    this.changingOwner.set(null);
    this.ownerChanged.set(result);
  }

  async setActive(company: Company, isActive: boolean): Promise<void> {
    if (!isActive) {
      const sure = await this.confirm.ask({
        title: texts().list.deactivateTitle(nameOf(company)),
        message: texts().companies.deactivateText,
        confirmText: texts().list.deactivate,
        cancelText: texts().list.keepActive,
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
        this.toast.success(serverText(response.message));
        this.busyId.set(null);
      },
      error: () => this.busyId.set(null), // errorInterceptor shows the reason
    });
  }
}
