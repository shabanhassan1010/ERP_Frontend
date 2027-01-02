import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, OnInit, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { personText, serverText, texts } from '../../../core/i18n/language';
import { PossibleStaff, WORK_DOMAIN_ROLES, WorkDomainDetails, WorkDomainRole } from '../../../core/models/work-domain.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkDomainService } from '../../../core/services/work-domain.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// Names a setup admin, somebody for triage or a viewer. One role for one person at a time.
@Component({
  selector: 'app-give-role',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './give-role.html',
  styleUrl: '../choices.css',
})
export class GiveRole implements OnInit {
  domain = input.required<WorkDomainDetails>();
  saved = output<WorkDomainDetails>();
  outdated = output<void>(); // the department is not as it was on the screen
  closed = output<void>();

  private workDomainService = inject(WorkDomainService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly personText = personText;
  readonly roles = WORK_DOMAIN_ROLES;

  people = signal<PossibleStaff[]>([]);
  loading = signal(true);
  loadError = signal('');
  submitting = signal(false);
  errorMessage = signal('');

  form = inject(FormBuilder).nonNullable.group({
    role: ['' as WorkDomainRole | '', Validators.required],
    employeeId: ['', Validators.required],
  });
  private role = toSignal(this.form.controls.role.valueChanges);

  // Nobody can have the same role twice.
  available = computed(() => {
    const have = new Set(this.domain().staff.filter((s) => s.role === this.role()).map((s) => s.employeeId));
    return this.people().filter((person) => !have.has(person.employeeId));
  });

  constructor() {
    // Another role, or a newer list: the chosen person may not be in it any more.
    effect(() => {
      const people = this.available();
      const { employeeId } = this.form.controls;
      if (employeeId.value && !people.some((p) => p.employeeId === +employeeId.value)) employeeId.setValue('');
    });
  }

  ngOnInit(): void {
    // The one role that the department can't open without.
    if (!this.domain().staff.some((s) => s.role === 'Admin')) this.form.controls.role.setValue('Admin');
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.workDomainService.getPossibleStaff(this.domain().workDomainId).subscribe({
      next: (people) => {
        this.people.set(people);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    const { role, employeeId } = this.form.getRawValue();
    if (!role || !employeeId) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.workDomainService.giveRole(this.domain().workDomainId, +employeeId, role).subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        // Somebody was faster: the person has this role already, or does not work in the department any more.
        if (error.status === 409 || error.status === 422) {
          this.load();
          this.outdated.emit();
        }
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }
}
