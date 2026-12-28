import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhenotypeSource, SourcesCellComponent } from './sources-cell.component';

describe('SourcesCellComponent', () => {
  let fixture: ComponentFixture<SourcesCellComponent>;

  const sources = (count: number): PhenotypeSource[] =>
    Array.from({ length: count }, (_, i) => ({ label: `Source ${i + 1}`, href: `https://example.org/${i + 1}` }));

  const render = (items: PhenotypeSource[]) => {
    fixture.componentRef.setInput('sources', items);
    fixture.detectChanges();
  };

  const links = (): HTMLAnchorElement[] => Array.from(fixture.nativeElement.querySelectorAll('a'));
  const expandButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector('button');

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SourcesCellComponent] }).compileComponents();
    fixture = TestBed.createComponent(SourcesCellComponent);
  });

  it('shows three links and a "+2 more" button for five sources', () => {
    render(sources(5));

    expect(links().length).toBe(3);
    expect(expandButton()?.textContent?.trim()).toBe('+2 more');
    expect(expandButton()?.getAttribute('type')).toBe('button');
  });

  it('shows every link and drops the button once expanded', () => {
    render(sources(5));
    expandButton()!.click();
    fixture.detectChanges();

    expect(links().length).toBe(5);
    expect(expandButton()).toBeNull();
  });

  it('shows two sources as two links with no button', () => {
    render(sources(2));

    expect(links().length).toBe(2);
    expect(expandButton()).toBeNull();
  });

  it('shows exactly max sources with no button', () => {
    render(sources(3));

    expect(links().length).toBe(3);
    expect(expandButton()).toBeNull();
  });

  it('honours a custom max', () => {
    fixture.componentRef.setInput('max', 1);
    render(sources(3));

    expect(links().length).toBe(1);
    expect(expandButton()?.textContent?.trim()).toBe('+2 more');
  });

  it('opens every link in a new tab', () => {
    render(sources(5));
    expandButton()!.click();
    fixture.detectChanges();

    for (const link of links()) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener');
    }
  });

  it('points each link at its href', () => {
    render(sources(2));

    expect(links().map((link) => link.getAttribute('href'))).toEqual(['https://example.org/1', 'https://example.org/2']);
  });

  it('separates the links with a space', () => {
    render(sources(3));

    const text = fixture.nativeElement.textContent.replace(/\s+/g, ' ').trim();
    expect(text).toBe('Source 1 Source 2 Source 3');
  });

  it('separates the last visible link from the button with a space', () => {
    render(sources(5));

    const text = fixture.nativeElement.textContent.replace(/\s+/g, ' ').trim();
    expect(text).toBe('Source 1 Source 2 Source 3 +2 more');
  });

  it('shows one decorative external-link icon in each link', () => {
    render(sources(2));

    for (const link of links()) {
      const icons = link.querySelectorAll('i.pi.pi-external-link');
      expect(icons.length).toBe(1);
      expect(icons[0].getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('moves focus to the first newly revealed link when expanded', () => {
    document.body.appendChild(fixture.nativeElement);
    render(sources(5));
    expandButton()!.click();

    expect(document.activeElement).toBe(links()[3]);
    fixture.nativeElement.remove();
  });

  it('renders nothing for an empty list', () => {
    render([]);

    expect(links().length).toBe(0);
    expect(expandButton()).toBeNull();
  });
});
