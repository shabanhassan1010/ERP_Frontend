import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { CreateHrAdminRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  createHrAdmin(request: CreateHrAdminRequest): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(API.users.hrAdmin, request, shownOnPage())
      .pipe(map((response) => response.data));
  }
}
