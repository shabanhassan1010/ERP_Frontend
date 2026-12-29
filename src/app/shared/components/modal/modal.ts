import { afterNextRender, booleanAttribute, Component, ElementRef, input, output, viewChild } from '@angular/core';

let nextId = 1;

// The frame of every dialog. It uses the browser's own <dialog>, which keeps the keyboard
// focus inside, blocks the page behind it and gives focus back when it closes.
// The parent shows it with @if and removes it when (dismissed) fires.
@Component({
  selector: 'app-modal',
  template: `
    <dialog #dialog [class.small]="small()" [attr.aria-labelledby]="headingId" (cancel)="onEscape($event)" (click)="onClick($event)">
      <div class="body">
        <h2 [id]="headingId">{{ heading() }}</h2>
        <ng-content />
      </div>
    </dialog>
  `,
  styleUrl: './modal.css',
})
export class Modal {
  heading = input.required<string>();
  small = input(false, { transform: booleanAttribute }); // true for a question, false for a form
  dismissed = output<void>(); // Escape, or a click outside the box

  // Its own id: the "Discard your changes?" question opens above a form that is also a dialog.
  readonly headingId = `modal-title-${nextId++}`;

  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  // Stop the browser from closing it by itself: the parent owns the state.
  onEscape(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  // The content fills the box, so a click on <dialog> itself is a click on the backdrop.
  onClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.dismissed.emit();
  }
}
