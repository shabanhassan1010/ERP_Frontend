import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { DepartmentPeople } from '../../../core/models/dashboard.model';
import { DashboardService } from '../../../core/services/dashboard.service';
import { Folder } from '../folder/folder';
import { PeoplePart } from '../people-part/people-part';

// The people of one department, opened from the dashboard. An owner has no other way to see them.
@Component({
  selector: 'app-department-page',
  imports: [Folder, PeoplePart, RouterLink],
  templateUrl: './department-page.html',
  styles: '.state { padding: 28px; border: 0; border-radius: 10px; background: var(--sheet); }',
})
export class DepartmentPage implements OnInit {
  readonly t = texts;
  private dashboardService = inject(DashboardService);
  private destroyRef = inject(DestroyRef);

  id = input.required<string>(); // from the address

  department = signal<DepartmentPeople | null>(null);
  errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  // 404 is also the answer for a department that this person may not see, so the page can't say which one it is.
  load(): void {
    this.errorMessage.set('');
    this.dashboardService
      .getDepartment(Number(this.id()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (department) => this.department.set(department),
        error: (error: HttpErrorResponse) => this.errorMessage.set(errorText(error)),
      });
  }
}
