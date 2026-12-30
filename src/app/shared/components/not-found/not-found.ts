import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';
import { texts } from '../../../core/i18n/language';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.html',
})
export class NotFound {
  readonly t = texts;
  private location = inject(Location);

  goBack(): void {
    this.location.back();
  }

}
