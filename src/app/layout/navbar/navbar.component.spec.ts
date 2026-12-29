import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  beforeAll(() => {
    // jsdom has no matchMedia; PrimeNG's menubar uses it for its breakpoint.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  });

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [NavbarComponent, NoopAnimationsModule],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('renders the main links', () => {
    const labels = Array.from(render().querySelectorAll('.p-menubar-item-link > span:first-child')).map((el) =>
      el.textContent?.trim(),
    );
    expect(labels).toEqual(['Data', 'Tools', 'Documentation']);
  });

  const toolsItem = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('li.p-menubar-item')).find((li) => li.textContent?.includes('Tools'));

  /** Clicks the Tools link and returns the event, to check whether its default action was prevented. */
  function clickTools(el: HTMLElement, init: MouseEventInit = {}): MouseEvent {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    toolsItem(el)?.querySelector('a')?.dispatchEvent(event);
    return event;
  }

  it('shows Tools as an active link tagged Soon', () => {
    const item = toolsItem(render());
    expect(item?.classList).not.toContain('p-disabled');
    expect(item?.querySelector('a')?.getAttribute('href')).toBe('/#tools');
    expect(item?.querySelector('.app-navbar__badge')?.textContent?.trim()).toBe('Soon');
  });

  describe('clicking Tools', () => {
    let scrollTo: jest.SpyInstance;
    let navigate: jest.SpyInstance;
    let el: HTMLElement;
    let section: HTMLElement;

    beforeEach(() => {
      el = render();
      scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
      navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      section = document.createElement('section');
      section.id = 'tools';
      section.getBoundingClientRect = () => ({ top: 500 }) as DOMRect;
    });

    afterEach(() => {
      section.remove();
      jest.restoreAllMocks();
    });

    it('scrolls to the tools section without navigating when it is on the page', () => {
      document.body.appendChild(section);
      const event = clickTools(el);
      expect(scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'smooth' });
      expect(navigate).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(true);
    });

    it('scrolls instantly when the reader prefers reduced motion', () => {
      document.body.appendChild(section);
      jest.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
      clickTools(el);
      expect(scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'auto' });
    });

    it('opens the home page at the tools section from any other page', () => {
      const event = clickTools(el);
      expect(navigate).toHaveBeenCalledWith(['/'], { fragment: 'tools' });
      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves a click with a modifier key to the browser', () => {
      document.body.appendChild(section);
      const event = clickTools(el, { metaKey: true });
      expect(scrollTo).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    });
  });

  it('opens Documentation in a new tab', () => {
    const link = Array.from(render().querySelectorAll<HTMLAnchorElement>('a.p-menubar-item-link')).find((a) =>
      a.textContent?.includes('Documentation'),
    );
    expect(link?.getAttribute('href')).toBe('https://obophenotype.github.io/human-phenotype-ontology/');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener');
  });

  it('shows the Clinical Clipboard button', () => {
    expect(render().querySelector('.p-menubar-end app-clinical-clipboard button')).toBeTruthy();
  });
});
