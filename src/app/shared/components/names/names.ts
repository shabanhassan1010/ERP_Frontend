import { booleanAttribute, Component, computed, input } from '@angular/core';
import { language } from '../../../core/i18n/language';

// The two names of a row in a table. The one in the language of the screen comes first. Usually the other one is at
// the other side of the same line, like a letterhead, and with `below` it is under it.
@Component({
  selector: 'app-names',
  template: `
    <span class="main" [lang]="first().lang" dir="auto">{{ first().text }}</span>
    @if (second(); as other) {
      <span [class.second]="below()" [lang]="other.lang" dir="auto">{{ other.text }}</span>
    }
  `,
  host: { '[class.names]': '!below()' },
})
export class Names {
  of = input.required<{ nameEn: string; nameAr: string | null }>();
  below = input(false, { transform: booleanAttribute });

  private english = computed(() => ({ lang: 'en', text: this.of().nameEn }));
  private arabic = computed(() => {
    const text = this.of().nameAr;
    return text ? { lang: 'ar', text } : null; // the Arabic name is optional
  });

  first = computed(() => (language() === 'ar' && this.arabic()) || this.english());
  second = computed(() => (this.first().lang === 'ar' ? this.english() : this.arabic()));
}
