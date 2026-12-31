import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { errorText } from '../../../core/http-error';
import { serverText, texts } from '../../../core/i18n/language';
import { PossibleMember, TeamDetails } from '../../../core/models/team.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TeamService } from '../../../core/services/team.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

const MOST_AT_ONCE = 100; // the server accepts no more in one request

// Choose one person or more of the department. The server sends everybody who fits, so the search is only on the screen.
@Component({
  selector: 'app-add-people',
  imports: [FormError, Modal],
  templateUrl: './add-people.html',
  styleUrl: './add-people.css',
})
export class AddPeople implements OnInit {
  team = input.required<TeamDetails>();
  added = output<TeamDetails>();
  outdated = output<void>(); // the team is not as it was on the screen
  closed = output<void>();

  private teamService = inject(TeamService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;

  people = signal<PossibleMember[]>([]);
  loading = signal(true);
  loadError = signal('');
  search = signal('');
  chosen = signal<ReadonlySet<number>>(new Set());
  submitting = signal(false);
  submitted = signal(false);
  errorMessage = signal('');

  shown = computed(() => {
    const search = this.search().trim().toLowerCase();
    return this.people().filter((p) =>
      [p.nameEn, p.employeeCode, p.jobTitleName].some((text) => text.toLowerCase().includes(search)),
    );
  });

  // What is wrong with the choice. It shows after the first try.
  mistake = computed(() => {
    const t = texts().teams;
    if (this.chosen().size === 0) return t.personMissing;
    return this.chosen().size > MOST_AT_ONCE ? t.tooMany(MOST_AT_ONCE) : '';
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.teamService.getPossibleMembers(this.team().teamId).subscribe({
      next: (people) => {
        this.people.set(people);
        // Keep the choices that still fit.
        this.chosen.update((chosen) => new Set(people.map((p) => p.employeeId).filter((id) => chosen.has(id))));
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  toggle(employeeId: number): void {
    this.chosen.update((chosen) => {
      const next = new Set(chosen);
      if (!next.delete(employeeId)) next.add(employeeId);
      return next;
    });
  }

  submit(): void {
    this.submitted.set(true);
    if (this.mistake() || this.loading()) return;

    this.submitting.set(true);
    this.errorMessage.set('');
    this.teamService.addMembers(this.team().teamId, [...this.chosen()]).subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.added.emit(response.data);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody was faster: one of them is in the team already, or does not work in the department any more.
        if (error.status === 409 || error.status === 422) {
          this.load();
          this.outdated.emit();
        }
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.chosen().size && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
