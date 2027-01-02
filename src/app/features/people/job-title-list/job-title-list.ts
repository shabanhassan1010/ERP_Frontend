import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { JobTitle } from '../../../core/models/job-title.model';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../../core/models/paged-result.model';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { ToastService } from '../../../core/services/toast.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { RowMenu } from '../../../shared/components/row-menu/row-menu';
import { JobTitleForm } from '../job-title-form/job-title-form';

@Component({
  selector: 'app-job-title-list',
  imports: [JobTitleForm, ListFiltersBar, Names, Pager, RowMenu],
  templateUrl: './job-title-list.html',
})
export class JobTitleList implements OnInit {
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  canEdit = inject(AuthService).canEditOrganisation;

  readonly t = texts;
  readonly nameOf = nameOf;

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<JobTitle[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The form: 'new', the row to edit, or null = closed.
  editing = signal<JobTitle | 'new' | null>(null);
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

    this.request = this.jobTitleService.getPage(this.filters()).subscribe({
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

  async setActive(jobTitle: JobTitle, isActive: boolean): Promise<void> {
    if (!isActive) {
      const sure = await this.confirm.ask({
        title: texts().list.deactivateTitle(nameOf(jobTitle)),
        message: texts().jobTitles.deactivateText,
        confirmText: texts().list.deactivate,
        cancelText: texts().list.keepActive,
        danger: true,
      });
      if (!sure) return;
    }

    this.editing.set(null); // the button is also in the form
    this.busyId.set(jobTitle.jobTitleId);
    this.jobTitleService.setActive(jobTitle.jobTitleId, isActive).subscribe({
      next: (response) => {
        // Only this row changes, so it stays in its place and the person sees the new status.
        this.items.update((items) =>
          items.map((item) => (item.jobTitleId === jobTitle.jobTitleId ? response.data : item)),
        );
        this.toast.success(serverText(response.message));
        this.busyId.set(null);
      },
      error: () => this.busyId.set(null), // errorInterceptor shows the reason
    });
  }
}
