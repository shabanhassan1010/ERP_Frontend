import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { Lookups } from '../../../../core/models/lookup.model';
import {
  DEFAULT_PRODUCT_FILTERS,
  ProductFilters,
  ProductListItem,
} from '../../../../core/models/product.model';
import { AuthService } from '../../../../core/services/auth.service';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { LookupService } from '../../../../core/services/lookup.service';
import { ProductService } from '../../../../core/services/product.service';
import { ToastService } from '../../../../core/services/toast.service';
import { Pager } from '../../../../shared/components/pager/pager';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, DecimalPipe, Pager],
  templateUrl: './product-list.html',
})
export class ProductList implements OnInit {
  private productService = inject(ProductService);
  private lookupService = inject(LookupService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  isAdmin = inject(AuthService).isAdmin;

  filters = signal<ProductFilters>({ ...DEFAULT_PRODUCT_FILTERS });
  lookups = signal<Lookups | null>(null);
  items = signal<ProductListItem[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');

  hasActiveFilters = computed(() => {
    const f = this.filters();
    return !!(f.search || f.categoryId || f.isActive);
  });

  private searchInput = new Subject<string>();

  constructor() {
    // Wait 350ms after the last key press, so we don't call the API on every letter.
    this.searchInput
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => this.patchFilters({ search: value }));
  }

  ngOnInit(): void {
    this.lookupService.getAll().subscribe((data) => this.lookups.set(data));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.productService.getPaginated(this.filters()).subscribe({
      next: (result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: () => {
        // The toast disappears after 4 seconds. Without this message the page would then
        // say "No products match", which is wrong: we don't know, the request failed.
        this.errorMessage.set('Products could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  onSearch(value: string): void {
    this.searchInput.next(value);
  }

  // Any filter change goes back to page 1, otherwise you could land on an empty page.
  patchFilters(changes: Partial<ProductFilters>): void {
    this.filters.update((current) => ({ ...current, ...changes, pageNumber: 1 }));
    this.load();
  }

  goToPage(page: number): void {
    this.filters.update((current) => ({ ...current, pageNumber: page }));
    this.load();
  }

  resetFilters(): void {
    this.searchInput.next(''); // so typing the same word again is not ignored by distinctUntilChanged
    this.patchFilters({ search: '', categoryId: '', isActive: '' });
  }

  async toggleStatus(product: ProductListItem): Promise<void> {
    const action = product.isActive ? 'Deactivate' : 'Activate';

    const confirmed = await this.confirm.ask({
      title: `${action} product?`,
      message: `${product.productCode} — ${product.productName}`,
      confirmText: action,
      danger: product.isActive,
    });
    if (!confirmed) return;

    this.productService.setStatus(product.id, !product.isActive).subscribe({
      next: () => {
        this.toast.success(`${product.productName} was ${action.toLowerCase()}d.`);
        this.load();
      },
      error: () => {}, // errorInterceptor already showed a toast
    });
  }
}
