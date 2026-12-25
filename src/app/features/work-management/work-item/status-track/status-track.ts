import { Component, computed, input } from '@angular/core';
import { ItemKind, StatusCategory } from '../../../../core/models/work-item.model';
import { WorkflowStatus } from '../../../../core/models/work-domain.model';

interface Step {
  name: string;
  state: 'done' | 'current' | 'next';
}

// The path of an item through its department's own statuses, with the place it has reached.
@Component({
  selector: 'app-status-track',
  templateUrl: './status-track.html',
  styleUrl: './status-track.css',
})
export class StatusTrack {
  statuses = input.required<WorkflowStatus[]>(); // all statuses of the department
  kind = input.required<ItemKind>();
  currentName = input.required<string>();
  currentCategory = input.required<StatusCategory>();

  steps = computed<Step[]>(() => {
    // On hold and cancelled are side roads, so they show only while the item is there.
    const path = this.statuses()
      .filter((status) => status.itemKind === this.kind())
      .filter(
        (status) =>
          status.name === this.currentName() ||
          (status.category !== StatusCategory.OnHold && status.category !== StatusCategory.Cancelled),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    // The department list is still loading, or could not load: show at least where we are.
    const position = path.findIndex((status) => status.name === this.currentName());
    if (position < 0) return [{ name: this.currentName(), state: 'current' }];

    const steps = path.map<Step>((status, index) => ({
      name: status.name,
      state: index < position ? 'done' : index === position ? 'current' : 'next',
    }));

    // A cancelled item never reached the other steps.
    return this.currentCategory() === StatusCategory.Cancelled
      ? [steps[0], steps[position]]
      : steps;
  });
}
