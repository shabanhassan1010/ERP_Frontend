import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { MyProfile } from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);

  // Nothing is kept here: HR can change the position at any time, so the page asks each time it opens.
  getMine(): Observable<MyProfile> {
    return this.http.get<ApiResponse<MyProfile>>(API.me.profile).pipe(map((response) => response.data));
  }
}
