import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, Signal, computed, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

/** The visitor's answer to the analytics cookie banner. */
export type AnalyticsConsent = 'granted' | 'denied';

/** Google Analytics 4 measurement ID; empty when the build loads no analytics. */
export const GA_MEASUREMENT_ID = new InjectionToken<string>('GA_MEASUREMENT_ID', {
  providedIn: 'root',
  factory: () => environment.HPO_GA_MEASUREMENT_ID,
});

/** localStorage key holding the visitor's answer and when it was given. */
export const CONSENT_STORAGE_KEY = 'hpo.analyticsConsent';

/** How long an answer is kept before the banner asks again: 12 months. */
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

/** The stored form of an answer. */
interface StoredConsent {
  choice: AnalyticsConsent;
  /** Epoch milliseconds when the answer was given. */
  at: number;
}

/** The `gtag` globals Google Analytics reads from `window`. */
type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

/**
 * Holds the visitor's analytics cookie consent and loads Google Analytics only
 * after they accept.
 *
 * The answer is kept in localStorage for {@link CONSENT_MAX_AGE_MS}. Accepting
 * loads `gtag.js` with Consent Mode defaults of "denied" and then grants
 * `analytics_storage`; advertising signals stay denied. Declining after
 * accepting revokes `analytics_storage` and deletes the `_ga` cookies. With no
 * {@link GA_MEASUREMENT_ID}, answers are still recorded but nothing is loaded.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly document = inject(DOCUMENT);
  private readonly measurementId = inject(GA_MEASUREMENT_ID);

  private readonly state = signal<AnalyticsConsent | null>(this.load());
  private readonly reopened = signal(false);
  private analyticsLoaded = false;

  /** The visitor's current answer, or `null` if they have not answered. */
  readonly choice: Signal<AnalyticsConsent | null> = this.state.asReadonly();

  /** True while the banner should be on screen: no answer yet, or reopened by {@link reopen}. */
  readonly bannerVisible: Signal<boolean> = computed(
    () => this.state() === null || this.reopened()
  );

  constructor() {
    if (this.state() === 'granted') {
      this.loadAnalytics();
    }
  }

  /** Records consent, hides the banner and loads Google Analytics. */
  accept(): void {
    this.save('granted');
    this.loadAnalytics();
  }

  /** Records a refusal, hides the banner, and turns off analytics already running on the page. */
  decline(): void {
    const wasGranted = this.state() === 'granted';
    this.save('denied');
    if (wasGranted) {
      this.window()?.gtag?.('consent', 'update', { analytics_storage: 'denied' });
      this.deleteAnalyticsCookies();
    }
  }

  /** Shows the banner again so the visitor can change their answer. */
  reopen(): void {
    this.reopened.set(true);
  }

  private save(choice: AnalyticsConsent): void {
    this.state.set(choice);
    this.reopened.set(false);
    const stored: StoredConsent = { choice, at: Date.now() };
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Storage unavailable: the answer holds for this page only.
    }
  }

  private load(): AnalyticsConsent | null {
    try {
      const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const stored = JSON.parse(raw) as Partial<StoredConsent>;
      const valid =
        (stored.choice === 'granted' || stored.choice === 'denied') &&
        typeof stored.at === 'number' &&
        Date.now() - stored.at < CONSENT_MAX_AGE_MS;
      if (!valid) {
        localStorage.removeItem(CONSENT_STORAGE_KEY);
        return null;
      }
      return stored.choice as AnalyticsConsent;
    } catch {
      return null;
    }
  }

  private loadAnalytics(): void {
    const win = this.window();
    if (!this.measurementId || this.analyticsLoaded || !win) {
      return;
    }
    this.analyticsLoaded = true;

    win.dataLayer = win.dataLayer ?? [];
    win.gtag = function gtag() {
      // gtag.js reads the `arguments` object itself, not an array copy.
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer!.push(arguments);
    };
    win.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    win.gtag('consent', 'update', { analytics_storage: 'granted' });
    win.gtag('js', new Date());
    win.gtag('config', this.measurementId, { cookie_domain: win.location.hostname });

    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.measurementId)}`;
    this.document.head.appendChild(script);
  }

  /** Expires every `_ga` / `_ga_<id>` cookie set for this host. */
  private deleteAnalyticsCookies(): void {
    const host = this.window()?.location.hostname ?? '';
    const names = this.document.cookie
      .split(';')
      .map((pair) => pair.split('=')[0].trim())
      .filter((name) => name === '_ga' || name.startsWith('_ga_'));
    for (const name of names) {
      for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) {
        this.document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      }
    }
  }

  private window(): GtagWindow | null {
    return this.document.defaultView as GtagWindow | null;
  }
}
