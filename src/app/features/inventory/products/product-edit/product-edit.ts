import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes-guard';
import { Lookups } from '../../../../core/models/lookup.model';
import { ProductDetails } from '../../../../core/models/product.model';
import { LookupService } from '../../../../core/services/lookup.service';
import { ProductService } from '../../../../core/services/product.service';
import { ToastService } from '../../../../core/services/toast.service';

@Component({
  selector: 'app-product-edit',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './product-edit.html',
})
export class ProductEdit implements OnInit, HasUnsavedChanges {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  protected lookupService = inject(LookupService); // the template reads failedLookups()
  private toast = inject(ToastService);
  private router = inject(Router);

  id = input.required<string>(); // the :id in the URL (withComponentInputBinding)

  product = signal<ProductDetails | null>(null); // the loaded record, keeps rowVersion
  lookups = signal<Lookups | null>(null);
  loading = signal(true);
  submitting = signal(false);
  errorMessage = signal('');

  // No productCode: it can't change after creation, the page only displays it.
  form = this.fb.nonNullable.group({
    productName: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(1000)],
    categoryId: ['', Validators.required],
    unitId: ['', Validators.required],
    salePrice: ['', [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.lookupService.getAll().subscribe((data) => this.lookups.set(data));
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.productService.getById(+this.id()).subscribe({
      next: (data) => {
        this.product.set(data);
        // Form controls hold strings: numbers → toString(), null → ''.
        // reset() (not setValue) also marks the form as unchanged.
        this.form.reset({
          productName: data.productName,
          description: data.description ?? '',
          categoryId: data.categoryId.toString(),
          unitId: data.unitId.toString(),
          salePrice: data.salePrice.toString(),
        });
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('This product could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  // Called by unsavedChangesGuard before leaving the page.
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  submit(): void {
    const current = this.product();
    if (!current) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    const v = this.form.getRawValue();

    this.productService
      .update(current.id, {
        productName: v.productName.trim(),
        description: v.description.trim() || null,
        categoryId: +v.categoryId,
        unitId: +v.unitId,
        salePrice: +v.salePrice,
        rowVersion: current.rowVersion,
      })
      .subscribe({
        next: (response) => {
          this.form.markAsPristine();
          this.toast.success(response?.message || 'Product updated successfully.');
          this.router.navigate(['/inventory/products']);
        },
        error: (error: HttpErrorResponse) => {
          this.submitting.set(false);
          // 409 = someone saved this product after we opened it.
          if (error.status === 409) {
            this.errorMessage.set(
              'Someone else changed this product while you were editing it. Load the latest version and try again.',
            );
          }
        },
      });
  }
}

/*
   GET product (rowVersion = A) → user edits → PUT with rowVersion A
                                                    ↓
                                     ┌──────────────┴──────────────┐
                              still A in database          changed to B by someone else
                                     ↓                             ↓
                                   saved                     409 → "Load latest version"
*/
