import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { CreateDepartmentRequest, Department, DepartmentFilters, UpdateDepartmentRequest } from '../models/department.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private http = inject(HttpClient);

  getPage(filters: DepartmentFilters): Observable<PagedResult<Department>> {
    return this.http
      .get<ApiResponse<PagedResult<Department>>>(API.departments.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // The writes return the whole answer, because the page shows the server's message.
  create(request: CreateDepartmentRequest): Observable<ApiResponse<Department>> {
    return this.http.post<ApiResponse<Department>>(API.departments.all, request, shownOnPage());
  }

  update(id: number, request: UpdateDepartmentRequest): Observable<ApiResponse<Department>> {
    return this.http.put<ApiResponse<Department>>(API.departments.one(id), request, shownOnPage());
  }

  // No shownOnPage: when a rule refuses it, the toast says what still uses the row.
  setActive(id: number, isActive: boolean): Observable<ApiResponse<Department>> {
    const url = isActive ? API.departments.activate(id) : API.departments.deactivate(id);
    return this.http.post<ApiResponse<Department>>(url, null);
  }
}
