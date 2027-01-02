import { Component } from '@angular/core';

// The sign of the ERP: three lines of a list. In the menu and on the sign-in page.
@Component({
  selector: 'app-brand-mark',
  template: `
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <rect class="ground" width="28" height="28" rx="7" />
      <path d="M8 9h12M8 14h8M8 19h12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" />
    </svg>
  `,
  styles: ':host { display: grid; flex: none; } .ground { fill: var(--accent); }',
})
export class BrandMark {}
