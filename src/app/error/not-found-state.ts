import { HttpErrorResponse } from '@angular/common/http';
import { EntityType } from '../browser/models/models';

/**
 * Router navigation state an entity page passes to the error page when its entity
 * fails to load.
 */
export interface EntityErrorState {
  /** Which entity page failed. */
  entityType: EntityType;
  /** The id as requested in the URL. */
  id: string;
  /** True when the lookup was rejected with a client error (any HTTP 4xx, e.g. no such id or a malformed one); false for server or network failures. */
  notFound: boolean;
}

/** Raised by an entity resolver when the requested entity does not exist. */
export class EntityNotFoundError extends Error {
  /**
   * @param id The id that was requested.
   */
  constructor(readonly id: string) {
    super(`Could not find requested ${id}.`);
  }
}

/**
 * Tells whether a failed entity lookup means the entity is missing rather than unavailable.
 *
 * @param error The error the lookup failed with.
 * @returns True for {@link EntityNotFoundError} and for any HTTP 4xx (e.g. 400 malformed id, 404 no such id),
 * since retrying a rejected request will not help. False for 5xx, network failures and other errors.
 */
export function isMissingEntityError(error: unknown): boolean {
  return (
    error instanceof EntityNotFoundError ||
    (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500)
  );
}
