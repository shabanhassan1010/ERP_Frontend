import { Injectable, Signal, signal } from '@angular/core';

export interface FormOnScreen {
  heading: Signal<string>;
  close(): Promise<boolean>; // false: the person stays in the form
}

// The form that is open in place of its list (<app-form-page>). The bar at the top shows its name, and
// openFormGuard closes it before another page opens.
@Injectable({ providedIn: 'root' })
export class OpenFormService {
  readonly current = signal<FormOnScreen | null>(null);
}
