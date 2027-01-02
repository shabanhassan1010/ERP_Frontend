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
import { Share, ShareChart } from '../charts/share-chart';
import { Figure, Figures } from '../figures/figures';
import { Folder } from '../folder/folder';
import { PeoplePart } from '../people-part/people-part';

// Draws every part that the server sent, and nothing else. There is no check of a role or a position here.
@Component({
  selector: 'app-dashboard-page',
  imports: [CompanyNumbersPart, Figures, Folder, PeoplePart, RouterLink, ShareChart],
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

  logins = computed(() => {
    const logins = this.dashboard()?.logins;
    if (!logins) return null;
    const t = texts().dashboard;
    const all = logins.active + logins.locked + logins.disabled; // a login has one status

    const figures: Figure[] = [
      { icon: 'logins', label: t.allLogins, value: all },
      { icon: 'locked', label: t.locked, value: logins.locked, attention: true },
      { icon: 'missing', label: t.withoutLogin, value: logins.employeesWithoutLogin, attention: true },
    ];
    const status: Share[] = [
      { label: t.active, value: logins.active, color: 'first' },
      { label: t.locked, value: logins.locked, color: 'second' },
      { label: t.disabled, value: logins.disabled, color: 'off' },
    ];
    const passwords: Share[] = [
      { label: t.passwordChanged, value: Math.max(0, all - logins.firstPasswordNotChanged), color: 'first' },
      { label: t.firstPassword, value: logins.firstPasswordNotChanged, color: 'second' },
    ];
    return { figures, status, passwords };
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
