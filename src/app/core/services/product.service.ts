import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { PagedResult } from '../models/paged-result.model';
import {
  CreateProductRequest,
  ProductDetails,
  ProductFilters,
  ProductListItem,
  UpdateProductRequest,
} from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);

  // Unwrap ApiResponse here, so components work with the data directly.
  getPaginated(filters: ProductFilters): Observable<PagedResult<ProductListItem>> {
    return this.http
      .get<ApiResponse<PagedResult<ProductListItem>>>(API.products.paginated, {
        params: this.toParams(filters),
      })
      .pipe(map((response) => response.data));
  }

  getById(id: number): Observable<ProductDetails> {
    return this.http
      .get<ApiResponse<ProductDetails>>(API.products.byId(id))
      .pipe(map((response) => response.data));
  }

  // These keep ApiResponse because the component shows response.message in a toast.
  create(request: CreateProductRequest): Observable<ApiResponse<ProductDetails>> {
    return this.http.post<ApiResponse<ProductDetails>>(API.products.create, request);
  }

  update(id: number, request: UpdateProductRequest): Observable<ApiResponse<ProductDetails>> {
    return this.http.put<ApiResponse<ProductDetails>>(API.products.byId(id), request);
  }

  setStatus(id: number, isActive: boolean): Observable<unknown> {
    return this.http.patch(API.products.status(id), { isActive });
  }

  // Optional filters are sent only when they have a value.
  private toParams(filters: ProductFilters): HttpParams {
    let params = new HttpParams()
      .set('pageNumber', filters.pageNumber)
      .set('pageSize', filters.pageSize);

    if (filters.search.trim())
      params = params.set('search', filters.search.trim());
    if (filters.categoryId)
      params = params.set('categoryId', filters.categoryId);
    if (filters.isActive)
      params = params.set('isActive', filters.isActive);

    return params;
  }
}
