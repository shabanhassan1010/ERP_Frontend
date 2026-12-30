import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RowMenu } from './row-menu';

@Component({
  imports: [RowMenu],
  template: `<app-row-menu name="Nada"><button type="button" (click)="edited = true">Edit</button></app-row-menu>`,
})
class Page {
  edited = false;
}

// jsdom has no popover, so the test says itself that it opened.
describe('the actions of a row', () => {
  const open = () => {
    const fixture = TestBed.createComponent(Page);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const list = root.querySelector<HTMLElement>('.row-menu')!;
    list.hidePopover = vi.fn();
    list.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'open' }));
    return { fixture, root, list };
  };

  it('says whose row it is, and opens its own list', () => {
    const { root, list } = open();
    const button = root.querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Actions for Nada');
    expect(button.getAttribute('popovertarget')).toBe(list.id);
  });

  it('closes after a click on an action, and does it', () => {
    const { fixture, root, list } = open();
    root.querySelector<HTMLElement>('.row-menu button')!.click();
    expect(fixture.componentInstance.edited).toBe(true);
    expect(list.hidePopover).toHaveBeenCalledTimes(1);
  });

  it('closes when the table or the page slides away under it', () => {
    const { list } = open();
    document.body.dispatchEvent(new Event('scroll'));
    expect(list.hidePopover).toHaveBeenCalledTimes(1);
  });
});
