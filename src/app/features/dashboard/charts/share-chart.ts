import { Component, computed, input } from '@angular/core';
import { percentText } from './percent';

export interface Share {
  label: string;
  value: number;
  color: 'first' | 'second' | 'off'; // second = somebody should look at it, off = only context
}

// One whole and its parts. The list under the bar says every number, so the bar needs no words.
@Component({
  selector: 'app-share-chart',
  template: `
    <h3>{{ heading() }}</h3>
    <div class="whole" aria-hidden="true">
      @for (part of parts(); track part.label) {
        @if (part.value) {
          <span class="part" [class.second]="part.color === 'second'" [class.off]="part.color === 'off'" [style.flex-grow]="part.value"></span>
        }
      }
      @if (!total()) { <span class="empty"></span> }
    </div>
    <ul class="parts">
      @for (part of parts(); track part.label) {
        <li>
          <span class="swatch" [class.second]="part.color === 'second'" [class.off]="part.color === 'off'"></span>
          <span class="name">{{ part.label }}</span>
          <span class="value">{{ part.value }}</span>
          <span class="share">{{ percent(part.value) }}</span>
        </li>
      }
    </ul>
  `,
  styleUrl: './charts.css',
})
export class ShareChart {
  heading = input.required<string>();
  parts = input.required<Share[]>();

  total = computed(() => this.parts().reduce((sum, part) => sum + part.value, 0));

  percent(value: number): string {
    return percentText(value, this.total());
  }
}
