import { Component, input } from '@angular/core';

export interface Figure {
  label: string;
  value: number;
  icon: keyof typeof ICONS;
  attention?: boolean; // somebody has to do something when it is not 0
}

// The lines of a 24 by 24 drawing, like the icons of the menu.
const ICONS = {
  people: 'M5.5 8.5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M14.7 9.5a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0M2.5 19.5c.3-3.7 2.5-5.5 6-5.5s5.7 1.8 6 5.5M16 14.5c3.3-.3 5.2 1.3 5.5 4.5',
  joined: 'M6 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M3 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M19 8v6M16 11h6',
  left: 'M6 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M3 20c.4-4 2.8-6 6.5-6s6.1 2 6.5 6M16 11h6',
  missing: 'M12 4 2.5 20h19zM12 10v4.5M12 17.2v0',
  logins: 'M4 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M11 12l9-9M16 7l3 3M13.5 9.5l2 2',
  locked: 'M5.5 11h13v9h-13zM8 11V8a4 4 0 0 1 8 0v3',
};

// One line of numbers above a part of the dashboard.
@Component({
  selector: 'app-figures',
  template: `
    <dl>
      @for (item of items(); track item.label) {
        <div>
          <dt>
            {{ item.label }}
            <svg [class]="item.icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path [attr.d]="icons[item.icon]" />
            </svg>
          </dt>
          <dd><span [class.attention]="item.attention && item.value > 0">{{ item.value }}</span></dd>
        </div>
      }
    </dl>
  `,
  styleUrl: './figures.css',
})
export class Figures {
  readonly icons = ICONS;
  items = input.required<Figure[]>();
}
