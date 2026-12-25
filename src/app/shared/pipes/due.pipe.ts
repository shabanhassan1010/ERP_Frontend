import { formatDate } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// A date without a time ("2026-12-28") means the whole day, so it ends at midnight.
// Otherwise a task due today would already look late in the morning.
function endOf(value: string): number {
  return value.length === 10 ? new Date(`${value}T23:59:59`).getTime() : new Date(value).getTime();
}

export function isLate(value: string | null): boolean {
  return value !== null && endOf(value) < Date.now();
}

// '2026-12-25T14:00:00Z' → 'Due in 3 hours', 'Overdue by 2 days', 'Due 14 Jan 2027'
@Pipe({ name: 'due' })
export class DuePipe implements PipeTransform {
  transform(value: string | null): string {
    if (!value) return 'No due date';

    const left = endOf(value) - Date.now();
    if (left < 0) return `Overdue by ${this.duration(-left)}`;
    if (value.length === 10 && left < DAY) return 'Due today';
    if (left < 7 * DAY) return `Due in ${this.duration(left)}`;

    return `Due ${formatDate(value, 'd MMM y', 'en-US')}`;
  }

  private duration(ms: number): string {
    if (ms < HOUR) return this.count(Math.max(1, Math.floor(ms / 60_000)), 'minute');
    if (ms < DAY) return this.count(Math.floor(ms / HOUR), 'hour');
    return this.count(Math.floor(ms / DAY), 'day');
  }

  private count(amount: number, unit: string): string {
    return `${amount} ${unit}${amount === 1 ? '' : 's'}`;
  }
}
