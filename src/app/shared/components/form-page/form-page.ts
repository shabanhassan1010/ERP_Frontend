import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, OnInit, output } from '@angular/core';
import { texts } from '../../../core/i18n/language';
import { ConfirmService } from '../../../core/services/confirm.service';
import { OpenFormService } from '../../../core/services/open-form.service';

// The frame of a form that adds or edits a row. It takes the place of the list, and styles.css hides the list
// behind it, so the filters and the page of the list are still there afterwards.
// The form inside needs id="page-form": the Save button is in the head, outside the form.
@Component({
  selector: 'app-form-page',
  templateUrl: './form-page.html',
  styleUrl: './form-page.css',
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class FormPage implements OnInit {
  heading = input.required<string>();
  saveLabel = input.required<string>();
  savingLabel = input('');
  dirty = input(false); // something was typed
  saving = input(false); // the answer of the server closes the form
  waiting = input(false); // something that the form needs is still loading
  closed = output<void>();

  readonly t = texts;

  private confirm = inject(ConfirmService);
  private openForm = inject(OpenFormService);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const page = document.documentElement;
    const opener = document.activeElement as HTMLElement | null;
    const scrolled = page.scrollTop;

    afterNextRender(() => {
      page.scrollTop = 0;
      element.querySelector<HTMLElement>('form :is(input, select, textarea):enabled')?.focus({ preventScroll: true });
    });

    inject(DestroyRef).onDestroy(() => {
      this.openForm.current.set(null);
      // The list is on the screen again only after this.
      setTimeout(() => {
        page.scrollTop = scrolled;
        opener?.focus({ preventScroll: true });
      });
    });
  }

  ngOnInit(): void {
    this.openForm.current.set(this);
  }

  async close(): Promise<boolean> {
    if (this.saving()) return false;
    if (this.dirty() && !(await this.confirm.askToDiscard())) return false;
    this.closed.emit();
    return true;
  }

  // A question above the form has its own Escape.
  onEscape(): void {
    if (!this.confirm.current()) this.close();
  }
}
