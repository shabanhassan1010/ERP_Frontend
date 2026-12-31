import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, Observable, Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { language, serverText, texts } from '../../../core/i18n/language';
import { ApiResponse } from '../../../core/models/api-response.model';
import { TeamDetails, TeamMember } from '../../../core/models/team.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TeamService } from '../../../core/services/team.service';
import { ToastService } from '../../../core/services/toast.service';
import { AddPeople } from '../add-people/add-people';

// One team and its people. A new team gets its next steps here: people, the Key Person, activate.
@Component({
  selector: 'app-team-page',
  imports: [AddPeople, RouterLink],
  templateUrl: './team-page.html',
  styleUrl: './team-page.css',
})
export class TeamPage {
  private teamService = inject(TeamService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly t = texts;

  team = signal<TeamDetails | null>(null);
  errorMessage = signal('');
  addingPeople = signal(false);
  saving = signal(false); // one change at a time

  // Both names, the one in the language of the screen first.
  names = computed(() => {
    const team = this.team();
    if (!team?.nameAr) return [team?.nameEn];
    return language() === 'ar' ? [team.nameAr, team.nameEn] : [team.nameEn, team.nameAr];
  });

  private request?: Subscription;

  constructor() {
    // Not an input for the id: the bell can open the team that is open already, because its Key Person has just
    // left. Then the address stays the same, and only the end of the navigation says that the person asked for it.
    const router = inject(Router);
    const madeBy = router.currentNavigation()?.id; // null after a reload: the layout draws this page when the navigation is over
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        filter((event) => event.id !== madeBy),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.load());
    this.load();
  }

  load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.team()?.teamId !== id) {
      this.team.set(null);
      this.addingPeople.set(false);
    }

    this.request?.unsubscribe();
    this.errorMessage.set('');
    this.request = this.teamService.getOne(id).subscribe({
      next: (team) => this.team.set(team),
      error: (error: HttpErrorResponse) => {
        this.team.set(null);
        this.addingPeople.set(false);
        this.errorMessage.set(errorText(error));
      },
    });
  }

  async makeKeyPerson(member: TeamMember): Promise<void> {
    const team = this.team()!;
    if (team.keyPersonName) {
      const t = texts().teams;
      const sure = await this.confirm.ask({
        title: t.replaceTitle(member.nameEn),
        message: t.replaceText(team.keyPersonName),
        confirmText: t.replace,
        cancelText: t.keepKeyPerson(team.keyPersonName),
      });
      if (!sure) return;
    }
    this.save(team, this.teamService.setKeyPerson(team.teamId, member.employeeId));
  }

  activate(): void {
    const team = this.team()!;
    this.save(team, this.teamService.activate(team.teamId));
  }

  onPeopleAdded(team: TeamDetails): void {
    this.addingPeople.set(false);
    this.show(team);
  }

  private save(team: TeamDetails, request: Observable<ApiResponse<TeamDetails>>): void {
    this.saving.set(true);
    request.subscribe({
      next: (response) => {
        this.saving.set(false);
        this.toast.success(serverText(response.message));
        this.show(response.data);
      },
      error: (error: HttpErrorResponse) => {
        // errorInterceptor shows the reason. These say that the team is not as it was on the screen.
        this.saving.set(false);
        if ([404, 409, 422].includes(error.status) && this.team()?.teamId === team.teamId) this.load();
      },
    });
  }

  // The answer of a change is newer than a load that is still on its way. The person may have opened another team by now.
  private show(team: TeamDetails): void {
    if (this.team()?.teamId !== team.teamId) return;
    this.request?.unsubscribe();
    this.team.set(team);
  }
}
