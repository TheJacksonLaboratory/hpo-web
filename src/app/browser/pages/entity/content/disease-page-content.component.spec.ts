import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EntityType } from '../../../models/models';
import { UtilityService } from '../../../../shared/utility/utility.service';
import { DiseasePageViewModel, DiseasePhenotypeRow } from '../entity-page.types';
import { DiseasePageContentComponent } from './disease-page-content.component';

describe('DiseasePageContentComponent', () => {
  // More rows than the table block's default page size of 10, in each table.
  const phenotypes: DiseasePhenotypeRow[] = Array.from({ length: 25 }, (_, i) => ({
    id: `HP:${String(i + 1).padStart(7, '0')}`,
    name: `Phenotype ${i}`,
    category: 'Growth',
    categoryCount: 25,
    onset: '-',
    frequency: '-',
    sources: [],
    evidence: [],
  }));
  const genes = Array.from({ length: 15 }, (_, i) => ({ id: `NCBIGene:${i + 1}`, name: `GENE${i}` }));

  const viewModel = {
    kind: EntityType.DISEASE,
    id: 'OMIM:100100',
    title: 'Test disease',
    downloadCounts: { genes: genes.length, terms: phenotypes.length },
    disease: { id: 'OMIM:100100', name: 'Test disease' },
    phenotypeAssoc: phenotypes,
    geneAssoc: genes,
    networkError: false,
  } as DiseasePageViewModel;

  function render(rows: DiseasePhenotypeRow[] = phenotypes) {
    TestBed.configureTestingModule({
      imports: [DiseasePageContentComponent],
      providers: [provideRouter([]), { provide: UtilityService, useValue: {} }],
    });
    const fixture = TestBed.createComponent(DiseasePageContentComponent);
    fixture.componentInstance.viewModel = { ...viewModel, phenotypeAssoc: rows };
    fixture.detectChanges();
    return fixture;
  }

  /** Body rows of one section's table, group subheaders excluded. */
  function dataRows(root: HTMLElement, anchorId: string): NodeListOf<Element> {
    return root.querySelectorAll(`#${anchorId} tbody tr:not([data-group])`);
  }

  it('lists every phenotype (HP term) with no paginator (HPO-239)', () => {
    const root = render().nativeElement as HTMLElement;

    expect(root.querySelector('#phenotype-associations p-paginator')).toBeNull();
    expect(dataRows(root, 'phenotype-associations').length).toBe(phenotypes.length);
  });

  it('lists every gene with no paginator', () => {
    const root = render().nativeElement as HTMLElement;

    expect(root.querySelector('#gene-associations p-paginator')).toBeNull();
    expect(dataRows(root, 'gene-associations').length).toBe(genes.length);
  });

  describe('group-by options', () => {
    const withEvidence = (id: string, evidence: string[], category = 'Growth'): DiseasePhenotypeRow => ({
      ...phenotypes[0],
      id,
      name: `Phenotype ${id}`,
      category,
      evidence,
    });

    it('offers only Body system when no phenotype carries evidence', () => {
      const { componentInstance } = render();

      expect(componentInstance.phenotypeGroupByOptions.map((o) => o.label)).toEqual(['Body system']);
      expect(componentInstance.phenotypeGroupByOptions[0].groupField).toBe('category');
      expect(componentInstance.phenotypeGroupByOptions[0].summary).toBeUndefined();
    });

    it('offers Evidence after Body system and shows Body system by default', () => {
      const fixture = render([withEvidence('HP:1', ['PCS']), withEvidence('HP:2', [], 'Eye')]);
      const root = fixture.nativeElement as HTMLElement;

      expect(fixture.componentInstance.phenotypeGroupByOptions.map((o) => o.label)).toEqual(['Body system', 'Evidence']);
      expect(Array.from(root.querySelectorAll('[data-group]')).map((el) => el.getAttribute('data-group'))).toEqual([
        'Growth',
        'Eye',
      ]);
    });

    it('groups by evidence with Not specified last and a phenotypes note', () => {
      const { componentInstance } = render([
        withEvidence('HP:1', ['PCS', 'TAS']),
        withEvidence('HP:2', []),
        withEvidence('HP:3', ['PCS']),
      ]);
      const evidence = componentInstance.phenotypeGroupByOptions[1];

      expect(evidence.groupField).toBe('group');
      expect(evidence.summary).toEqual([
        { label: 'Published clinical study', count: 2 },
        { label: 'Traceable author statement', count: 1 },
        { label: 'Not specified', count: 1 },
      ]);
      expect(evidence.note).toBe('1 phenotype has more than one type of evidence, so it appears in more than one group.');
    });
  });
});
