import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CONSENT_STORAGE_KEY, GA_MEASUREMENT_ID } from '../../shared/consent/consent.service';
import { CookieBannerComponent } from './cookie-banner.component';

describe('CookieBannerComponent', () => {
  let fixture: ComponentFixture<CookieBannerComponent>;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [CookieBannerComponent],
      providers: [provideRouter([]), { provide: GA_MEASUREMENT_ID, useValue: '' }],
    });
    fixture = TestBed.createComponent(CookieBannerComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function button(el: HTMLElement, label: string): HTMLButtonElement {
    return Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === label
    )!;
  }

  afterEach(() => localStorage.clear());

  it('shows Accept and Decline when the visitor has not answered', () => {
    const el = render();

    expect(el.querySelector('[aria-label="Cookie consent"]')).not.toBeNull();
    expect(button(el, 'Accept')).toBeDefined();
    expect(button(el, 'Decline')).toBeDefined();
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/disclaimer');
  });

  it.each([
    ['Accept', 'granted'],
    ['Decline', 'denied'],
  ])('hides after %s and stores the answer', (label, choice) => {
    const el = render();

    button(el, label).click();
    fixture.detectChanges();

    expect(el.querySelector('[aria-label="Cookie consent"]')).toBeNull();
    expect(JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY)!).choice).toBe(choice);
  });

  it('stays hidden when the visitor has already answered', () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ choice: 'denied', at: Date.now() }));

    expect(render().querySelector('[aria-label="Cookie consent"]')).toBeNull();
  });
});
