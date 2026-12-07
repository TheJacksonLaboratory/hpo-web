import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ContentPageComponent } from './content-page.component';

@Component({
  standalone: true,
  imports: [ContentPageComponent],
  template: `<app-content-page heading="License"><p id="body">Body text</p></app-content-page>`,
})
class HostComponent {}

describe('ContentPageComponent', () => {
  function render(): HTMLElement {
    const fixture = TestBed.configureTestingModule({ imports: [HostComponent] }).createComponent(HostComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('renders the heading as the page h1', () => {
    expect(render().querySelector('h1')?.textContent?.trim()).toBe('License');
  });

  it('projects the page content below the heading', () => {
    const section = render().querySelector('section');
    expect(section?.querySelector('h1 + #body')?.textContent).toBe('Body text');
  });

  it('does not set a title attribute that would show as a tooltip', () => {
    expect(render().querySelector('app-content-page')?.hasAttribute('title')).toBe(false);
  });
});
