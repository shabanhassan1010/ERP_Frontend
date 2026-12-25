import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isFinished, StatusCategory, WorkItemRow } from '../../../../core/models/work-item.model';
import { WorkItemService } from '../../../../core/services/work-item.service';
import { DuePipe, isLate } from '../../../../shared/pipes/due.pipe';

// Departments have their own status names, so the columns use the fixed categories.
// That way IT and HR tasks fit on one board. The card shows the department's own name.
const COLUMNS: { title: string; categories: StatusCategory[] }[] = [
  { title: 'To do', categories: [StatusCategory.New, StatusCategory.Open] },
  { title: 'In progress', categories: [StatusCategory.InProgress] },
  { title: 'On hold', categories: [StatusCategory.OnHold] },
  { title: 'Done', categories: [StatusCategory.Resolved, StatusCategory.Closed] },
];

@Component({
  selector: 'app-task-board',
  imports: [RouterLink, DuePipe],
  templateUrl: './task-board.html',
  styleUrl: './task-board.css',
})
export class TaskBoard implements OnInit {
  private workItemService = inject(WorkItemService);

  tasks = signal<WorkItemRow[]>([]);
  workDomainId = signal('');
  loading = signal(true);
  errorMessage = signal('');

  // Only the departments that have tasks here, so every choice shows something.
  departments = computed(() => {
    const names = new Map(this.tasks().map((task) => [task.workDomainId, task.workDomainName]));
    return [...names].map(([id, name]) => ({ id, name }));
  });

  columns = computed(() => {
    const visible = this.tasks().filter(
      (task) => !this.workDomainId() || task.workDomainId.toString() === this.workDomainId(),
    );
    return COLUMNS.map((column) => ({
      title: column.title,
      tasks: visible.filter((task) => column.categories.includes(task.statusCategory)),
    }));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.workItemService.getTasks().subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('The tasks could not be loaded.');
        this.loading.set(false);
      },
    });
  }

  isFinished(task: WorkItemRow): boolean {
    return isFinished(task.statusCategory);
  }

  isLate(task: WorkItemRow): boolean {
    return !isFinished(task.statusCategory) && isLate(task.dueAt);
  }
}
