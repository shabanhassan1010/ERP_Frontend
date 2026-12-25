import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { WorkflowStatus } from '../../../../core/models/work-domain.model';
import {
  CommentVisibility,
  isFinished,
  KIND_INFO,
  Move,
  WorkItemDetails,
} from '../../../../core/models/work-item.model';
import { ToastService } from '../../../../core/services/toast.service';
import { WorkDomainService } from '../../../../core/services/work-domain.service';
import { WorkItemService } from '../../../../core/services/work-item.service';
import { WorkItemTable } from '../../../../shared/components/work-item-table/work-item-table';
import { DuePipe, isLate } from '../../../../shared/pipes/due.pipe';
import { MoveDialog } from '../move-dialog/move-dialog';
import { StatusTrack } from '../status-track/status-track';

@Component({
  selector: 'app-work-item-detail',
  imports: [DatePipe, DuePipe, MoveDialog, ReactiveFormsModule, RouterLink, StatusTrack, WorkItemTable],
  templateUrl: './work-item-detail.html',
  styleUrl: './work-item-detail.css',
})
export class WorkItemDetail {
  private workItemService = inject(WorkItemService);
  private workDomainService = inject(WorkDomainService);
  private toast = inject(ToastService);

  id = input.required<string>(); // the :id in the URL (withComponentInputBinding)

  item = signal<WorkItemDetails | null>(null);
  statuses = signal<WorkflowStatus[]>([]);
  loading = signal(true);
  saving = signal(false);
  errorMessage = signal('');
  conflict = signal(false);
  pendingMove = signal<Move | null>(null); // the move that waits for a reason

  comment = new FormControl('', { nonNullable: true });
  internal = new FormControl(false, { nonNullable: true });

  readonly Visibility = CommentVisibility;

  kind = computed(() => {
    const item = this.item();
    return item ? KIND_INFO[item.kind] : null;
  });

  // IT-T-2026-000123 → the stub shows the last part large, because that is what people read out.
  refStart = computed(() => this.item()?.referenceNo.replace(/[^-]+$/, '') ?? '');
  refNumber = computed(() => this.item()?.referenceNo.match(/[^-]+$/)?.[0] ?? '');

  finished = computed(() => {
    const item = this.item();
    return !!item && isFinished(item.statusCategory);
  });
  late = computed(() => !this.finished() && isLate(this.item()?.dueAt ?? null));

  constructor() {
    // An effect and not ngOnInit: going from a project to one of its tasks can keep this
    // component alive and only change the id. untracked: only a new id may start a load.
    effect(() => {
      this.id();
      untracked(() => {
        this.item.set(null);
        this.load();
      });
    });
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.conflict.set(false);

    this.workItemService.getById(+this.id()).subscribe({
      next: (item) => {
        this.item.set(item);
        this.loading.set(false);
        this.loadStatuses(item.workDomainId);
      },
      error: () => {
        this.errorMessage.set('This item could not be loaded. It may be confidential or no longer exist.');
        this.loading.set(false);
      },
    });
  }

  startMove(move: Move): void {
    if (move.requiresReason) this.pendingMove.set(move);
    else this.sendMove(move, { reasonItemId: null, reason: null });
  }

  sendMove(move: Move, reason: { reasonItemId: number | null; reason: string | null }): void {
    const item = this.item()!;
    this.save(
      this.workItemService.move(item.id, {
        transitionId: move.transitionId,
        rowVersion: item.rowVersion,
        ...reason,
      }),
      (updated) => `${updated.referenceNo} is now “${updated.statusName}”.`,
    );
  }

  claim(): void {
    const item = this.item()!;
    this.save(
      this.workItemService.claim(item.id, item.rowVersion),
      (updated) => `${updated.referenceNo} is assigned to you.`,
    );
  }

  addComment(): void {
    const body = this.comment.value.trim();
    if (!body) return;

    this.save(
      this.workItemService.addComment(this.item()!.id, {
        body,
        visibility: this.internal.value ? CommentVisibility.Internal : CommentVisibility.Public,
      }),
      () => {
        this.comment.reset();
        return 'Comment added.';
      },
    );
  }

  // Every change works the same way: send it, show the item as it is now, tell the user.
  private save(request: Observable<WorkItemDetails>, message: (updated: WorkItemDetails) => string): void {
    this.saving.set(true);

    request.subscribe({
      next: (updated) => {
        this.item.set(updated);
        this.toast.success(message(updated));
        this.saving.set(false);
        this.pendingMove.set(null);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        // 409 = someone changed the item after we loaded it. The page says what to do next.
        if (error.status === 409) {
          this.pendingMove.set(null);
          this.conflict.set(true);
        }
      },
    });
  }

  private loadStatuses(workDomainId: number): void {
    this.workDomainService.getAll().subscribe({
      next: (domains) => this.statuses.set(domains.find((d) => d.id === workDomainId)?.statuses ?? []),
      error: () => {}, // the track then shows only the current status
    });
  }
}
