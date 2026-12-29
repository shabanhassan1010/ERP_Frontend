import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { JobTitle, SaveJobTitleRequest } from '../models/job-title.model';
import { ListFilters, PagedResult } from '../models/paged-result.model';

@Injectable({ providedIn: 'root' })
export class JobTitleService {
  private http = inject(HttpClient);

  getPage(filters: ListFilters): Observable<PagedResult<JobTitle>> {
    return this.http
      .get<ApiResponse<PagedResult<JobTitle>>>(API.jobTitles.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // The writes return the whole answer, because the page shows the server's message.
  create(request: SaveJobTitleRequest): Observable<ApiResponse<JobTitle>> {
    return this.http.post<ApiResponse<JobTitle>>(API.jobTitles.all, request, shownOnPage());
  }

  update(id: number, request: SaveJobTitleRequest): Observable<ApiResponse<JobTitle>> {
    return this.http.put<ApiResponse<JobTitle>>(API.jobTitles.one(id), request, shownOnPage());
  }

  // No shownOnPage: when a rule refuses it, the toast says what still uses the row.
  setActive(id: number, isActive: boolean): Observable<ApiResponse<JobTitle>> {
    const url = isActive ? API.jobTitles.activate(id) : API.jobTitles.deactivate(id);
    return this.http.post<ApiResponse<JobTitle>>(url, null);
  }
}
