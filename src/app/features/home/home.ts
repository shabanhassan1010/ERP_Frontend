import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MyWork } from '../../core/models/work-item.model';
import { AuthService } from '../../core/services/auth.service';
import { WorkItemService } from '../../core/services/work-item.service';
import { WorkItemTable } from '../../shared/components/work-item-table/work-item-table';

@Component({
  selector: 'app-home',
  imports: [RouterLink, WorkItemTable],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private workItemService = inject(WorkItemService);

  displayName = inject(AuthService).displayName;

  work = signal<MyWork | null>(null);
  loading = signal(true);
  errorMessage = signal('');

  // Lists without rows are left out: someone who only opens tickets has no queue.
  sections = computed(() => {
    const work = this.work();
    if (!work) return [];

    return [
      { title: 'Assigned to you', items: work.assigned },
      { title: 'Waiting in your team’s queue', items: work.queue },
      { title: 'Tickets you opened', items: work.requested },
    ].filter((section) => section.items.length > 0);
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.workItemService.getMine().subscribe({
      next: (work) => {
        this.work.set(work);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Your work could not be loaded.');
        this.loading.set(false);
      },
    });
  }
}
