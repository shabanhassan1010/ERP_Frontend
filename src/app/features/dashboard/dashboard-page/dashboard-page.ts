import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { dateText, texts } from '../../../core/i18n/language';
import { Dashboard } from '../../../core/models/dashboard.model';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { CompanyNumbersPart } from '../company-numbers/company-numbers';
import { Figure, Figures } from '../figures/figures';
import { PeoplePart } from '../people-part/people-part';

// Draws every part that the server sent, and nothing else. There is no check of a role or a position here.
@Component({
  selector: 'app-dashboard-page',
  imports: [CompanyNumbersPart, Figures, PeoplePart, RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage implements OnInit {
  private dashboardService = inject(DashboardService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  readonly t = texts;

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
    const t = texts().dashboard;
    return [
      { label: t.active, value: logins.active },
      { label: t.locked, value: logins.locked, attention: true },
      { label: t.disabled, value: logins.disabled },
      { label: t.firstPassword, value: logins.firstPasswordNotChanged },
      { label: t.withoutLogin, value: logins.employeesWithoutLogin, attention: true },
    ];
  });

  // "1 to 30 December 2026", or only the day on the first of the month.
  period({ from, to }: Dashboard): string {
    const day = dateText(to, 'd MMMM y');
    return from === to ? day : texts().dashboard.fromTo(dateText(from, 'd'), day);
  }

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
