import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { Branch, BranchFilters, CreateBranchRequest, UpdateBranchRequest } from '../models/branch.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class BranchService {
  private http = inject(HttpClient);

  getPage(filters: BranchFilters): Observable<PagedResult<Branch>> {
    return this.http
      .get<ApiResponse<PagedResult<Branch>>>(API.branches.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // The writes return the whole answer, because the page shows the server's message.
  create(request: CreateBranchRequest): Observable<ApiResponse<Branch>> {
    return this.http.post<ApiResponse<Branch>>(API.branches.all, request, shownOnPage());
  }

  update(id: number, request: UpdateBranchRequest): Observable<ApiResponse<Branch>> {
    return this.http.put<ApiResponse<Branch>>(API.branches.one(id), request, shownOnPage());
  }

  // No shownOnPage: when a rule refuses it, the toast says what still uses the row.
  setActive(id: number, isActive: boolean): Observable<ApiResponse<Branch>> {
    const url = isActive ? API.branches.activate(id) : API.branches.deactivate(id);
    return this.http.post<ApiResponse<Branch>>(url, null);
  }
}
