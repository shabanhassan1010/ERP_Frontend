import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { JobTitle, POSITION_LEVELS, PositionLevel } from '../../../core/models/job-title.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { JobTitleService } from '../../../core/services/job-title.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for a new job title and for an edit. The list opens it with @if and closes it on (saved) or (closed).
@Component({
  selector: 'app-job-title-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './job-title-form.html',
})
export class JobTitleForm implements OnInit {
  jobTitle = input.required<JobTitle | null>(); // null = a new one
  saved = output<void>();
  closed = output<void>();

  private fb = inject(FormBuilder);
  private jobTitleService = inject(JobTitleService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;

  submitting = signal(false);
  errorMessage = signal('');
  readonly positionLevels = POSITION_LEVELS;

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = this.fb.nonNullable.group({
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nameAr: ['', Validators.maxLength(100)],
    positionLevel: ['' as PositionLevel | '', Validators.required],
  });

  ngOnInit(): void {
    const jobTitle = this.jobTitle();
    if (jobTitle) {
      this.form.setValue({
        nameEn: jobTitle.nameEn,
        nameAr: jobTitle.nameAr ?? '',
        positionLevel: jobTitle.positionLevel,
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    const request = {
      nameEn: v.nameEn.trim(),
      nameAr: v.nameAr.trim() || null,
      positionLevel: v.positionLevel as PositionLevel, // not '': the validator has checked it
    };
    const jobTitle = this.jobTitle();
    const save = jobTitle
      ? this.jobTitleService.update(jobTitle.jobTitleId, request)
      : this.jobTitleService.create(request);

    save.subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit();
      },
      error: (error) => {
        // Such as 409: the same name again. The dialog stays open, with what was typed.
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
