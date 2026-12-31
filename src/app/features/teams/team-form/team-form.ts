import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, input, OnInit, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { changedBySomebodyElse, errorText } from '../../../core/http-error';
import { serverText, texts } from '../../../core/i18n/language';
import { TeamDetails } from '../../../core/models/team.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TeamService } from '../../../core/services/team.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for the first step of a new team, and for an edit of its names and description.
@Component({
  selector: 'app-team-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './team-form.html',
})
export class TeamForm implements OnInit {
  team = input<TeamDetails | null>(null); // null = a new one
  saved = output<TeamDetails>();
  reloaded = output<TeamDetails>(); // the dialog stays open, with the values of now
  closed = output<void>();

  private teamService = inject(TeamService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  private firstField = viewChild.required<ElementRef<HTMLInputElement>>('firstField');

  readonly t = texts;

  submitting = signal(false);
  errorMessage = signal('');
  outdated = signal(false); // somebody else has saved this team since it was opened here
  loading = signal(false);

  // The version of the values in the form. Not from team(): the page can load the team again behind the
  // dialog, and then the new version with the old values would wipe out the change of somebody else.
  private rowVersion = '';

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = inject(FormBuilder).nonNullable.group({
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nameAr: ['', Validators.maxLength(100)],
    description: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    const team = this.team();
    if (team) this.fill(team);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.outdated.set(false);

    const v = this.form.getRawValue();
    const fields = { nameEn: v.nameEn.trim(), nameAr: v.nameAr.trim() || null, description: v.description.trim() || null };
    const team = this.team();
    const save = team ? this.teamService.update(team.teamId, { ...fields, rowVersion: this.rowVersion }) : this.teamService.create(fields);

    save.subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error: HttpErrorResponse) => {
        // Such as 409: an active team of the department has the name. The dialog stays open, with what was typed.
        this.errorMessage.set(errorText(error));
        this.outdated.set(changedBySomebodyElse(error));
        this.submitting.set(false);
      },
    });
  }

  // Only when the person asks for it: it replaces what they typed.
  loadAgain(): void {
    this.loading.set(true);
    this.teamService
      .getOne(this.team()!.teamId)
      .pipe(takeUntilDestroyed(this.destroyRef)) // Cancel still works while it loads
      .subscribe({
        next: (team) => {
          this.loading.set(false);
          this.errorMessage.set('');
          this.outdated.set(false);
          this.fill(team);
          this.reloaded.emit(team);
          this.firstField().nativeElement.focus(); // the button that was pressed is gone
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(errorText(error)); // the button stays, to try once more
        },
      });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }

  private fill(team: TeamDetails): void {
    this.rowVersion = team.rowVersion;
    this.form.reset({ nameEn: team.nameEn, nameAr: team.nameAr ?? '', description: team.description ?? '' });
  }
}
