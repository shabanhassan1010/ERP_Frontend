import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { AddCommentRequest, MoveRequest, MyWork, WorkItemDetails, WorkItemRow } from '../models/work-item.model';

// Everything that works the same for tickets, tasks and projects.
@Injectable({ providedIn: 'root' })
export class WorkItemService {
  private http = inject(HttpClient);

  getMine(): Observable<MyWork> {
    return this.http.get<ApiResponse<MyWork>>(API.workItems.mine).pipe(map((response) => response.data));
  }

  getTasks(): Observable<WorkItemRow[]> {
    return this.http.get<ApiResponse<WorkItemRow[]>>(API.tasks).pipe(map((response) => response.data));
  }

  getProjects(): Observable<WorkItemRow[]> {
    return this.http.get<ApiResponse<WorkItemRow[]>>(API.projects).pipe(map((response) => response.data));
  }

  getById(id: number): Observable<WorkItemDetails> {
    return this.http
      .get<ApiResponse<WorkItemDetails>>(API.workItems.byId(id))
      .pipe(map((response) => response.data));
  }

  // Each change returns the item as it is now (new status, new moves, new rowVersion),
  // so the page shows it without a second request.
  move(id: number, request: MoveRequest): Observable<WorkItemDetails> {
    return this.http
      .post<ApiResponse<WorkItemDetails>>(API.workItems.moves(id), request)
      .pipe(map((response) => response.data));
  }

  claim(id: number, rowVersion: string): Observable<WorkItemDetails> {
    return this.http
      .post<ApiResponse<WorkItemDetails>>(API.workItems.claim(id), { rowVersion })
      .pipe(map((response) => response.data));
  }

  addComment(id: number, request: AddCommentRequest): Observable<WorkItemDetails> {
    return this.http
      .post<ApiResponse<WorkItemDetails>>(API.workItems.comments(id), request)
      .pipe(map((response) => response.data));
  }
}
