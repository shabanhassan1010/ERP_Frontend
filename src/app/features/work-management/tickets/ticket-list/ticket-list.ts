import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';
import { WorkDomain } from '../../../../core/models/work-domain.model';
import {
  DEFAULT_TICKET_FILTERS,
  TicketFilters,
  TicketView,
  WorkItemRow,
} from '../../../../core/models/work-item.model';
import { TicketService } from '../../../../core/services/ticket.service';
import { WorkDomainService } from '../../../../core/services/work-domain.service';
import { Pager } from '../../../../shared/components/pager/pager';
import { WorkItemTable } from '../../../../shared/components/work-item-table/work-item-table';

const VIEWS: { id: TicketView; label: string }[] = [
  { id: 'all', label: 'All tickets' },
  { id: 'assigned', label: 'Assigned to you' },
  { id: 'queue', label: 'Team queue' },
  { id: 'requested', label: 'Opened by you' },
];

@Component({
  selector: 'app-ticket-list',
  imports: [RouterLink, Pager, WorkItemTable],
  templateUrl: './ticket-list.html',
  styleUrl: './ticket-list.css',
})
export class TicketList implements OnInit {
  private ticketService = inject(TicketService);
  private workDomainService = inject(WorkDomainService);
  private route = inject(ActivatedRoute);

  readonly views = VIEWS;

  filters = signal<TicketFilters>({ ...DEFAULT_TICKET_FILTERS });
  workDomains = signal<WorkDomain[]>([]);
  items = signal<WorkItemRow[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  // The view is a place, not a filter, so "Clear filters" does not count it.
  hasActiveFilters = computed(() => {
    const f = this.filters();
    return !!(f.search || f.workDomainId || f.priorityLevel) || f.state !== DEFAULT_TICKET_FILTERS.state;
  });

  private searchInput = new Subject<string>();
  private request?: Subscription;

  constructor() {
    // Wait 350ms after the last key press, so we don't call the API on every letter.
    this.searchInput
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => this.patchFilters({ search: value }));

    // The view lives in the URL (/work/tickets?view=queue), so it can be linked and the
    // Back button works. This runs on first open too, so ngOnInit doesn't call load().
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const view = VIEWS.find((v) => v.id === params.get('view'))?.id ?? 'all';
      this.patchFilters({ view });
    });
  }

  ngOnInit(): void {
    this.workDomainService.getAll().subscribe({
      next: (domains) => this.workDomains.set(domains.filter((d) => d.ticketsEnabled)),
      error: () => {}, // errorInterceptor showed a toast; the list works without this filter
    });
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    // Cancel the previous request, so a slow old answer can't replace a newer one.
    this.request?.unsubscribe();
    this.request = this.ticketService.getPaginated(this.filters()).subscribe({
      next: (result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('The tickets could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  onSearch(value: string): void {
    this.searchInput.next(value);
  }

  // Any filter change goes back to page 1, otherwise you could land on an empty page.
  patchFilters(changes: Partial<TicketFilters>): void {
    this.filters.update((current) => ({ ...current, ...changes, pageNumber: 1 }));
    this.load();
  }

  goToPage(page: number): void {
    this.filters.update((current) => ({ ...current, pageNumber: page }));
    this.load();
  }

  clearFilters(): void {
    this.searchInput.next(''); // so typing the same word again is not ignored by distinctUntilChanged
    const { search, workDomainId, priorityLevel, state } = DEFAULT_TICKET_FILTERS;
    this.patchFilters({ search, workDomainId, priorityLevel, state });
  }
}
