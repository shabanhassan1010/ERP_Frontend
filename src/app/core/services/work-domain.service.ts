import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import {
  CreateWorkDomainRequest,
  PossibleStaff,
  UpdateWorkDomainRequest,
  WorkDomain,
  WorkDomainDetails,
  WorkDomainRole,
} from '../models/work-domain.model';

@Injectable({ providedIn: 'root' })
export class WorkDomainService {
  private http = inject(HttpClient);

  // The system admin gets all of them, the manager and the setup admin only their own. Without pages: one row for each department.
  getAll(): Observable<WorkDomain[]> {
    return this.http
      .get<ApiResponse<WorkDomain[]>>(API.workDomains.all, shownOnPage())
      .pipe(map((response) => response.data));
  }

  // 404 is also the answer for a department that this person may not see.
  getOne(id: number): Observable<WorkDomainDetails> {
    return this.http
      .get<ApiResponse<WorkDomainDetails>>(API.workDomains.one(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  // Only when canEditStaff is true.
  getPossibleStaff(id: number): Observable<PossibleStaff[]> {
    return this.http
      .get<ApiResponse<PossibleStaff[]>>(API.workDomains.possibleStaff(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  create(request: CreateWorkDomainRequest): Observable<ApiResponse<WorkDomainDetails>> {
    return this.http.post<ApiResponse<WorkDomainDetails>>(API.workDomains.all, request, shownOnPage());
  }

  // A PUT saves a missing switch as off, so all of them are always sent.
  update(id: number, request: UpdateWorkDomainRequest): Observable<ApiResponse<WorkDomainDetails>> {
    return this.http.put<ApiResponse<WorkDomainDetails>>(API.workDomains.one(id), request, shownOnPage());
  }

  giveRole(id: number, employeeId: number, role: WorkDomainRole): Observable<ApiResponse<WorkDomainDetails>> {
    return this.http.post<ApiResponse<WorkDomainDetails>>(API.workDomains.staff(id), { employeeId, role }, shownOnPage());
  }

  // No shownOnPage: it is a button without a form, so a toast says why a rule refuses it.
  endRole(id: number, staffId: number): Observable<ApiResponse<WorkDomainDetails>> {
    return this.http.post<ApiResponse<WorkDomainDetails>>(API.workDomains.endStaff(id, staffId), null);
  }
}
