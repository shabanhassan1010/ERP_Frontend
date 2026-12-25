import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes-guard';
import { Lookups } from '../../../../core/models/lookup.model';
import { LookupService } from '../../../../core/services/lookup.service';
import { ProductService } from '../../../../core/services/product.service';
import { ToastService } from '../../../../core/services/toast.service';

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.html',
})
export class ProductForm implements OnInit, HasUnsavedChanges {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  protected lookupService = inject(LookupService); // the template reads failedLookups()
  private toast = inject(ToastService);
  private router = inject(Router);

  lookups = signal<Lookups | null>(null);
  submitting = signal(false);

  // nonNullable → every value is a string, never null.
  // Keep the limits equal to the backend validator, so the user sees the error before a 400.
  form = this.fb.nonNullable.group({
    productCode: ['', [Validators.required, Validators.maxLength(50)]],
    productName: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(1000)],
    categoryId: ['', Validators.required],
    unitId: ['', Validators.required],
    salePrice: ['', [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.lookupService.getAll().subscribe((data) => this.lookups.set(data));
  }

  // Called by unsavedChangesGuard before leaving the page.
  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched(); // show every field error at once
      return;
    }

    this.submitting.set(true);
    const v = this.form.getRawValue();

    this.productService
      .create({
        productCode: v.productCode.trim(),
        productName: v.productName.trim(),
        description: v.description.trim() || null,
        categoryId: +v.categoryId,
        unitId: +v.unitId,
        salePrice: +v.salePrice,
      })
      .subscribe({
        next: (response) => {
          this.form.markAsPristine(); // so the guard doesn't ask "leave without saving?"
          this.toast.success(response?.message || 'Product created successfully.');
          this.router.navigate(['/inventory/products']);
        },
        error: () => this.submitting.set(false), // errorInterceptor already showed a toast
      });
  }
}
