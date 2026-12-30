import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../../core/i18n/language';
import { percentText } from './percent';

export interface Bar {
  id: number | string;
  label: string;
  value: number;
  note?: string; // a second line, such as the company of a department
  link?: (string | number)[]; // a click opens this page
}

// Compares sizes: the longest bar first, and all of them on one measure.
@Component({
  selector: 'app-bar-chart',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <h3>{{ heading() }}</h3>
    <ul>
      @for (bar of shown(); track bar.id) {
        <li>
          @if (bar.link) {
            <a class="bar-row" [routerLink]="bar.link"><ng-container *ngTemplateOutlet="row; context: { $implicit: bar }" /></a>
          } @else if (pickable()) {
            <button type="button" class="bar-row" (click)="picked.emit(bar.id)">
              <ng-container *ngTemplateOutlet="row; context: { $implicit: bar }" />
            </button>
          } @else {
            <div class="bar-row"><ng-container *ngTemplateOutlet="row; context: { $implicit: bar }" /></div>
          }
        </li>
      }
    </ul>
    @if (bars().length - shown().length; as rest) {
      <p class="muted rest">{{ t().dashboard.more(rest) }}</p>
    }

    <ng-template #row let-bar>
      <span>
        <bdi class="label">{{ bar.label }}</bdi>
        @if (bar.note) { <span class="note"><bdi>{{ bar.note }}</bdi></span> }
      </span>
      <span class="track">
        <span class="bar" [style.width]="width(bar.value)"></span>
        <span class="value">{{ bar.value }}</span>
      </span>
      <span class="tip">{{ share(bar.value) }}</span>
    </ng-template>
  `,
  styleUrl: './charts.css',
})
export class BarChart {
  readonly t = texts;

  heading = input.required<string>();
  bars = input.required<Bar[]>();
  total = input.required<number>(); // the whole that a bar is a share of
  limit = input(8); // the table below the charts has the rest
  pickable = input(false, { transform: booleanAttribute });
  picked = output<number | string>();

  shown = computed(() => [...this.bars()].sort((a, b) => b.value - a.value).slice(0, this.limit()));
  private largest = computed(() => Math.max(1, ...this.bars().map((bar) => bar.value)));

  // 5ch stays free for the number after the longest bar.
  width(value: number): string {
    return `calc((100% - 5ch) * ${value / this.largest()})`;
  }

  share(value: number): string {
    return texts().dashboard.shareOf(percentText(value, this.total()), this.total());
  }
}
