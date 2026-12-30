import { booleanAttribute, Component, computed, input } from '@angular/core';
import { dateText, texts } from '../../../core/i18n/language';
import { People } from '../../../core/models/dashboard.model';
import { Figure, Figures } from '../figures/figures';
import { peopleTree } from './people-tree';

// The people of a department or of a team: who is under whom, who joined and who left.
@Component({
  selector: 'app-people-part',
  imports: [Figures],
  templateUrl: './people-part.html',
  styleUrl: './people-part.css',
})
export class PeoplePart {
  readonly t = texts;
  readonly dateText = dateText;

  part = input.required<People>();
  // For a department: the person at the top reports to somebody outside the list. In a team that is always yourself.
  showTopManager = input(false, { transform: booleanAttribute });

  rows = computed(() => peopleTree(this.part().people));

  // The length of the lists, so the numbers and the names always say the same.
  figures = computed<Figure[]>(() => [
    { label: texts().dashboard.people, value: this.part().people.length },
    { label: texts().dashboard.joinedThisMonth, value: this.part().joined.length },
    { label: texts().dashboard.leftThisMonth, value: this.part().left.length },
  ]);

  changes = computed(() => [
    { title: texts().dashboard.joinedThisMonth, people: this.part().joined, none: texts().dashboard.nobodyJoined },
    { title: texts().dashboard.leftThisMonth, people: this.part().left, none: texts().dashboard.nobodyLeft },
  ]);
}
