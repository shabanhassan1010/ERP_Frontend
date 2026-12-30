import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { texts } from '../../core/i18n/language';
import { DisplayOptions } from '../display-options/display-options';

@Component({
  selector: 'app-auth-layout',
  imports: [DisplayOptions, RouterOutlet],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  readonly t = texts;
}
