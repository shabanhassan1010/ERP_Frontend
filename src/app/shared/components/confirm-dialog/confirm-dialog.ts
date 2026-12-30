import { Component, inject } from '@angular/core';
import { texts } from '../../../core/i18n/language';
import { ConfirmService } from '../../../core/services/confirm.service';
import { Modal } from '../modal/modal';

// Placed once in app.html. Any code can open it with ConfirmService.ask().
@Component({
  selector: 'app-confirm-dialog',
  imports: [Modal],
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  readonly t = texts;
  protected readonly confirm = inject(ConfirmService);
}
