import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, texts } from '../../../core/i18n/language';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { DEFAULT_TEAM_FILTERS, Team, TeamDetails, TeamFilters } from '../../../core/models/team.model';
import { AuthService } from '../../../core/services/auth.service';
import { DepartmentService } from '../../../core/services/department.service';
import { ProfileService } from '../../../core/services/profile.service';
import { TeamService } from '../../../core/services/team.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { TeamForm } from '../team-form/team-form';

// HR sees the teams of every department. A manager or a supervisor sees those of their own, and makes them.
@Component({
  selector: 'app-team-list',
  imports: [ListFiltersBar, Names, Pager, RouterLink, TeamForm],
  templateUrl: './team-list.html',
})
export class TeamList implements OnInit {
  private teamService = inject(TeamService);
  private departmentService = inject(DepartmentService);
  private profileService = inject(ProfileService);
  private router = inject(Router);

  readonly t = texts;
  readonly nameOf = nameOf;

  // Only HR sees more than one department.
  seesAll = inject(AuthService).canEditOrganisation;
  // Everybody else with this page leads a department. HR people only do when their own position says so.
  private hrLeads = signal(false);
  canAdd = computed(() => !this.seesAll() || this.hrLeads());

  filters = signal<TeamFilters>({ ...DEFAULT_TEAM_FILTERS });
  items = signal<Team[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');
  adding = signal(false);

  // For the dropdown of HR. Inactive ones too: their teams can still be looked up.
  private departments = signal<Department[]>([]);
  filterError = signal('');

  // Two companies can both have a department called IT, so each company is a group.
  companies = computed(() => {
    const groups = new Map<number, { name: string; departments: Department[] }>();
    for (const department of this.departments()) {
      const group = groups.get(department.companyId) ?? { name: department.companyName, departments: [] };
      group.departments.push(department);
      groups.set(department.companyId, group);
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  });

  hasActiveFilters = computed(() => {
    const { search, isActive, departmentId } = this.filters();
    return !!(search || isActive || departmentId);
  });

  private request?: Subscription;

  ngOnInit(): void {
    this.load();
    if (!this.seesAll()) return;

    this.loadFilterChoices();
    this.profileService.getMine().subscribe({
      next: ({ positionLevel }) => this.hrLeads.set(positionLevel === 'Manager' || positionLevel === 'Supervisor'),
      error: () => {}, // errorInterceptor shows the reason
    });
  }

  loadFilterChoices(): void {
    if (!this.seesAll()) return;

    this.filterError.set('');
    this.departmentService.getPage({ ...DEFAULT_DEPARTMENT_FILTERS, pageSize: 100 }).subscribe({
      next: (page) => this.departments.set(page.items),
      error: (error) => this.filterError.set(errorText(error)),
    });
  }

  load(): void {
    // Stop the older request: a slow old answer must not replace a newer one.
    this.request?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.request = this.teamService.getPage(this.filters()).subscribe({
      next: (page) => {
        // The rows became fewer, and this page does not exist any more.
        if (page.items.length === 0 && page.page > 1) return this.goToPage(1);

        this.items.set(page.items);
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  // Another filter gives another list, so it starts again at page 1.
  patchFilters(changes: Partial<TeamFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  clearFilters(): void {
    this.patchFilters({ ...DEFAULT_TEAM_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  // The next steps, people and the Key Person, are on the page of the team.
  onAdded(team: TeamDetails): void {
    this.router.navigate(['/teams', team.teamId]);
  }
}
