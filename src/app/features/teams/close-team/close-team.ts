import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { TeamDetails } from '../../../core/models/team.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { TeamService } from '../../../core/services/team.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// Close an active team. Everybody leaves it, so the dialog says that before the save, and asks for the reason.
@Component({
  selector: 'app-close-team',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './close-team.html',
})
export class CloseTeam {
  team = input.required<TeamDetails>();
  saved = output<TeamDetails>();
  outdated = output<void>(); // the team is not as it was on the screen
  closed = output<void>(); // the dialog, not the team

  private teamService = inject(TeamService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;

  submitting = signal(false);
  errorMessage = signal('');
  reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(500)],
  });

  submit(): void {
    if (this.reason.invalid) {
      this.reason.markAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.teamService.deactivate(this.team().teamId, this.reason.value.trim()).subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        if (error.status === 409) this.outdated.emit(); // somebody else has just closed it
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.reason.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
