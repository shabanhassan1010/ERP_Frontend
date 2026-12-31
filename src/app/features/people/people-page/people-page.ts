import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

// The page around the five lists. The menu at the side has their links, and the title is in each list.
// Each list is its own address, so a reload or a shared link opens the same one.
@Component({
  selector: 'app-people-page',
  imports: [RouterOutlet],
  templateUrl: './people-page.html',
})
export class PeoplePage {}
