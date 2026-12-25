import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes-guard';
import { WorkDomain } from '../../../../core/models/work-domain.model';
import { TicketService } from '../../../../core/services/ticket.service';
import { ToastService } from '../../../../core/services/toast.service';
import { WorkDomainService } from '../../../../core/services/work-domain.service';

@Component({
  selector: 'app-ticket-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './ticket-form.html',
  styleUrl: './ticket-form.css',
})
export class TicketForm implements OnInit, HasUnsavedChanges {
  private fb = inject(FormBuilder);
  private ticketService = inject(TicketService);
  private workDomainService = inject(WorkDomainService);
  private toast = inject(ToastService);
  private router = inject(Router);

  workDomains = signal<WorkDomain[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  submitting = signal(false);

  // nonNullable → every value is a string, never null.
  // 250 is the length of WORK_ITEM.Title in the database.
  form = this.fb.nonNullable.group({
    workDomainId: ['', Validators.required],
    ticketTypeId: ['', Validators.required],
    categoryId: ['', Validators.required],
    priorityId: ['', Validators.required],
    title: ['', [Validators.required, Validators.maxLength(250)]],
    description: [''],
  });

  // Copies of two form values as signals, so the computed() below can follow them.
  private domainId = signal('');
  private categoryId = signal('');

  domain = computed(() => this.workDomains().find((d) => d.id.toString() === this.domainId()) ?? null);
  category = computed(() => this.domain()?.categories.find((c) => c.id.toString() === this.categoryId()) ?? null);

  constructor() {
    // Types, categories and priorities belong to one department,
    // so changing the department clears what was chosen from the old one.
    this.form.controls.workDomainId.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.domainId.set(value);
      const defaultPriority = this.domain()?.priorities.find((p) => p.isDefault);
      this.form.patchValue({
        ticketTypeId: '',
        categoryId: '',
        priorityId: defaultPriority?.id.toString() ?? '',
      });
    });

    // A category can suggest its own priority. The user can still change it.
    this.form.controls.categoryId.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.categoryId.set(value);
      const suggested = this.category()?.defaultPriorityId;
      if (suggested) this.form.controls.priorityId.setValue(suggested.toString());
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.workDomainService.getAll().subscribe({
      next: (domains) => {
        this.workDomains.set(domains.filter((d) => d.isActive && d.ticketsEnabled));
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('The departments could not be loaded.');
        this.loading.set(false);
      },
    });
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

    this.ticketService
      .create({
        workDomainId: +v.workDomainId,
        ticketTypeId: +v.ticketTypeId,
        categoryId: +v.categoryId,
        priorityId: +v.priorityId,
        title: v.title.trim(),
        description: v.description.trim() || null,
      })
      .subscribe({
        next: (ticket) => {
          this.form.markAsPristine(); // so the guard doesn't ask before leaving
          this.toast.success(`Ticket ${ticket.referenceNo} opened.`);
          this.router.navigate(['/work/tickets', ticket.id]);
        },
        error: () => this.submitting.set(false), // errorInterceptor already showed a toast
      });
  }
}
