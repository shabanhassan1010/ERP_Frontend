import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { DEFAULT_LIST_FILTERS, ListFilters } from '../../../core/models/paged-result.model';
import { Team, TeamDetails } from '../../../core/models/team.model';
import { ProfileService } from '../../../core/services/profile.service';
import { OpenFormService } from '../../../core/services/open-form.service';
import { TeamService } from '../../../core/services/team.service';
import { ListFiltersBar } from '../../../shared/components/list-filters/list-filters';
import { Names } from '../../../shared/components/names/names';
import { Pager } from '../../../shared/components/pager/pager';
import { TeamForm } from '../team-form/team-form';

// A manager or a supervisor sees the teams of their department, and makes them. A member sees the teams they are in, and
// changes nothing. The login role gives nothing here, not even HrAdmin.
@Component({
  selector: 'app-team-list',
  imports: [ListFiltersBar, Names, Pager, RouterLink, TeamForm],
  templateUrl: './team-list.html',
})
export class TeamList implements OnInit {
  private teamService = inject(TeamService);
  private profileService = inject(ProfileService);
  private router = inject(Router);
  private openForm = inject(OpenFormService);

  readonly t = texts;

  // null until the profile has answered. canEdit of the rows can't say it: a new department has no rows.
  leads = signal<boolean | null>(null);

  filters = signal<ListFilters>({ ...DEFAULT_LIST_FILTERS });
  items = signal<Team[]>([]);
  totalCount = signal(0);
  loading = signal(true);
  errorMessage = signal('');
  adding = signal(false);

  hasActiveFilters = computed(() => {
    const { search, isActive } = this.filters();
    return !!(search || isActive);
  });

  private request?: Subscription;

  ngOnInit(): void {
    this.load();
    this.profileService.getMine().subscribe({
      next: ({ positionLevel }) => this.leads.set(positionLevel === 'Manager' || positionLevel === 'Supervisor'),
      error: () => {}, // errorInterceptor shows the reason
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
  patchFilters(changes: Partial<ListFilters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes, page: 1 }));
    this.load();
  }

  clearFilters(): void {
    this.patchFilters({ ...DEFAULT_LIST_FILTERS, pageSize: this.filters().pageSize });
  }

  goToPage(page: number): void {
    this.filters.update((filters) => ({ ...filters, page }));
    this.load();
  }

  // The next steps, people and the Key Person, are on the page of the team.
  onAdded(team: TeamDetails): void {
    this.openForm.current.set(null); // it is saved, so openFormGuard has nothing to ask
    this.router.navigate(['/teams', team.teamId]);
  }
}
