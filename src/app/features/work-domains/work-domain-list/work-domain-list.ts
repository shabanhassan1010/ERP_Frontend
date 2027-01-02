import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { errorText } from '../../../core/http-error';
import { texts } from '../../../core/i18n/language';
import { OFFERS, WorkDomain, WorkDomainDetails } from '../../../core/models/work-domain.model';
import { AuthService } from '../../../core/services/auth.service';
import { OpenFormService } from '../../../core/services/open-form.service';
import { WorkDomainService } from '../../../core/services/work-domain.service';
import { Names } from '../../../shared/components/names/names';
import { WorkDomainForm } from '../work-domain-form/work-domain-form';

// The departments that offer a service. The manager and the setup admin of one see only that row.
@Component({
  selector: 'app-work-domain-list',
  imports: [Names, RouterLink, WorkDomainForm],
  templateUrl: './work-domain-list.html',
})
export class WorkDomainList implements OnInit {
  private workDomainService = inject(WorkDomainService);
  private router = inject(Router);
  private openForm = inject(OpenFormService);

  readonly t = texts;
  readonly canAdd = inject(AuthService).canAddWorkDomains;

  items = signal<WorkDomain[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  adding = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.workDomainService.getAll().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(errorText(error));
        this.loading.set(false);
      },
    });
  }

  // 'Tickets, Projects'
  offersOf(domain: WorkDomain): string {
    const t = texts();
    return OFFERS.filter((key) => domain[key]).map((key) => t.workDomains.switches[key]).join(t.comma);
  }

  // What is still missing is on the page of the department.
  onAdded(domain: WorkDomainDetails): void {
    this.openForm.current.set(null); // it is saved, so openFormGuard has nothing to ask
    this.router.navigate(['/work-domains', domain.workDomainId]);
  }
}
