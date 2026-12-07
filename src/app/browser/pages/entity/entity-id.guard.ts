import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { EntityType } from '../../models/models';
import { normalizeEntityId } from './entity-id';

/**
 * Redirects an entity route whose `:id` is not in canonical form (e.g. `/term/hp_1250`)
 * to the canonical URL (`/term/HP:0001250`), keeping query params and fragment.
 *
 * Reads the entity type from the route's `data.entityType`; lets the navigation
 * through unchanged when the id is already canonical.
 */
export const entityIdGuard: CanActivateFn = (route) => {
  const id = route.paramMap.get('id') ?? '';
  const canonical = normalizeEntityId(route.data['entityType'] as EntityType, id);
  if (canonical === id) {
    return true;
  }
  const segment = route.routeConfig?.path?.split('/')[0] ?? '';
  return inject(Router).createUrlTree(['/', segment, canonical], {
    queryParams: route.queryParams,
    fragment: route.fragment ?? undefined,
  });
};
