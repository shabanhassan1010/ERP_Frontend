import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import {
  ChangedPosition,
  ChangePositionRequest,
  CreatedEmployee,
  CreateEmployeeRequest,
  Employee,
  EmployeeFilters,
  PositionChange,
  PossibleManager,
  UpdateEmployeeRequest,
} from '../models/employee.model';
import { PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private http = inject(HttpClient);

  getPage(filters: EmployeeFilters): Observable<PagedResult<Employee>> {
    return this.http
      .get<ApiResponse<PagedResult<Employee>>>(API.employees.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // No shownOnPage(): a link asks for it, and there is no form or list yet to show the error in.
  getOne(id: number): Observable<Employee> {
    return this.http.get<ApiResponse<Employee>>(API.employees.one(id)).pipe(map((response) => response.data));
  }

  // Empty for an owner. 422 when the company has no owner yet.
  getPossibleManagers(departmentId: number, jobTitleId: number): Observable<PossibleManager[]> {
    return this.http
      .get<ApiResponse<PossibleManager[]>>(API.employees.possibleManagers, {
        params: listParams({ departmentId, jobTitleId }),
        ...shownOnPage(),
      })
      .pipe(map((response) => response.data));
  }

  // Only the data: the list writes its own message, with the new code and the people who moved.
  create(request: CreateEmployeeRequest): Observable<CreatedEmployee> {
    return this.http
      .post<ApiResponse<CreatedEmployee>>(API.employees.all, request, shownOnPage())
      .pipe(map((response) => response.data));
  }

  update(id: number, request: UpdateEmployeeRequest): Observable<ApiResponse<Employee>> {
    return this.http.put<ApiResponse<Employee>>(API.employees.one(id), request, shownOnPage());
  }

  // What would happen with this job title? It saves nothing. 422 when a rule forbids the change.
  getPositionChange(id: number, jobTitleId: number): Observable<PositionChange> {
    return this.http
      .get<ApiResponse<PositionChange>>(API.employees.positionChange(id), {
        params: listParams({ jobTitleId }),
        ...shownOnPage(),
      })
      .pipe(map((response) => response.data));
  }

  // Only the data: the list writes its own message, with the people who moved.
  changePosition(id: number, request: ChangePositionRequest): Observable<ChangedPosition> {
    return this.http
      .put<ApiResponse<ChangedPosition>>(API.employees.position(id), request, shownOnPage())
      .pipe(map((response) => response.data));
  }
}
