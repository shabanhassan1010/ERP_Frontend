import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { Branch } from '../../../core/models/branch.model';
import { Company } from '../../../core/models/company.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { BranchService } from '../../../core/services/branch.service';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for a new branch and for an edit. The list opens it with @if and closes it on (saved) or (closed).
@Component({
  selector: 'app-branch-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './branch-form.html',
})
export class BranchForm implements OnInit {
  branch = input.required<Branch | null>(); // null = a new one
  saved = output<void>();
  closed = output<void>();

  private fb = inject(FormBuilder);
  private branchService = inject(BranchService);
  private companyService = inject(CompanyService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;

  submitting = signal(false);
  errorMessage = signal('');
  companies = signal<Company[]>([]);

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = this.fb.nonNullable.group({
    companyId: ['', Validators.required],
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    nameAr: ['', Validators.maxLength(150)],
  });

  ngOnInit(): void {
    const branch = this.branch();
    if (branch) {
      this.form.setValue({
        companyId: branch.companyId.toString(),
        nameEn: branch.nameEn,
        nameAr: branch.nameAr ?? '',
      });
      return; // no dropdown of companies in an edit
    }

    this.companyService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => this.companies.set(page.items),
      error: (error) => this.errorMessage.set(errorText(error)),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    const names = { nameEn: v.nameEn.trim(), nameAr: v.nameAr.trim() || null };
    const branch = this.branch();
    const save = branch
      ? this.branchService.update(branch.branchId, names)
      : this.branchService.create({ ...names, companyId: +v.companyId });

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
