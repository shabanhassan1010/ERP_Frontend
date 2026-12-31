import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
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
  closed = output<void>();

  private teamService = inject(TeamService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;

  submitting = signal(false);
  errorMessage = signal('');

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = inject(FormBuilder).nonNullable.group({
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nameAr: ['', Validators.maxLength(100)],
    description: ['', Validators.maxLength(500)],
  });

  ngOnInit(): void {
    const team = this.team();
    if (team) this.form.setValue({ nameEn: team.nameEn, nameAr: team.nameAr ?? '', description: team.description ?? '' });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    const fields = { nameEn: v.nameEn.trim(), nameAr: v.nameAr.trim() || null, description: v.description.trim() || null };
    const team = this.team();
    const save = team ? this.teamService.update(team.teamId, fields) : this.teamService.create(fields);

    save.subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error) => {
        // Such as 409: an active team of the department has the name. The dialog stays open, with what was typed.
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
