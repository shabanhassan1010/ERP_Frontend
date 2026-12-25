import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, shareReplay } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { LookupItem, Lookups } from '../models/lookup.model';

@Injectable({ providedIn: 'root' })
export class LookupService {
  private http = inject(HttpClient);

  private failed = signal<string[]>([]);
  readonly failedLookups = this.failed.asReadonly();

  private cache$?: Observable<Lookups>;

  // The first caller loads the lists; every later caller gets the same result
  // from shareReplay(1) without a new request.
  getAll(): Observable<Lookups> {
    if (!this.cache$) {
      this.cache$ = forkJoin({
        productCategories: this.list(API.lookups.productCategories),
        units: this.list(API.lookups.units),
      }).pipe(shareReplay(1));
    }
    return this.cache$;
  }

  // Call it after creating/updating lookup data, so the dropdowns load fresh values.
  clearCache(): void {
    this.cache$ = undefined;
    this.failed.set([]);
  }

  private list(url: string): Observable<LookupItem[]> {
    return this.http.get<ApiResponse<LookupItem[]>>(url).pipe(
      map((response) => response.data),
      // forkJoin fails completely if ONE list fails. Returning [] keeps the other
      // dropdowns working, and failedLookups lets the form show a warning.
      catchError(() => {
        // Forget the cached result so the next page visit tries again.
        this.cache$ = undefined;
        this.failed.update((list) => (list.includes(url) ? list : [...list, url]));
        return of([] as LookupItem[]);
      }),
    );
  }
}
