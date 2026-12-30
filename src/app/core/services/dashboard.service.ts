import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { Dashboard, DepartmentPeople } from '../models/dashboard.model';

// Nothing is kept here: the numbers change during the day, so a page asks each time it opens.
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);

  getMine(): Observable<Dashboard> {
    return this.http
      .get<ApiResponse<Dashboard>>(API.dashboard.mine, shownOnPage())
      .pipe(map((response) => response.data));
  }

  getDepartment(id: number): Observable<DepartmentPeople> {
    return this.http
      .get<ApiResponse<DepartmentPeople>>(API.dashboard.department(id), shownOnPage())
      .pipe(map((response) => response.data));
  }
}
