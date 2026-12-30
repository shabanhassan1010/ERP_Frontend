import { Component, computed, input, output } from '@angular/core';
import { texts } from '../../../core/i18n/language';

// The footer under every list. It only displays numbers and reports clicks;
// the list page owns the filters and loads the data.
@Component({
  selector: 'app-pager',
  templateUrl: './pager.html',
  styleUrl: './pager.css',
})
export class Pager {
  readonly t = texts;

  pageNumber = input.required<number>();
  pageSize = input.required<number>();
  totalCount = input.required<number>();

  pageChange = output<number>();
  pageSizeChange = output<number>();

  readonly pageSizes = [10, 20, 50, 100];

  lastPage = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize())));

  firstRowNumber = computed(() =>
    this.totalCount() === 0 ? 0 : (this.pageNumber() - 1) * this.pageSize() + 1,
  );

  lastRowNumber = computed(() => Math.min(this.pageNumber() * this.pageSize(), this.totalCount()));
}
