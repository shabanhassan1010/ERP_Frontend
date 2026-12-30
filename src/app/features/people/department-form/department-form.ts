import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, map, Observable, of, switchMap, tap } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { nameOf, serverText, texts } from '../../../core/i18n/language';
import { Branch, DEFAULT_BRANCH_FILTERS } from '../../../core/models/branch.model';
import { Company } from '../../../core/models/company.model';
import { Department } from '../../../core/models/department.model';
import { FOR_DROPDOWN } from '../../../core/models/paged-result.model';
import { BranchService } from '../../../core/services/branch.service';
import { CompanyService } from '../../../core/services/company.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DepartmentService } from '../../../core/services/department.service';
import { ToastService } from '../../../core/services/toast.service';
import { FormError } from '../../../shared/components/form-error/form-error';
import { Modal } from '../../../shared/components/modal/modal';

// One dialog for a new department and for an edit. The list opens it with @if and closes it on (saved) or (closed).
@Component({
  selector: 'app-department-form',
  imports: [FormError, Modal, ReactiveFormsModule],
  templateUrl: './department-form.html',
})
export class DepartmentForm implements OnInit {
  department = input.required<Department | null>(); // null = a new one
  saved = output<void>();
  closed = output<void>();

  private fb = inject(FormBuilder);
  private departmentService = inject(DepartmentService);
  private companyService = inject(CompanyService);
  private branchService = inject(BranchService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);

  readonly t = texts;
  readonly nameOf = nameOf;

  submitting = signal(false);
  errorMessage = signal('');
  companies = signal<Company[]>([]);
  branches = signal<Branch[]>([]);

  // The same rules as the validator of the backend, so a mistake shows before sending.
  form = this.fb.nonNullable.group({
    companyId: ['', Validators.required],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{1,20}$/)]],
    nameEn: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    nameAr: ['', Validators.maxLength(150)],
    branchId: [''], // '' = not tied to a branch
  });

  constructor() {
    // Another company has other branches. switchMap drops the answer of the company chosen before.
    this.form.controls.companyId.valueChanges
      .pipe(
        tap(() => {
          this.branches.set([]);
          this.form.controls.branchId.setValue('');
        }),
        switchMap((companyId) => (companyId ? this.activeBranches(companyId) : of([]))),
        takeUntilDestroyed(),
      )
      .subscribe((branches) => this.branches.set(branches));
  }

  ngOnInit(): void {
    const department = this.department();
    if (department) {
      // Also fills the branches: setValue tells companyId.valueChanges in the constructor.
      this.form.setValue({
        companyId: department.companyId.toString(),
        code: department.code,
        nameEn: department.nameEn,
        nameAr: department.nameAr ?? '',
        branchId: department.branchId?.toString() ?? '',
      });
      return; // no dropdown of companies in an edit
    }

    this.companyService.getPage(FOR_DROPDOWN).subscribe({
      next: (page) => this.companies.set(page.items),
      error: (error) => this.errorMessage.set(errorText(error)),
    });
  }

  hasBranch(branchId: number): boolean {
    return this.branches().some((branch) => branch.branchId === branchId);
  }

  private activeBranches(companyId: string): Observable<Branch[]> {
    return this.branchService.getPage({ ...DEFAULT_BRANCH_FILTERS, ...FOR_DROPDOWN, companyId }).pipe(
      map((page) => page.items),
      // Caught here and not outside: an error would end valueChanges, and the next company would do nothing.
      catchError((error) => {
        this.errorMessage.set(errorText(error));
        return of([]);
      }),
    );
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    const v = this.form.getRawValue();
    // A PUT saves a missing field as empty, so the branch is always sent.
    const fields = {
      code: v.code,
      nameEn: v.nameEn.trim(),
      nameAr: v.nameAr.trim() || null,
      branchId: v.branchId ? +v.branchId : null,
    };
    const department = this.department();
    const save = department
      ? this.departmentService.update(department.departmentId, fields)
      : this.departmentService.create({ ...fields, companyId: +v.companyId });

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
