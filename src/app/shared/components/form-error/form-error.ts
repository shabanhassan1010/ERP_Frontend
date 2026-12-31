import { afterRenderEffect, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { texts } from '../../../core/i18n/language';

// The error of a whole form, at its top. In a long dialog the person presses the button at the
// bottom, so the top can be out of sight: a new message scrolls itself into view.
// With [outdated] it also offers to load the row again, for an edit that somebody else was faster with.
@Component({
  selector: 'app-form-error',
  template: `
    @if (message()) {
      <div #box class="notice notice-error">
        <p role="alert">{{ message() }}</p>
        @if (outdated()) {
          <p>{{ t().form.loadAgainHint }}</p>
          <button type="button" class="btn btn-small" [disabled]="loading()" (click)="loadAgain.emit()">
            @if (loading()) { <span class="spinner"></span> } {{ t().form.loadAgain }}
          </button>
        }
      </div>
    }
  `,
  // contents: without a message it takes no place, not even the gap of the form's grid.
  styles: `
    :host { display: contents; }
    div { scroll-margin: 24px; }
    .btn { margin-top: 12px; }
  `,
})
export class FormError {
  message = input.required<string>(); // '' = no error
  outdated = input(false); // from changedBySomebodyElse()
  loading = input(false);
  loadAgain = output<void>();

  readonly t = texts;

  private box = viewChild<ElementRef<HTMLElement>>('box');

  constructor() {
    afterRenderEffect(() => {
      if (this.message()) this.box()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }
}
