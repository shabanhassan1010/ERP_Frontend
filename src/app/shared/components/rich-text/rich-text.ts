import { Component, computed, input } from '@angular/core';
import { BOLD_END, BOLD_START } from '../../../core/i18n/marks';

const BOLD = new RegExp(`(${BOLD_START}[^${BOLD_END}]*${BOLD_END})`);

// A sentence of core/i18n with bold parts in it. Everything is shown as text, so a name with HTML in it is harmless.
@Component({
  selector: 'app-rich-text',
  template: `
    @for (part of parts(); track $index) {
      @if (part.bold) { <strong>{{ part.text }}</strong> } @else { <span>{{ part.text }}</span> }
    }
  `,
})
export class RichText {
  text = input.required<string>();

  parts = computed(() =>
    this.text()
      .split(BOLD)
      .filter(Boolean)
      .map((part) => (part.startsWith(BOLD_START) ? { bold: true, text: part.slice(1, -1) } : { bold: false, text: part })),
  );
}
