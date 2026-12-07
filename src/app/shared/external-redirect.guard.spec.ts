import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { externalRedirect } from './external-redirect.guard';

describe('externalRedirect', () => {
  const originalLocation = window.location;
  let replace: jest.Mock;

  beforeEach(() => {
    replace = jest.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { ...originalLocation, replace } });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  it('replaces the location with the external URL and blocks the route', () => {
    const guard = externalRedirect('https://example.org/faq');

    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

    expect(replace).toHaveBeenCalledWith('https://example.org/faq');
    expect(result).toBe(false);
  });
});
