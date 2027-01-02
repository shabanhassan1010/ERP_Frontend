import { Component, computed, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject } from 'rxjs';
import { texts } from '../../../core/i18n/language';
import { ListFilters } from '../../../core/models/paged-result.model';

// The row above every list: search, active or inactive, and what the page puts inside it
// (other dropdowns, the add button). The page owns the filters. This only reports changes.
@Component({
  selector: 'app-list-filters',
  templateUrl: './list-filters.html',
  styleUrl: './list-filters.css',
})
export class ListFiltersBar {
  filters = input.required<ListFilters>();
  searchLabel = input.required<string>();
  // The words for: no filter, isActive=true, isActive=false. null = the usual ones.
  statusLabels = input<[string, string, string] | null>(null);
  filtersChange = output<Partial<ListFilters>>();

  labels = computed(() => {
    const t = texts();
    return this.statusLabels() ?? [t.list.anyStatus, t.common.active, t.common.inactive];
  });
  readonly t = texts;
  readonly STATUSES = ['', 'true', 'false'] as const; // in the order of the labels

  private typed = new Subject<string>();

  constructor() {
    // One request when the person stops typing, not one for each letter.
    this.typed
      .pipe(debounceTime(350), takeUntilDestroyed())
      .subscribe((search) => {
        // Compared with the filters and not with the last typed text: "Clear filters" may be in between.
        if (search !== this.filters().search) this.filtersChange.emit({ search });
      });
  }

  onSearch(text: string): void {
    this.typed.next(text);
  }
}
