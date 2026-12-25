import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Move } from '../../../../core/models/work-item.model';
import { Modal } from '../../../../shared/components/modal/modal';

// Asks for the reason of a move. The page sends the request and closes the dialog.
@Component({
  selector: 'app-move-dialog',
  imports: [ReactiveFormsModule, Modal],
  templateUrl: './move-dialog.html',
})
export class MoveDialog {
  private fb = inject(FormBuilder);

  move = input.required<Move>();
  saving = input.required<boolean>();

  confirmed = output<{ reasonItemId: number | null; reason: string | null }>();
  cancelled = output<void>();

  form = this.fb.nonNullable.group({
    reasonItemId: [''],
    reason: ['', Validators.maxLength(500)],
  });

  // Turns on the messages after the first try, not while the user is still typing.
  tried = signal(false);

  // A list of reasons, when the department has one. Some reasons ("Other") also need text.
  private chosenId = signal('');
  needsText = computed(
    () =>
      this.move().reasons.length === 0 ||
      this.move().reasons.some((r) => r.id.toString() === this.chosenId() && r.requiresText),
  );

  onReasonChange(id: string): void {
    this.chosenId.set(id);
  }

  save(): void {
    this.tried.set(true);
    const v = this.form.getRawValue();

    if (this.move().reasons.length > 0 && !v.reasonItemId) return;
    if (this.needsText() && !v.reason.trim()) return;
    if (this.form.invalid) return;

    this.confirmed.emit({
      reasonItemId: v.reasonItemId ? +v.reasonItemId : null,
      reason: v.reason.trim() || null,
    });
  }
}
