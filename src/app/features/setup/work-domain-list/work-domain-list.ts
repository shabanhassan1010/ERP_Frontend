import { Component, inject, OnInit, signal } from '@angular/core';
import { WorkDomain } from '../../../core/models/work-domain.model';
import { ItemKind } from '../../../core/models/work-item.model';
import { WorkDomainService } from '../../../core/services/work-domain.service';

// Read-only for now: shows an administrator how each department is set up.
@Component({
  selector: 'app-work-domain-list',
  templateUrl: './work-domain-list.html',
  styleUrl: './work-domain-list.css',
})
export class WorkDomainList implements OnInit {
  private workDomainService = inject(WorkDomainService);

  workDomains = signal<WorkDomain[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.workDomainService.getAll().subscribe({
      next: (domains) => {
        this.workDomains.set(domains);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('The departments could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  services(domain: WorkDomain): string {
    const names = [
      domain.ticketsEnabled && 'Tickets',
      domain.tasksEnabled && 'Tasks',
      domain.projectsEnabled && 'Projects',
    ].filter(Boolean);
    return names.join(', ') || 'None';
  }

  ticketStatuses(domain: WorkDomain): string {
    return domain.statuses
      .filter((status) => status.itemKind === ItemKind.Ticket)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((status) => status.name)
      .join(', ');
  }

  categories(domain: WorkDomain): string {
    return domain.categories.map((category) => category.name).join(', ');
  }
}
