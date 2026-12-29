import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { ListFilters, PagedResult } from '../models/paged-result.model';
import { CreateHrAdminRequest, CreateUserRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  // isActive=false gives the disabled logins. A locked login still counts as active.
  getPage(filters: ListFilters): Observable<PagedResult<User>> {
    return this.http
      .get<ApiResponse<PagedResult<User>>>(API.users.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  createForEmployee(request: CreateUserRequest): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(API.users.all, request, shownOnPage())
      .pipe(map((response) => response.data));
  }

  createHrAdmin(request: CreateHrAdminRequest): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(API.users.hrAdmin, request, shownOnPage())
      .pipe(map((response) => response.data));
  }

  // For a login that was made before its employee record. It also gets the role Employee.
  linkEmployee(id: string, employeeId: number): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(API.users.employee(id), { employeeId }, shownOnPage());
  }
}
