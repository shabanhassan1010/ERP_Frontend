// src/app/core/guards/unsaved-changes-guard.ts
import { CanDeactivateFn } from '@angular/router';
import { texts } from '../i18n/language';
import { ConfirmService } from '../services/confirm.service';
import { inject } from '@angular/core';

export interface HasUnsavedChanges 
{
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = component => 
{
  if (!component.hasUnsavedChanges()) return true;

  const t = texts().discard;
  return inject(ConfirmService).ask({
    title: t.leaveTitle,
    message: t.message,
    confirmText: t.leave,
    cancelText: t.keep,
    danger: true
  });
};


/*
                                                              Edit,Create Form
                                                                    ↓
                                                             User changes data
                                                                    ↓
                                                          User clicks another page
                                                                    ↓
                                                            unsavedChangesGuard
                                                                    ↓
                                                               "Are you sure?"
 */