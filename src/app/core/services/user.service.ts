import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { UserRole } from '../models/auth.model';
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

  // ALL the roles that the person has after it. One that is left out is taken away.
  changeRoles(id: string, roles: UserRole[]): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(API.users.roles(id), { roles }, shownOnPage());
  }

  // Ends every open session of the person and opens a locked login. A disabled one stays disabled.
  resetPassword(id: string, password: string): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(API.users.resetPassword(id), { password }, shownOnPage())
      .pipe(map((response) => response.data));
  }

  // Disabling signs the person out at once. Enabling also opens a login that was locked by 5 wrong passwords.
  setEnabled(id: string, isEnabled: boolean): Observable<ApiResponse<User>> {
    const url = isEnabled ? API.users.enable(id) : API.users.disable(id);
    return this.http.post<ApiResponse<User>>(url, null);
  }
}
