import { HttpErrorResponse } from '@angular/common/http';
import { EntityNotFoundError, isMissingEntityError } from './not-found-state';

describe('isMissingEntityError', () => {
  it.each([400, 404, 410, 422])('treats HTTP %i as a missing entity', (status) => {
    expect(isMissingEntityError(new HttpErrorResponse({ status }))).toBe(true);
  });

  it('treats EntityNotFoundError as a missing entity', () => {
    expect(isMissingEntityError(new EntityNotFoundError('HP:9999999'))).toBe(true);
  });

  it.each([0, 500, 503])('treats HTTP %i as unavailable, not missing', (status) => {
    expect(isMissingEntityError(new HttpErrorResponse({ status }))).toBe(false);
  });

  it('treats a plain Error as unavailable, not missing', () => {
    expect(isMissingEntityError(new Error('boom'))).toBe(false);
  });
});
