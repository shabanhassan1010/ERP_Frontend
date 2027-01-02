import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { texts } from '../../core/i18n/language';
import { BrandMark } from '../brand-mark/brand-mark';
import { DisplayOptions } from '../display-options/display-options';
import { OfficePicture } from '../office-picture/office-picture';

// The frame of the sign-in page and the change password page: what the system is, and the form, on a moving picture.
@Component({
  selector: 'app-auth-layout',
  imports: [BrandMark, DisplayOptions, OfficePicture, RouterOutlet],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  readonly t = texts;
  stopped = signal(false); // the picture
}
