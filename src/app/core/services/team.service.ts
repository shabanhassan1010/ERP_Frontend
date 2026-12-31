import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { PagedResult } from '../models/paged-result.model';
import { PossibleMember, Team, TeamDetails, TeamFilters, TeamRequest, UpdateTeamRequest } from '../models/team.model';

@Injectable({ providedIn: 'root' })
export class TeamService {
  private http = inject(HttpClient);

  // HR gets the teams of every department, a manager or a supervisor those of their own.
  getPage(filters: TeamFilters): Observable<PagedResult<Team>> {
    return this.http
      .get<ApiResponse<PagedResult<Team>>>(API.teams.all, { params: listParams(filters), ...shownOnPage() })
      .pipe(map((response) => response.data));
  }

  // 404 is also the answer for a team that this person may not see.
  getOne(id: number): Observable<TeamDetails> {
    return this.http
      .get<ApiResponse<TeamDetails>>(API.teams.one(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  getPossibleMembers(id: number): Observable<PossibleMember[]> {
    return this.http
      .get<ApiResponse<PossibleMember[]>>(API.teams.possibleMembers(id), shownOnPage())
      .pipe(map((response) => response.data));
  }

  create(request: TeamRequest): Observable<ApiResponse<TeamDetails>> {
    return this.http.post<ApiResponse<TeamDetails>>(API.teams.all, request, shownOnPage());
  }

  // A PUT saves a missing field as empty, so all of them are always sent. 409 with a code: see changedBySomebodyElse().
  update(id: number, request: UpdateTeamRequest): Observable<ApiResponse<TeamDetails>> {
    return this.http.put<ApiResponse<TeamDetails>>(API.teams.one(id), request, shownOnPage());
  }

  // Everybody leaves the team.
  deactivate(id: number, reason: string): Observable<ApiResponse<TeamDetails>> {
    return this.http.post<ApiResponse<TeamDetails>>(API.teams.deactivate(id), { reason }, shownOnPage());
  }

  // All of them are added, or nobody.
  addMembers(id: number, employeeIds: number[]): Observable<ApiResponse<TeamDetails>> {
    return this.http.post<ApiResponse<TeamDetails>>(API.teams.members(id), { employeeIds }, shownOnPage());
  }

  // No shownOnPage for these three: they are buttons without a form, so a toast says why a rule refuses it.
  setKeyPerson(id: number, employeeId: number): Observable<ApiResponse<TeamDetails>> {
    return this.http.put<ApiResponse<TeamDetails>>(API.teams.keyPerson(id), { employeeId });
  }

  removeMember(id: number, employeeId: number): Observable<ApiResponse<TeamDetails>> {
    return this.http.post<ApiResponse<TeamDetails>>(API.teams.removeMember(id, employeeId), null);
  }

  // A new team, or a closed one that is used again.
  activate(id: number): Observable<ApiResponse<TeamDetails>> {
    return this.http.post<ApiResponse<TeamDetails>>(API.teams.activate(id), null);
  }
}
