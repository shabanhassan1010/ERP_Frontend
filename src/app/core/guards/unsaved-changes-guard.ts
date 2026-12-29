// src/app/core/guards/unsaved-changes-guard.ts
import { CanDeactivateFn } from '@angular/router';
import { ConfirmService } from '../services/confirm.service';
import { inject } from '@angular/core';

export interface HasUnsavedChanges 
{
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = component => 
{
  if (!component.hasUnsavedChanges()) return true;

  return inject(ConfirmService).ask({
    title: 'Leave this page?',
    message: "You haven't saved what you typed, and it will be lost.",
    confirmText: 'Leave page',
    cancelText: 'Keep editing',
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