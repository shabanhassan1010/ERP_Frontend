import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isFinished, KIND_INFO, WorkItemRow } from '../../../core/models/work-item.model';
import { DuePipe, isLate } from '../../pipes/due.pipe';

// The table of tickets, tasks or projects. It only displays rows; the page loads them.
@Component({
  selector: 'app-work-item-table',
  imports: [RouterLink, DuePipe],
  templateUrl: './work-item-table.html',
  styleUrl: './work-item-table.css',
})
export class WorkItemTable {
  items = input.required<WorkItemRow[]>();
  label = input.required<string>(); // read by screen readers, e.g. "Assigned to you"

  readonly kinds = KIND_INFO;
  readonly isFinished = isFinished;

  isLate(item: WorkItemRow): boolean {
    return !isFinished(item.statusCategory) && isLate(item.dueAt);
  }

  // No team: nobody received it yet. Team without a person: it waits in the team's queue.
  handledBy(item: WorkItemRow): string {
    return item.assigneeName ?? (item.teamName ? `${item.teamName} queue` : 'Not sent to a team yet');
  }
}
