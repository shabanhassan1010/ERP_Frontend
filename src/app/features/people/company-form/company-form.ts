import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { Company } from '../../../core/models/company.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for a new company and for an edit. The list opens it with @if and closes it on (saved) or (closed).
@Component({
  selector: 'app-company-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './company-form.html',
})
export class CompanyForm implements OnInit {
  company = input.required<Company | null>(); // null = a new one
  saved = output<void>();
  closed = output<void>();

  private fb = inject(FormBuilder);
  private companyService = inject(CompanyService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;

  submitting = signal(false);
  errorMessage = signal('');
  parents = signal<Company[]>([]);

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{1,20}$/)]],
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    nameAr: ['', Validators.maxLength(150)],
    parentCompanyId: [''], // a select gives text. '' = the top company
  });

  ngOnInit(): void {
    const company = this.company();
    if (company) {
      this.form.setValue({
        code: company.code,
        nameEn: company.nameEn,
        nameAr: company.nameAr ?? '',
        parentCompanyId: company.parentCompanyId?.toString() ?? '',
      });
    }

    this.companyService.getPage(FOR_DROPDOWN).subscribe({
      // A company can't be under itself. The server also refuses one that is below it.
      next: (page) => this.parents.set(page.items.filter((item) => item.companyId !== company?.companyId)),
      error: (error) => this.errorMessage.set(errorText(error)),
    });
  }

  hasParent(companyId: number): boolean {
    return this.parents().some((parent) => parent.companyId === companyId);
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
      code: v.code,
      nameEn: v.nameEn.trim(),
      nameAr: v.nameAr.trim() || null,
      parentCompanyId: v.parentCompanyId ? +v.parentCompanyId : null,
    };
    const company = this.company();
    const save = company
      ? this.companyService.update(company.companyId, request)
      : this.companyService.create(request);

    save.subscribe({
      next: (response) => {
        this.toast.success(serverText(response.message));
        this.saved.emit();
      },
      error: (error) => {
        // Such as 409: the same code again. The dialog stays open, with what was typed.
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
