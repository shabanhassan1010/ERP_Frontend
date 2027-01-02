import { Component, input } from '@angular/core';

// The moving picture behind the sign-in form: a company at work. Everything moves with CSS, so there is no video to
// load, and the dark mode turns it into the evening.
@Component({
  selector: 'app-office-picture',
  templateUrl: './office-picture.html',
  styleUrls: ['./office-picture.css', './movement.css'],
  host: { 'aria-hidden': 'true', '[class.stopped]': 'stopped()' },
})
export class OfficePicture {
  stopped = input(false);
}
