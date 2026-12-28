import { Injectable } from '@angular/core';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { EntityType, EntrezGene, Language, SimpleTerm, Term } from '../../models/models';
import { DiseasePageViewModel, DiseasePhenotypeRow } from './entity-page.types';
import { AnnotationService } from '../../services/annotation/annotation.service';
import { OntologyService } from '../../services/ontology/ontology.service';
import { LanguageService } from '../../services/language/language.service';
import { GeneService } from '../../services/gene/gene.service';
import { EntityNotFoundError, isMissingEntityError } from '../../../error/not-found-state';
import { EntityPageViewModel, GenePageViewModel, PublicationReference, TermPageViewModel } from './entity-page.types';


/** Order the disease page lists body systems in. Labels outside it sort last. */
export const BODY_SYSTEM_ORDER = [
  'Inheritance', 'Growth', 'Head and neck', 'Ear', 'Eye', 'Cardiovascular', 'Respiratory System',
  'Thoracic cavity', 'Breast', 'Digestive System', 'Endocrine', 'Genitourinary system', 'Immunology',
  'Blood and blood-forming tissues', 'Skeletal system', 'Musculature', 'Limbs', 'Connective tissue',
  'Skin, Hair, and Nails', 'Nervous System', 'Voice', 'Prenatal and Birth', 'Constitutional Symptom',
  'Neoplasm', 'Metabolism/Laboratory abnormality', 'Cellular phenotype',
];

/** A phenotype as the disease annotation API returns it, with its optional curation metadata. */
interface DiseasePhenotypeAnnotation extends SimpleTerm {
  metadata?: { onset?: string; frequency?: string; sources?: string[]; evidence?: string[] };
}

/** Shown in place of an onset or frequency the annotation does not carry. */
const NO_VALUE = '-';

/** Midpoint proportion of each HPO frequency label, keyed by its lowercase name. */
const FREQUENCY_LABEL_VALUES: Record<string, number> = {
  obligate: 1,
  'very frequent': 0.895,
  frequent: 0.545,
  occasional: 0.17,
  'very rare': 0.025,
  excluded: 0,
};

/**
 * Converts a phenotype frequency to a proportion.
 *
 * @param text An HPO frequency label such as `Frequent`, a ratio such as `3/4`, or a percentage such as `50%`.
 * @returns A proportion from 0 to 1, or `undefined` for any other text, a ratio with a zero denominator, or the `-` placeholder.
 */
export function frequencyValue(text: string): number | undefined {
  const value = text.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(FREQUENCY_LABEL_VALUES, value)) {
    return FREQUENCY_LABEL_VALUES[value];
  }
  const ratio = /^(\d+)\/(\d+)$/.exec(value);
  if (ratio) {
    return Number(ratio[2]) > 0 ? Number(ratio[1]) / Number(ratio[2]) : undefined;
  }
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(value);
  return percent ? Number(percent[1]) / 100 : undefined;
}

/**
 * Fetches and shapes the data behind each entity page.
 *
 * One fetch function per {@link EntityType}, looked up by
 * {@link EntityDataResolverService.resolve}. This is the seam the gene and
 * disease steps extend: register a resolver, add its view model to the
 * {@link EntityPageViewModel} union, and the shell needs no other change.
 */
@Injectable({ providedIn: 'root' })
export class EntityDataResolverService {
  /**
   * Fetch function per entity type. Partial by design - an unregistered type
   * is a real, reportable state while the migration is in progress, not a
   * gap to paper over.
   */
  private resolvers: Partial<Record<EntityType, (id: string) => Observable<EntityPageViewModel>>> = {
    [EntityType.PHENOTYPE]: (id) => this.fetchTerm(id),
    [EntityType.GENE]: (id) => this.fetchGene(id),
    [EntityType.DISEASE]: (id) => this.fetchDisease(id),
  };

  constructor(
    private ontologyService: OntologyService,
    private annotationService: AnnotationService,
    private languageService: LanguageService,
    private geneService: GeneService,
  ) {}

  /**
   * Builds the view model for one entity page.
   *
   * @param entityType Which entity page is being rendered, from the route's `data.entityType`.
   * @param id The entity id from the route - may be an obsolete term id, which resolves to its replacement.
   * @returns A single-value stream with the view model.
   * @throws Errors on the stream when no resolver is registered for `entityType`,
   * or when the entity does not exist. Both are routed to the error page by the shell.
   */
  resolve(entityType: EntityType, id: string): Observable<EntityPageViewModel> {
    const resolver = this.resolvers[entityType];
    if (!resolver) {
      return throwError(() => new Error(`No entity-page resolver registered for entity type ${entityType}.`));
    }
    return resolver(id);
  }

  /**
   * Resolves the term and its annotations.
   *
   * A failing annotation call is caught and surfaced as `networkError` rather
   * than failing the route, because the term half of the page is still worth
   * showing. A missing term is not recoverable and does error.
   */
  private fetchTerm(id: string): Observable<TermPageViewModel> {
    return this.ontologyService.term(id).pipe(
      switchMap((term) => {
        if (!term) {
          return throwError(() => new EntityNotFoundError(id));
        }

        const normalizedTerm = this.normalizeTerm(term);
        const languages = this.buildLanguages(normalizedTerm);

        return this.annotationService.fromPhenotype(normalizedTerm.id).pipe(
          map((associations) =>
            this.buildTermViewModel(id, normalizedTerm, languages, {
              diseaseAssoc: associations.diseases,
              geneAssoc: associations.genes,
              medicalActions: associations.medicalActions,
              loincAssoc: associations.assays,
              networkError: false,
            }),
          ),
          catchError(() =>
            of(
              this.buildTermViewModel(id, normalizedTerm, languages, {
                diseaseAssoc: [],
                geneAssoc: [],
                medicalActions: [],
                loincAssoc: [],
                networkError: true,
              }),
            ),
          ),
        );
      }),
    );
  }

  /**
   * Resolves the Entrez record and the gene's annotations. Either call may
   * fail on its own, surfacing as `entrezError` or `networkError`, and the
   * page still renders. The exception is the annotation API rejecting the id
   * (any HTTP 4xx): the gene does not exist, so the route errors with
   * {@link EntityNotFoundError} and the shell shows the not-found page.
   */
  private fetchGene(id: string): Observable<GenePageViewModel> {
    // Entrez keys records by bare uid; the route may carry either form.
    const uid = id.includes(':') ? id.split(':')[1] : id;

    return forkJoin({
      entrez: this.geneService.searchGeneInfo(uid).pipe(
        map((response) => response.result[uid] ?? null),
        catchError(() => of(null)),
      ),
      associations: this.annotationService.fromGene(id).pipe(
        catchError((error: unknown) =>
          isMissingEntityError(error) ? throwError(() => new EntityNotFoundError(id)) : of(null),
        ),
      ),
    }).pipe(
      map(({ entrez, associations }) => ({
        kind: EntityType.GENE as const,
        id,
        title: entrez?.name ?? id,
        downloadCounts: {
          diseases: associations?.diseases.length ?? 0,
          terms: associations?.phenotypes.length ?? 0,
        },
        gene: this.normalizeGene(entrez),
        phenotypeAssoc: associations?.phenotypes ?? [],
        diseaseAssoc: associations?.diseases ?? [],
        entrezError: entrez === null,
        networkError: associations === null,
      })),
    );
  }

  /**
   * Resolves the disease and its annotations. A failure errors the route, since
   * the annotation call is the only source for the page.
   */
  private fetchDisease(id: string): Observable<DiseasePageViewModel> {
    return this.annotationService.fromDisease(id).pipe(
      map((associations) => ({
        kind: EntityType.DISEASE as const,
        id: associations.disease?.id ?? id,
        title: associations.disease?.name ?? id,
        downloadCounts: {
          genes: associations.genes.length,
          terms: this.countPhenotypes(associations.categories),
        },
        disease: associations.disease,
        phenotypeAssoc: this.buildPhenotypeRows(associations.categories, id),
        geneAssoc: associations.genes,
        networkError: false,
      })),
      catchError((error: unknown) =>
        throwError(() => (isMissingEntityError(error) ? new EntityNotFoundError(id) : error)),
      ),
    );
  }

  /**
   * Flattens the API's `{ bodySystem: phenotype[] }` map into one list ordered
   * by {@link frequencyValue} descending, rows without one last, and otherwise
   * by {@link BODY_SYSTEM_ORDER} then the API's order.
   *
   * @param categories Phenotypes keyed by body-system label.
   * @param diseaseId Used as the provenance when an annotation carries none.
   */
  private buildPhenotypeRows(categories: object, diseaseId: string): DiseasePhenotypeRow[] {
    const byCategory = (categories ?? {}) as Record<string, DiseasePhenotypeAnnotation[]>;

    const rows = Object.keys(byCategory)
      .filter((category) => byCategory[category]?.length)
      .sort((a, b) => this.bodySystemRank(a) - this.bodySystemRank(b))
      .flatMap((category) =>
        byCategory[category].map((phenotype) => {
          const frequency = phenotype.metadata?.frequency ?? NO_VALUE;
          return {
            id: phenotype.id,
            name: phenotype.name,
            category,
            categoryCount: byCategory[category].length,
            onset: phenotype.metadata?.onset ?? NO_VALUE,
            frequency,
            frequencyValue: frequencyValue(frequency),
            sources: phenotype.metadata?.sources?.length ? phenotype.metadata.sources : [diseaseId],
            evidence: phenotype.metadata?.evidence ?? [],
          };
        }),
      );

    return rows.sort((a, b) => (b.frequencyValue ?? -1) - (a.frequencyValue ?? -1));
  }

  /** Position of a body-system label in {@link BODY_SYSTEM_ORDER}; unknown labels sort last. */
  private bodySystemRank(category: string): number {
    const index = BODY_SYSTEM_ORDER.indexOf(category);
    return index === -1 ? BODY_SYSTEM_ORDER.length : index;
  }

  /** Total phenotypes across every body system, for the export dialog's count. */
  private countPhenotypes(categories: object): number {
    return Object.values((categories ?? {}) as Record<string, DiseasePhenotypeAnnotation[]>).reduce(
      (total, phenotypes) => total + (phenotypes?.length ?? 0),
      0,
    );
  }

  /**
   * Fills in the display defaults the gene template assumes and splits the
   * comma-joined `otheraliases` string into the synonym list.
   */
  private normalizeGene(gene: EntrezGene | null): EntrezGene {
    return {
      uid: gene?.uid,
      name: gene?.name ?? '',
      maplocation: gene?.maplocation ?? '',
      summary: gene?.summary || 'No Entrez definition entry.',
      otheraliases: gene?.otheraliases ?? '',
      aliases: gene?.otheraliases ? gene.otheraliases.split(',').map((alias) => alias.trim()) : [],
    };
  }

  /**
   * Assembles the term view model, deriving the {@link EntityPageViewModelBase}
   * fields the page shell reads. Shared by the success and network-error paths
   * so those two can never disagree about the shell's inputs.
   */
  private buildTermViewModel(
    paramId: string,
    term: Term,
    languages: Language[],
    associations: Pick<
      TermPageViewModel,
      'diseaseAssoc' | 'geneAssoc' | 'medicalActions' | 'loincAssoc' | 'networkError'
    >,
  ): TermPageViewModel {
    return {
      kind: EntityType.PHENOTYPE,
      id: term.id,
      title: term.name,
      downloadCounts: {
        diseases: associations.diseaseAssoc.length,
        genes: associations.geneAssoc.length,
      },
      paramId,
      term,
      languages,
      publications: this.buildPublications(term),
      ...associations,
    };
  }

  /**
   * Lifts the term's bare PMID list into the shape the Publications section
   * renders. Ids only until real citation metadata exists - see
   * {@link PublicationReference}.
   */
  private buildPublications(term: Term): PublicationReference[] {
    return (term.publicationReferences ?? []).map((id) => ({ id }));
  }

  /**
   * Fills in the display defaults the templates assume are always present, so
   * no template has to branch on null. Also derives the OBO PURL, which is not
   * part of the API payload.
   */
  private normalizeTerm(term: Term): Term {
    return {
      ...term,
      comment: term.comment != null ? term.comment : '',
      synonyms: term.synonyms.length !== 0 ? term.synonyms : ['No synonyms found for this term.'],
      definition: term.definition != null ? term.definition : 'Sorry this term has no definition.',
      purl: 'https://purl.obolibrary.org/obo/' + term.id.replace(':', '_'),
      xrefs: term.xrefs != null ? term.xrefs : [],
    };
  }

  /**
   * Collapses the term's translations to one entry per language, led by the
   * default. A term carries a separate translation row per translated field
   * (name, definition, ...), so the raw list repeats languages.
   *
   * @returns An empty array when the term has no translations, which hides the language selector.
   */
  private buildLanguages(term: Term): Language[] {
    if (!term.translations || term.translations.length === 0) {
      return [];
    }
    const unique = [...new Set(term.translations.map((t) => JSON.stringify({ language: t.language, language_long: t.language_long })))]
      .map((entry) => JSON.parse(entry) as Language);
    return [this.languageService.default, ...unique];
  }
}
