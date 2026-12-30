import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import {
  ActivateEmployeeRequest,
  ChangedPosition,
  ChangePositionRequest,
  CreatedEmployee,
  CreateEmployeeRequest,
  DeactivateEmployeeRequest,
  Employee,
  EmployeeFilters,
  EmployeeStatus,
  Leaving,
  PositionChange,
  PossibleManager,
  Returning,
  TransferEmployeeRequest,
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

  // What would happen in this department, with this job title? It saves nothing. 422 when a rule forbids it.
  getTransfer(id: number, departmentId: number, jobTitleId: number): Observable<PositionChange> {
    return this.http
      .get<ApiResponse<PositionChange>>(API.employees.transfer(id), {
        params: listParams({ departmentId, jobTitleId }),
        ...shownOnPage(),
      })
      .pipe(map((response) => response.data));
  }

  // The same record and login, with a new code.
  transfer(id: number, request: TransferEmployeeRequest): Observable<EmployeeStatus> {
    return this.http
      .post<ApiResponse<EmployeeStatus>>(API.employees.transfer(id), request, shownOnPage())
      .pipe(map((response) => response.data));
  }

  // Who needs another manager when this person leaves? It saves nothing. 422 for the owner and for yourself.
  getLeaving(id: number): Observable<Leaving> {
    return this.http
      .get<ApiResponse<Leaving>>(API.employees.leaving(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  // The record stays. The login is disabled at the same moment.
  deactivate(id: number, request: DeactivateEmployeeRequest): Observable<EmployeeStatus> {
    return this.http
      .post<ApiResponse<EmployeeStatus>>(API.employees.deactivate(id), request, shownOnPage())
      .pipe(map((response) => response.data));
  }

  // Who can this person report to after coming back? It saves nothing. 422 when their place is taken.
  getReturning(id: number): Observable<Returning> {
    return this.http
      .get<ApiResponse<Returning>>(API.employees.returning(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  // The same record and code. The login stays disabled until the system admin enables it.
  activate(id: number, request: ActivateEmployeeRequest): Observable<EmployeeStatus> {
    return this.http
      .post<ApiResponse<EmployeeStatus>>(API.employees.activate(id), request, shownOnPage())
      .pipe(map((response) => response.data));
  }
}
