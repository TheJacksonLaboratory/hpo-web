import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ToolSectionComponent } from './tool-section.component';

describe('ToolSectionComponent', () => {
  let fixture: ComponentFixture<ToolSectionComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToolSectionComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(ToolSectionComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  const titles = () =>
    Array.from(element.querySelectorAll('h3')).map((h) => h.textContent?.trim());

  it('lists LIRICAL in place of Exomiser', () => {
    expect(titles()).toContain('LIRICAL');
    expect(titles()).not.toContain('Exomiser');
    expect(element.textContent).not.toContain('Exomiser');
  });

  it('marks LIRICAL as coming soon, with no link', () => {
    const card = Array.from(element.querySelectorAll('h3'))
      .find((h) => h.textContent?.trim() === 'LIRICAL')
      ?.parentElement;
    expect(card?.textContent).toContain('Coming soon');
    expect(element.querySelector('a[href*="LIRICAL"]')).toBeNull();
  });
});
