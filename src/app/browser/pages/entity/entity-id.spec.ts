import { EntityType } from '../../models/models';
import { normalizeEntityId, OMIM_PREFIX } from './entity-id';

describe('normalizeEntityId', () => {
  // Ids exactly as the ontology API returns them; the redirect guard relies on these passing through untouched.
  it.each([
    [EntityType.PHENOTYPE, 'HP:0001250'],
    [EntityType.DISEASE, `${OMIM_PREFIX}:154700`],
    [EntityType.DISEASE, 'ORPHA:558'],
    [EntityType.DISEASE, 'MONDO:0007947'],
    [EntityType.DISEASE, 'DECIPHER:1'],
    [EntityType.GENE, 'NCBIGene:2200'],
    [EntityType.GENE, '2200'],
  ])('returns canonical %s id %s unchanged', (type, id) => {
    expect(normalizeEntityId(type, id)).toBe(id);
  });

  it.each([
    [EntityType.PHENOTYPE, 'HP_0001250', 'HP:0001250'],
    [EntityType.PHENOTYPE, 'hp:0001250', 'HP:0001250'],
    [EntityType.PHENOTYPE, 'hp_1250', 'HP:0001250'],
    [EntityType.PHENOTYPE, ' HP:1250 ', 'HP:0001250'],
    [EntityType.PHENOTYPE, 'HP 0001250', 'HP:0001250'],
    [EntityType.PHENOTYPE, '0001250', 'HP:0001250'],
    [EntityType.PHENOTYPE, '1250', 'HP:0001250'],
    [EntityType.DISEASE, 'omim:154700', `${OMIM_PREFIX}:154700`],
    [EntityType.DISEASE, 'MIM:154700', `${OMIM_PREFIX}:154700`],
    [EntityType.DISEASE, 'OMIM_154700', `${OMIM_PREFIX}:154700`],
    [EntityType.DISEASE, 'Orphanet:558', 'ORPHA:558'],
    [EntityType.DISEASE, 'orpha:558', 'ORPHA:558'],
    [EntityType.DISEASE, 'mondo:0007947', 'MONDO:0007947'],
    [EntityType.GENE, 'ncbigene:2200', 'NCBIGene:2200'],
  ])('rewrites %s id %s to %s', (type, id, expected) => {
    expect(normalizeEntityId(type, id)).toBe(expected);
  });

  it.each(['OMIM:154700', 'MIM:154700', 'mim:154700'])('maps OMIM spelling %s to the API prefix', (id) => {
    expect(normalizeEntityId(EntityType.DISEASE, id)).toBe(`${OMIM_PREFIX}:154700`);
  });

  it('leaves a bare disease number alone, since it could be OMIM or ORPHA', () => {
    expect(normalizeEntityId(EntityType.DISEASE, '154700')).toBe('154700');
  });

  it('keeps an unknown prefix as written', () => {
    expect(normalizeEntityId(EntityType.DISEASE, 'Foo:123')).toBe('Foo:123');
  });

  it('does not pad a non-numeric HPO local part', () => {
    expect(normalizeEntityId(EntityType.PHENOTYPE, 'hp:abc')).toBe('HP:abc');
  });
});
