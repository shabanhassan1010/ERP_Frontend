import { Component, input } from '@angular/core';

// One part of the dashboard: a white card with its name at the top.
// A control for the whole part gets the attribute folderAction, and stands beside the name.
@Component({
  selector: 'app-folder',
  template: `
    <section class="card">
      @if (heading()) {
        <div class="top">
          <h2 class="section-title"><bdi>{{ heading() }}</bdi></h2>
          <ng-content select="[folderAction]" />
        </div>
      }
      <ng-content />
    </section>
  `,
  styleUrl: './folder.css',
})
export class Folder {
  heading = input('');
}
