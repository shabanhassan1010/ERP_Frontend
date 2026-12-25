import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { PagedResult } from '../models/paged-result.model';
import { CreateTicketRequest, TicketFilters, WorkItemDetails, WorkItemRow } from '../models/work-item.model';

@Injectable({ providedIn: 'root' })
export class TicketService {
  private http = inject(HttpClient);

  getPaginated(filters: TicketFilters): Observable<PagedResult<WorkItemRow>> {
    return this.http
      .get<ApiResponse<PagedResult<WorkItemRow>>>(API.tickets, { params: this.toParams(filters) })
      .pipe(map((response) => response.data));
  }

  create(request: CreateTicketRequest): Observable<WorkItemDetails> {
    return this.http
      .post<ApiResponse<WorkItemDetails>>(API.tickets, request)
      .pipe(map((response) => response.data));
  }

  // Optional filters are sent only when they have a value.
  private toParams(filters: TicketFilters): HttpParams {
    let params = new HttpParams()
      .set('pageNumber', filters.pageNumber)
      .set('pageSize', filters.pageSize)
      .set('view', filters.view);

    if (filters.search.trim())
      params = params.set('search', filters.search.trim());
    if (filters.workDomainId)
      params = params.set('workDomainId', filters.workDomainId);
    if (filters.priorityLevel)
      params = params.set('priorityLevel', filters.priorityLevel);
    if (filters.state)
      params = params.set('state', filters.state);

    return params;
  }
}
