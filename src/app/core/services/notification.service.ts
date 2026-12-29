import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API } from '../api/api-endpoints';
import { listParams } from '../api/list-params';
import { inBackground } from '../interceptors/background';
import { shownOnPage } from '../interceptors/shown-on-page';
import { ApiResponse } from '../models/api-response.model';
import { UserNotification } from '../models/notification.model';
import { PagedResult } from '../models/paged-result.model';

// Always the messages of the signed-in person: the server knows who that is from the token.
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);

  // The screen asks for this by itself, so it must never refresh the session.
  getUnreadCount(): Observable<number> {
    return this.http
      .get<ApiResponse<number>>(API.me.unreadNotifications, inBackground())
      .pipe(map((response) => response.data));
  }

  // The newest first. byItself: the screen asks, not the person.
  getPage(page: number, pageSize: number, byItself = false): Observable<PagedResult<UserNotification>> {
    return this.http
      .get<ApiResponse<PagedResult<UserNotification>>>(API.me.notifications, {
        params: listParams({ page, pageSize }),
        ...(byItself ? inBackground() : shownOnPage()),
      })
      .pipe(map((response) => response.data));
  }

  markRead(id: number): Observable<void> {
    return this.http.post<void>(API.me.readNotification(id), null);
  }

  markAllRead(): Observable<void> {
    return this.http.post<void>(API.me.readAllNotifications, null);
  }
}
