import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { ChangedOwner, ChangeOwnerRequest, Company, OwnerChange, SaveCompanyRequest } from '../models/company.model';
import { ListFilters, PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private http = inject(HttpClient);

  getPage(filters: ListFilters): Observable<PagedResult<Company>> {
    return this.http
      .get<ApiResponse<PagedResult<Company>>>(API.companies.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // The writes return the whole answer, because the page shows the server's message.
  create(request: SaveCompanyRequest): Observable<ApiResponse<Company>> {
    return this.http.post<ApiResponse<Company>>(API.companies.all, request, shownOnPage());
  }

  update(id: number, request: SaveCompanyRequest): Observable<ApiResponse<Company>> {
    return this.http.put<ApiResponse<Company>>(API.companies.one(id), request, shownOnPage());
  }

  // No shownOnPage: when a rule refuses it, the toast says what still uses the row.
  setActive(id: number, isActive: boolean): Observable<ApiResponse<Company>> {
    const url = isActive ? API.companies.activate(id) : API.companies.deactivate(id);
    return this.http.post<ApiResponse<Company>>(url, null);
  }

  // What would happen with this employee as the owner? It saves nothing. 422 when a rule forbids it.
  getOwnerChange(id: number, employeeId: number): Observable<OwnerChange> {
    return this.http
      .get<ApiResponse<OwnerChange>>(API.companies.ownerChange(id), { params: listParams({ employeeId }), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // The old owner leaves the company, and their login is disabled at the same moment.
  changeOwner(id: number, request: ChangeOwnerRequest): Observable<ChangedOwner> {
    return this.http
      .put<ApiResponse<ChangedOwner>>(API.companies.owner(id), request, shownOnPage())
      .pipe(map((response) => response.data));
  }
}
