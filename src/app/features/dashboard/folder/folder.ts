import { Component, input } from '@angular/core';

// One part of the dashboard: a folder with its name on the tab, and white paper under it.
// A control for the whole folder gets the attribute folderAction, and stands next to the tab.
@Component({
  selector: 'app-folder',
  template: `
    <section>
      @if (heading()) {
        <div class="top">
          <h2><bdi>{{ heading() }}</bdi></h2>
          <ng-content select="[folderAction]" />
        </div>
      }
      <div class="paper" [class.with-tab]="heading()"><ng-content /></div>
    </section>
  `,
  styleUrl: './folder.css',
})
export class Folder {
  heading = input('');
}
