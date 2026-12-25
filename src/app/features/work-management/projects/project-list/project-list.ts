import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isFinished, WorkItemRow } from '../../../../core/models/work-item.model';
import { WorkItemService } from '../../../../core/services/work-item.service';
import { DuePipe, isLate } from '../../../../shared/pipes/due.pipe';

@Component({
  selector: 'app-project-list',
  imports: [RouterLink, DuePipe],
  templateUrl: './project-list.html',
  styleUrl: './project-list.css',
})
export class ProjectList implements OnInit {
  private workItemService = inject(WorkItemService);

  projects = signal<WorkItemRow[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.workItemService.getProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('The projects could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  isFinished(project: WorkItemRow): boolean {
    return isFinished(project.statusCategory);
  }

  isLate(project: WorkItemRow): boolean {
    return !isFinished(project.statusCategory) && isLate(project.dueAt);
  }
}
