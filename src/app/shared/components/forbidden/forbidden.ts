import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { texts } from '../../../core/i18n/language';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  templateUrl: './forbidden.html',
})
export class Forbidden {
  readonly t = texts;
}
