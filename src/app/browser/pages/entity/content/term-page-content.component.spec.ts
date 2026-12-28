import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EntityType, OntologyAnnotationDisease } from '../../../models/models';
import { UtilityService } from '../../../../shared/utility/utility.service';
import { TermPageViewModel } from '../entity-page.types';
import { TermPageContentComponent } from './term-page-content.component';

describe('TermPageContentComponent', () => {
  const disease = (id: string, extra: Partial<OntologyAnnotationDisease> = {}): OntologyAnnotationDisease => ({
    id,
    name: `Disease ${id}`,
    mondoId: '',
    description: '',
    ...extra,
  });

  const dominant = { id: 'HP:0000006', name: 'Autosomal dominant inheritance' };
  const recessive = { id: 'HP:0000007', name: 'Autosomal recessive inheritance' };

  function render(diseaseAssoc: OntologyAnnotationDisease[]) {
    const viewModel = {
      kind: EntityType.PHENOTYPE,
      id: 'HP:0000822',
      title: 'Hypertension',
      downloadCounts: { diseases: diseaseAssoc.length, genes: 0 },
      paramId: 'HP:0000822',
      term: { id: 'HP:0000822', name: 'Hypertension', synonyms: [], xrefs: [], definition: '' },
      diseaseAssoc,
      geneAssoc: [],
      medicalActions: [],
      loincAssoc: [],
      publications: [],
      languages: [],
      networkError: false,
    } as unknown as TermPageViewModel;

    TestBed.configureTestingModule({
      imports: [TermPageContentComponent],
      providers: [provideRouter([]), { provide: UtilityService, useValue: {} }],
    });
    const fixture = TestBed.createComponent(TermPageContentComponent);
    fixture.componentInstance.viewModel = viewModel;
    fixture.componentInstance.selectedLanguage = { language: 'en', language_long: 'English' };
    fixture.detectChanges();
    return fixture;
  }

  it('offers only None when no disease carries inheritance or evidence', () => {
    const { componentInstance } = render([disease('OMIM:1'), disease('OMIM:2')]);

    expect(componentInstance.diseaseGroupByOptions.map((o) => o.label)).toEqual(['None']);
    expect(componentInstance.diseaseGroupByOptions[0].groupField).toBeUndefined();
  });

  it('offers Inheritance when some disease carries the field, even empty', () => {
    const { componentInstance } = render([disease('OMIM:1', { inheritance: [] }), disease('OMIM:2')]);

    expect(componentInstance.diseaseGroupByOptions.map((o) => o.label)).toEqual(['None', 'Inheritance']);
  });

  it('offers Evidence when some disease carries the field', () => {
    const { componentInstance } = render([disease('OMIM:1', { evidence: ['PCS'] })]);

    expect(componentInstance.diseaseGroupByOptions.map((o) => o.label)).toEqual(['None', 'Evidence']);
  });

  it('puts diseases without an inheritance mode in Not specified, last', () => {
    const { componentInstance } = render([
      disease('OMIM:1', { inheritance: [] }),
      disease('OMIM:2', { inheritance: [dominant] }),
      disease('OMIM:3', { inheritance: [dominant, recessive] }),
    ]);
    const inheritance = componentInstance.diseaseGroupByOptions[1];

    expect(inheritance.groupField).toBe('group');
    expect(inheritance.summary).toEqual([
      { label: 'Autosomal dominant inheritance', count: 2 },
      { label: 'Autosomal recessive inheritance', count: 1 },
      { label: 'Not specified', count: 1 },
    ]);
    expect(inheritance.groupOrder).toEqual(inheritance.summary.map((s) => s.label));
    expect(inheritance.rows.length).toBe(4);
    expect(inheritance.note).toBe(
      '1 disease has more than one mode of inheritance, so it appears in more than one group.'
    );
  });

  it('labels evidence codes and words the note for evidence', () => {
    const { componentInstance } = render([
      disease('OMIM:1', { evidence: ['PCS', 'TAS'] }),
      disease('OMIM:2', { evidence: ['PCS', 'IEA'] }),
    ]);
    const evidence = componentInstance.diseaseGroupByOptions[1];

    expect(evidence.summary.map((s) => s.label)).toEqual([
      'Published clinical study',
      'Inferred from electronic annotation',
      'Traceable author statement',
    ]);
    expect(evidence.note).toBe('2 diseases have more than one type of evidence, so they appear in more than one group.');
  });

  it('shows the ungrouped table by default, headed by the unique disease count', () => {
    const fixture = render([
      disease('OMIM:1', { inheritance: [dominant, recessive] }),
      disease('OMIM:2', { inheritance: [dominant] }),
    ]);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#disease-associations h2').textContent).toContain('(2)');
    expect(root.querySelectorAll('#disease-associations tbody tr').length).toBe(2);
    expect(root.querySelector('#disease-associations [data-group]')).toBeNull();
  });

  it('maps a medical action to PMID-labelled links and drops non-PMID sources', () => {
    const { componentInstance } = render([]);
    const utility = componentInstance.utilityService as unknown as Record<string, unknown>;
    utility['isTermIdExpected'] = (source: string) => source.startsWith('PMID:');
    utility['getExternalTermIdUrlFromId'] = (id: string) => `https://pubmed.example/${id}`;

    const sources = componentInstance.medicalActionSources({ id: 'MAXO:1', name: 'M', relations: [], sources: ['PMID:1', 'OMIM:2', 'PMID:3'] } as never);

    expect(sources).toEqual([
      { label: 'PMID:1', href: 'https://pubmed.example/PMID:1' },
      { label: 'PMID:3', href: 'https://pubmed.example/PMID:3' },
    ]);
  });
});
