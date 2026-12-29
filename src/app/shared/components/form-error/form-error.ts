import { afterRenderEffect, Component, ElementRef, input, viewChild } from '@angular/core';

// The error of a whole form, at its top. In a long dialog the person presses the button at the
// bottom, so the top can be out of sight: a new message scrolls itself into view.
@Component({
  selector: 'app-form-error',
  template: `
    @if (message()) {
      <p #box class="notice notice-error" role="alert">{{ message() }}</p>
    }
  `,
  // contents: without a message it takes no place, not even the gap of the form's grid.
  styles: `
    :host { display: contents; }
    p { scroll-margin: 24px; }
  `,
})
export class FormError {
  message = input.required<string>(); // '' = no error

  private box = viewChild<ElementRef<HTMLElement>>('box');

  constructor() {
    afterRenderEffect(() => {
      if (this.message()) this.box()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }
}
