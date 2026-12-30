import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { Dashboard } from '../../../core/models/dashboard.model';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { CompanyNumbersPart } from '../company-numbers/company-numbers';
import { Figure, Figures } from '../figures/figures';
import { PeoplePart } from '../people-part/people-part';

// Draws every part that the server sent, and nothing else. There is no check of a role or a position here.
@Component({
  selector: 'app-dashboard-page',
  imports: [CompanyNumbersPart, DatePipe, Figures, PeoplePart, RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage implements OnInit {
  private dashboardService = inject(DashboardService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  dashboard = signal<Dashboard | null>(null);
  loading = signal(false);
  errorMessage = signal('');

  canOpenLogins = computed(() => this.auth.can('users'));

  isEmpty = computed(() => {
    const d = this.dashboard();
    return !!d && !d.logins && !d.companies && !d.myCompanies && !d.myDepartment && !d.myTeam;
  });

  logins = computed<Figure[] | null>(() => {
    const logins = this.dashboard()?.logins;
    if (!logins) return null;
    return [
      { label: 'Active', value: logins.active },
      { label: 'Locked', value: logins.locked, attention: true },
      { label: 'Disabled', value: logins.disabled },
      { label: 'First password not changed', value: logins.firstPasswordNotChanged },
      { label: 'Employees without a login', value: logins.employeesWithoutLogin, attention: true },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.dashboardService
      .getMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (dashboard) => {
          this.dashboard.set(dashboard);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(errorText(error));
          this.loading.set(false);
        },
      });
  }
}
