import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../../core/i18n/language';

export interface ChangeRow {
  id: number;
  label: string;
  joined: number;
  left: number;
  note?: string;
  link?: (string | number)[];
}

// Who grows and who shrinks: joined at one side of a line, left at the other, on one measure.
// A row where nothing happened is not drawn. The table below has it.
@Component({
  selector: 'app-change-chart',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <h3>{{ t().dashboard.changes }}</h3>
    @if (changed().length) {
      <div class="bar-row head" aria-hidden="true">
        <span></span>
        <span class="sides">
          <span class="key"><span class="swatch second"></span>{{ t().dashboard.left }}</span>
          <span class="key"><span class="swatch"></span>{{ t().dashboard.joined }}</span>
        </span>
      </div>
      <ul>
        @for (item of shown(); track item.id) {
          <li>
            @if (item.link) {
              <a class="bar-row" [routerLink]="item.link"><ng-container *ngTemplateOutlet="row; context: { $implicit: item }" /></a>
            } @else {
              <div class="bar-row"><ng-container *ngTemplateOutlet="row; context: { $implicit: item }" /></div>
            }
          </li>
        }
      </ul>
      @if (changed().length - shown().length; as rest) {
        <p class="muted rest">{{ t().dashboard.more(rest) }}</p>
      }
    } @else {
      <p class="muted">{{ t().dashboard.noChanges }}</p>
    }

    <ng-template #row let-item>
      <span>
        <bdi class="label">{{ item.label }}</bdi>
        @if (item.note) { <span class="note"><bdi>{{ item.note }}</bdi></span> }
      </span>
      <span class="sides" aria-hidden="true">
        <span class="track">
          @if (item.left) {
            <span class="bar out" [style.width]="width(item.left)"></span><span class="value">{{ item.left }}</span>
          }
        </span>
        <span class="track">
          @if (item.joined) {
            <span class="bar" [style.width]="width(item.joined)"></span><span class="value">{{ item.joined }}</span>
          }
        </span>
      </span>
      <span class="tip">{{ t().dashboard.joinedLeft(item.joined, item.left) }}</span>
    </ng-template>
  `,
  styleUrl: './charts.css',
})
export class ChangeChart {
  readonly t = texts;

  rows = input.required<ChangeRow[]>();
  limit = input(8);

  changed = computed(() =>
    this.rows()
      .filter((row) => row.joined + row.left > 0)
      .sort((a, b) => b.joined + b.left - (a.joined + a.left)),
  );
  shown = computed(() => this.changed().slice(0, this.limit()));
  private largest = computed(() => Math.max(1, ...this.rows().flatMap((row) => [row.joined, row.left])));

  // 4ch stays free for the number after the longest bar.
  width(value: number): string {
    return `calc((100% - 4ch) * ${value / this.largest()})`;
  }
}
