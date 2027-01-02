import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { errorText } from '../../../core/http-error';
import { language, serverText, texts } from '../../../core/i18n/language';
import { ChecklistItem, OFFERS, WORK_DOMAIN_ROLES, WORK_RULES, WorkDomainDetails, WorkDomainStaff } from '../../../core/models/work-domain.model';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { WorkDomainService } from '../../../core/services/work-domain.service';
import { RowMenu } from '../../../shared/components/row-menu/row-menu';
import { GiveRole } from '../give-role/give-role';
import { WorkDomainForm } from '../work-domain-form/work-domain-form';

// Their screens come with the next story of the backend, so nobody can finish these points yet.
const COMES_LATER = ['STATUSES', 'PRIORITIES', 'CATEGORIES'];

// One department: what it still needs before it can open, who has a role in it, and its settings.
@Component({
  selector: 'app-work-domain-page',
  imports: [GiveRole, RouterLink, RowMenu, WorkDomainForm],
  templateUrl: './work-domain-page.html',
  styleUrl: './work-domain-page.css',
})
export class WorkDomainPage {
  private workDomainService = inject(WorkDomainService);
  private confirm = inject(ConfirmService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly t = texts;
  readonly switches = [...OFFERS, ...WORK_RULES];

  domain = signal<WorkDomainDetails | null>(null);
  errorMessage = signal('');
  dialog = signal<'edit' | 'role' | null>(null);
  saving = signal(false); // one change at a time

  // Both names, the one in the language of the screen first.
  names = computed(() => {
    const domain = this.domain();
    if (!domain?.nameAr) return [domain?.nameEn];
    return language() === 'ar' ? [domain.nameAr, domain.nameEn] : [domain.nameEn, domain.nameAr];
  });

  // The setup admins first: the department needs one.
  staff = computed(() => {
    const staff = this.domain()?.staff ?? [];
    return WORK_DOMAIN_ROLES.flatMap((role) => staff.filter((person) => person.role === role));
  });

  private request?: Subscription;

  constructor() {
    // The bell can open the department that is open already, because its setup admin has just left. Then the address
    // stays the same, and only the end of the navigation says that the person asked for it.
    const router = inject(Router);
    const madeBy = router.currentNavigation()?.id; // null after a reload: the layout draws this page when the navigation is over
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        filter((event) => event.id !== madeBy),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.load());
    this.load();
  }

  load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.domain()?.workDomainId !== id) {
      this.domain.set(null);
      this.dialog.set(null);
    }

    this.request?.unsubscribe();
    this.errorMessage.set('');
    this.request = this.workDomainService.getOne(id).subscribe({
      next: (domain) => this.domain.set(domain),
      error: (error: HttpErrorResponse) => {
        this.domain.set(null);
        this.dialog.set(null);
        this.errorMessage.set(errorText(error));
      },
    });
  }

  // A new point of the backend still shows, in the words of the server.
  checklistText(item: ChecklistItem): string {
    const words: Record<string, string> = texts().workDomains.checklist;
    return words[item.key] ?? serverText(item.text);
  }

  comesLater(item: ChecklistItem): boolean {
    return !item.isDone && COMES_LATER.includes(item.key);
  }

  // The server refuses to end this role: an open department needs a setup admin.
  isLastSetupAdmin(person: WorkDomainStaff): boolean {
    const domain = this.domain()!;
    return domain.isActive && person.role === 'Admin' && domain.staff.filter((s) => s.role === 'Admin').length === 1;
  }

  async endRole(person: WorkDomainStaff): Promise<void> {
    const domain = this.domain()!;
    const t = texts().workDomains;
    const sure = await this.confirm.ask({
      title: t.endRoleTitle(person.nameEn, t.roles[person.role]),
      message: t.endRoleText,
      confirmText: t.endRole,
      cancelText: t.keepRole,
      danger: true,
    });
    if (!sure) return;

    this.saving.set(true);
    this.workDomainService.endRole(domain.workDomainId, person.workDomainStaffId).subscribe({
      next: (response) => {
        this.saving.set(false);
        this.toast.success(serverText(response.message));
        this.show(response.data);
      },
      error: (error: HttpErrorResponse) => {
        // errorInterceptor shows the reason. These say that the department is not as it was on the screen.
        this.saving.set(false);
        if ([404, 409, 422].includes(error.status) && this.domain()?.workDomainId === domain.workDomainId) this.load();
      },
    });
  }

  // After each of the two dialogs.
  onSaved(domain: WorkDomainDetails): void {
    this.dialog.set(null);
    this.show(domain);
  }

  // The answer of a change is newer than a load that is still on its way. The person may have opened another department by now.
  private show(domain: WorkDomainDetails): void {
    if (this.domain()?.workDomainId !== domain.workDomainId) return;
    this.request?.unsubscribe();
    this.domain.set(domain);
  }
}
