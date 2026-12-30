import { Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';

let nextId = 1;

// The button "Actions" of a table row, with the row's buttons in a small list that it opens.
// The list is the browser's own popover: it lies above everything, so the table can't cut it off, and it
// closes with Escape or a click outside. popovertarget connects the button to it without code.
@Component({
  selector: 'app-row-menu',
  template: `
    <button #opener type="button" class="btn btn-small" [attr.popovertarget]="id" [attr.aria-label]="'Actions for ' + name()">
      Actions
      <svg width="12" height="8" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
      </svg>
    </button>
    <div #list [id]="id" popover class="row-menu" (beforetoggle)="onToggle($event)" (click)="close()">
      <ng-content />
    </div>
  `,
})
export class RowMenu {
  name = input.required<string>(); // whose row it is, for a screen reader

  readonly id = `row-menu-${nextId++}`;

  private opener = viewChild.required<ElementRef<HTMLElement>>('opener');
  private list = viewChild.required<ElementRef<HTMLElement>>('list');
  private isOpen = signal(false);

  constructor() {
    // The list has a fixed place on the screen, so it would lose its row. true = also when only the table slides:
    // a scroll inside an element does not reach the document in another way.
    const close = () => this.close();
    document.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    });
  }

  // Under the button, or above it when there is no room below.
  onToggle(event: Event): void {
    const opens = (event as ToggleEvent).newState === 'open';
    this.isOpen.set(opens);
    if (!opens) return;

    const button = this.opener().nativeElement.getBoundingClientRect();
    const page = document.documentElement; // without the scrollbar
    const style = this.list().nativeElement.style;
    const above = page.clientHeight - button.bottom < 180;
    style.right = `${page.clientWidth - button.right}px`;
    style.top = above ? 'auto' : `${button.bottom + 4}px`;
    style.bottom = above ? `${page.clientHeight - button.top + 4}px` : 'auto';
  }

  // Also after a click on one of its buttons: the focus goes back to "Actions", and from there to the dialog.
  close(): void {
    if (this.isOpen()) this.list().nativeElement.hidePopover();
  }
}
