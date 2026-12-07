import { CanActivateFn } from '@angular/router';

/**
 * Creates a guard that sends the browser to an external URL in place of the route.
 *
 * Replaces the current history entry, so Back returns to the page before the old link.
 *
 * @param url Absolute URL to send the browser to.
 * @returns A guard that starts the redirect and always blocks the in-app navigation.
 */
export function externalRedirect(url: string): CanActivateFn {
  return () => {
    window.location.replace(url);
    return false;
  };
}
