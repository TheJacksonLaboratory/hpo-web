import { curieFromIri, prefixOf } from '@jax-data-science/api-clients';
import { EntityType } from '../../models/models';

/**
 * Prefix the ontology API accepts for OMIM disease ids. OMIM now brands its ids `MIM`,
 * but the API still only resolves `OMIM:`; both spellings are rewritten to this value.
 */
export const OMIM_PREFIX = 'OMIM';

/** Canonical spelling of each recognized id prefix, keyed by its upper-cased form or alias. */
const CANONICAL_PREFIX: Record<string, string> = {
  HP: 'HP',
  OMIM: OMIM_PREFIX,
  MIM: OMIM_PREFIX,
  ORPHA: 'ORPHA',
  ORPHANET: 'ORPHA',
  MONDO: 'MONDO',
  DECIPHER: 'DECIPHER',
  NCBIGENE: 'NCBIGene',
};

/** Number of digits in the local part of an HPO term id, e.g. `0001250`. */
const HP_DIGITS = 7;

/**
 * Rewrites a hand-typed or copied entity id into the form the ontology API expects.
 *
 * Handles underscore CURIEs (`HP_0001250`), a space instead of a colon, prefix case
 * (`hp:`, `omim:`), the `MIM` and `Orphanet` aliases, and unpadded HPO numbers.
 * A bare number becomes an HPO id on the term route only; on the disease and gene
 * routes it is returned unchanged, because it could belong to more than one source.
 * Ids that are already canonical are returned unchanged.
 *
 * @param entityType The entity page the id was requested on.
 * @param id The id as it appeared in the route.
 * @returns The canonical id, e.g. `HP:0001250`, `OMIM:154700` or `NCBIGene:2200`.
 */
export function normalizeEntityId(entityType: EntityType, id: string): string {
  const cleaned = curieFromIri(id.trim().replace(/^([A-Za-z]+)\s+(\d+)$/, '$1:$2'));
  const prefix = prefixOf(cleaned);

  if (!prefix) {
    return entityType === EntityType.PHENOTYPE && /^\d+$/.test(cleaned) ? `HP:${padHpo(cleaned)}` : cleaned;
  }

  const canonical = CANONICAL_PREFIX[prefix.toUpperCase()] ?? prefix;
  const local = cleaned.slice(prefix.length + 1);
  return `${canonical}:${canonical === 'HP' && /^\d+$/.test(local) ? padHpo(local) : local}`;
}

/**
 * Left-pads an HPO term number with zeros.
 *
 * @param digits The numeric part of an HPO id, e.g. `1250`.
 * @returns The number padded to seven digits, e.g. `0001250`.
 */
function padHpo(digits: string): string {
  return digits.padStart(HP_DIGITS, '0');
}
