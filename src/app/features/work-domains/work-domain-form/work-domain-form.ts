import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { DEFAULT_DEPARTMENT_FILTERS, Department } from '../../../core/models/department.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { OFFERS, WORK_RULES, WorkDomainDetails } from '../../../core/models/work-domain.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepartmentService } from '../../../core/services/department.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkDomainService } from '../../../core/services/work-domain.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

const oneOffer = (form: AbstractControl): ValidationErrors | null =>
  OFFERS.some((key) => form.get(key)?.value) ? null : { noOffer: true };

// One dialog to add a department, and to edit its names and switches. Only for the system admin.
@Component({
  selector: 'app-work-domain-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './work-domain-form.html',
  styleUrl: '../choices.css',
})
export class WorkDomainForm implements OnInit {
  domain = input<WorkDomainDetails | null>(null); // null = a new one
  saved = output<WorkDomainDetails>();
  closed = output<void>();

  private workDomainService = inject(WorkDomainService);
  private departmentService = inject(DepartmentService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;
  readonly offers = OFFERS;
  readonly rules = WORK_RULES;

  submitting = signal(false);
  errorMessage = signal('');
  departments = signal<Department[]>([]); // the active ones that are not added yet
  loading = signal(false);
  loadError = signal('');

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = inject(FormBuilder).nonNullable.group(
    {
      departmentId: ['', Validators.required],
      code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{2,10}$/)]],
      nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
      nameAr: ['', Validators.maxLength(150)],
      ticketsEnabled: true,
      tasksEnabled: false,
      projectsEnabled: false,
      evaluationEnabled: false,
      allowSelfClaim: false,
      requireReassignReason: false,
    },
    { validators: oneOffer },
  );

  constructor() {
    this.form.controls.departmentId.valueChanges.pipe(takeUntilDestroyed()).subscribe((id) => this.fillFrom(id));
  }

  ngOnInit(): void {
    const domain = this.domain();
    if (!domain) return this.loadDepartments();

    this.form.patchValue({ ...domain, departmentId: domain.departmentId.toString(), nameAr: domain.nameAr ?? '' });
    // They never change, and a PUT does not take them.
    this.form.controls.departmentId.disable();
    this.form.controls.code.disable();
  }

  // Also after a refused save: another admin may have added the same department.
  loadDepartments(): void {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin([
      this.departmentService.getPage({ ...DEFAULT_DEPARTMENT_FILTERS, ...FOR_DROPDOWN }),
      this.workDomainService.getAll(),
    ]).subscribe({
      next: ([page, domains]) => {
        const added = new Set(domains.map((domain) => domain.departmentId));
        this.departments.set(page.items.filter((department) => !added.has(department.departmentId)));
        this.loading.set(false);

        const { departmentId } = this.form.controls;
        if (departmentId.value && !this.find(departmentId.value)) departmentId.setValue('');
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const { departmentId, code, ...v } = this.form.getRawValue();
    const fields = { ...v, nameEn: v.nameEn.trim(), nameAr: v.nameAr.trim() || null };
    const domain = this.domain();
    const save = domain
      ? this.workDomainService.update(domain.workDomainId, fields)
      : this.workDomainService.create({ ...fields, departmentId: +departmentId, code });

    save.subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit(response.data);
      },
      error: (error: HttpErrorResponse) => {
        // Such as 409: the code is taken. The dialog stays open, with what was typed.
        this.errorMessage.set(errorText(error));
        this.submitting.set(false);
        if (!domain && [409, 422].includes(error.status)) this.loadDepartments();
      },
    });
  }

  async close(): Promise<void> {
    if (this.submitting()) return; // the answer of the server closes it
    if (this.form.dirty && !(await this.confirm.askToDiscard())) return;
    this.closed.emit();
  }

  // The names and the code of the department are a good start. What the person typed stays.
  private fillFrom(departmentId: string): void {
    const department = this.find(departmentId);
    if (!department) return;

    const { code, nameEn, nameAr } = this.form.controls;
    if (nameEn.pristine) nameEn.setValue(department.nameEn);
    if (nameAr.pristine) nameAr.setValue(department.nameAr ?? '');
    if (code.pristine) {
      code.setValue(department.code);
      code.markAsTouched(); // a department may have a longer code, or one with a dash: say at once that it does not fit
    }
  }

  private find(departmentId: string): Department | undefined {
    return this.departments().find((department) => department.departmentId === +departmentId);
  }
}
