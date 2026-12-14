import { TestBed } from '@angular/core/testing';
import {
  CONSENT_MAX_AGE_MS,
  CONSENT_STORAGE_KEY,
  ConsentService,
  GA_MEASUREMENT_ID,
} from './consent.service';

type GtagWindow = Window & { dataLayer?: IArguments[]; gtag?: unknown };

const GTAG_SRC = 'script[src^="https://www.googletagmanager.com/gtag/js"]';

function createService(measurementId = 'G-TEST'): ConsentService {
  TestBed.configureTestingModule({
    providers: [{ provide: GA_MEASUREMENT_ID, useValue: measurementId }],
  });
  return TestBed.inject(ConsentService);
}

function storeConsent(choice: string, at = Date.now()): void {
  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ choice, at }));
}

function gtagScripts(): NodeListOf<Element> {
  return document.querySelectorAll(GTAG_SRC);
}

/** The gtag calls queued so far, as plain arrays. */
function gtagCalls(): unknown[][] {
  return ((window as GtagWindow).dataLayer ?? []).map((args) => Array.from(args));
}

describe('ConsentService', () => {
  afterEach(() => {
    localStorage.clear();
    gtagScripts().forEach((el) => el.remove());
    delete (window as GtagWindow).dataLayer;
    delete (window as GtagWindow).gtag;
    document.cookie.split(';').forEach((pair) => {
      document.cookie = `${pair.split('=')[0].trim()}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    });
  });

  it('shows the banner and loads nothing before the visitor answers', () => {
    const service = createService();

    expect(service.choice()).toBeNull();
    expect(service.bannerVisible()).toBe(true);
    expect(gtagScripts()).toHaveLength(0);
  });

  it('loads Google Analytics once, with analytics granted and ads denied, on accept', () => {
    const service = createService();

    service.accept();
    service.accept();

    expect(service.choice()).toBe('granted');
    expect(service.bannerVisible()).toBe(false);
    expect(gtagScripts()).toHaveLength(1);
    expect(gtagScripts()[0].getAttribute('src')).toBe(
      'https://www.googletagmanager.com/gtag/js?id=G-TEST'
    );
    expect(gtagCalls()).toEqual([
      [
        'consent',
        'default',
        {
          analytics_storage: 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        },
      ],
      ['consent', 'update', { analytics_storage: 'granted' }],
      ['js', expect.any(Date)],
      ['config', 'G-TEST', { cookie_domain: window.location.hostname }],
    ]);
    expect(JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY)!).choice).toBe('granted');
  });

  it('loads nothing on decline', () => {
    const service = createService();

    service.decline();

    expect(service.choice()).toBe('denied');
    expect(service.bannerVisible()).toBe(false);
    expect(gtagScripts()).toHaveLength(0);
  });

  it('reapplies a stored acceptance on load without showing the banner', () => {
    storeConsent('granted');

    const service = createService();

    expect(service.bannerVisible()).toBe(false);
    expect(gtagScripts()).toHaveLength(1);
  });

  it('asks again once a stored answer is older than 12 months', () => {
    storeConsent('granted', Date.now() - CONSENT_MAX_AGE_MS - 1);

    const service = createService();

    expect(service.choice()).toBeNull();
    expect(service.bannerVisible()).toBe(true);
    expect(gtagScripts()).toHaveLength(0);
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
  });

  it('ignores a malformed stored answer', () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, '{not json');

    expect(createService().choice()).toBeNull();
  });

  it('revokes analytics and deletes the _ga cookies when an acceptance is withdrawn', () => {
    const service = createService();
    service.accept();
    document.cookie = '_ga=GA1.1.123; path=/';
    document.cookie = '_ga_ABC123=GS1.1.456; path=/';
    document.cookie = 'other=keep; path=/';

    service.reopen();
    expect(service.bannerVisible()).toBe(true);
    service.decline();

    expect(service.bannerVisible()).toBe(false);
    expect(gtagCalls().at(-1)).toEqual(['consent', 'update', { analytics_storage: 'denied' }]);
    expect(document.cookie).not.toContain('_ga');
    expect(document.cookie).toContain('other=keep');
  });

  it('records the answer but loads nothing when there is no measurement ID', () => {
    const service = createService('');

    service.accept();

    expect(service.choice()).toBe('granted');
    expect(gtagScripts()).toHaveLength(0);
    expect((window as GtagWindow).gtag).toBeUndefined();
  });
});
