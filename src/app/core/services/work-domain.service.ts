import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, shareReplay, throwError } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { WorkDomain } from '../models/work-domain.model';

@Injectable({ providedIn: 'root' })
export class WorkDomainService {
  private http = inject(HttpClient);
  private cache$?: Observable<WorkDomain[]>;

  // Many pages need this list and it rarely changes, so it is loaded once.
  // shareReplay(1) gives later callers the same result without a new request.
  getAll(): Observable<WorkDomain[]> {
    this.cache$ ??= this.http.get<ApiResponse<WorkDomain[]>>(API.workDomains).pipe(
      map((response) => response.data),
      catchError((error) => {
        this.clearCache(); // don't remember a failure: the next caller tries again
        return throwError(() => error);
      }),
      shareReplay(1),
    );
    return this.cache$;
  }

  // Called on sign-out, because the next user may see other departments.
  clearCache(): void {
    this.cache$ = undefined;
  }
}
