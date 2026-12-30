import { Component, input } from '@angular/core';

export interface Figure {
  label: string;
  value: number;
  attention?: boolean; // somebody has to do something when it is not 0
}

// One line of numbers above a part of the dashboard.
@Component({
  selector: 'app-figures',
  template: `
    <dl>
      @for (item of items(); track item.label) {
        <div>
          <dt>{{ item.label }}</dt>
          <dd><span [class.attention]="item.attention && item.value > 0">{{ item.value }}</span></dd>
        </div>
      }
    </dl>
  `,
  styleUrl: './figures.css',
})
export class Figures {
  items = input.required<Figure[]>();
}
