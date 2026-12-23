import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AssociationsTableBlockComponent } from '../../../components/entity/associations-table-block/associations-table-block.component';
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

    it('offers no Evidence when no phenotype carries evidence', () => {
      const { componentInstance } = render();

      expect(componentInstance.phenotypeGroupByOptions.map((o) => o.label)).toEqual(['Body system', 'None']);
      expect(componentInstance.phenotypeGroupByOptions[0].groupField).toBe('category');
    });

    describe('Body system chart and sort', () => {
      // Eye and Growth tie at 2; Eye sorts first.
      const rows = [
        withEvidence('HP:1', [], 'Growth'),
        withEvidence('HP:2', [], 'Eye'),
        withEvidence('HP:3', [], 'Growth'),
        withEvidence('HP:4', [], 'Eye'),
        withEvidence('HP:5', [], 'Ear'),
      ];

      it('summarises phenotype counts, most first then by label', () => {
        const bodySystem = render(rows).componentInstance.phenotypeGroupByOptions[0];

        expect(bodySystem.summary).toEqual([
          { label: 'Eye', count: 2 },
          { label: 'Growth', count: 2 },
          { label: 'Ear', count: 1 },
        ]);
      });

      it('gives every row the unique rank of its body system', () => {
        const bodySystem = render(rows).componentInstance.phenotypeGroupByOptions[0];
        const ranks = (bodySystem.rows as { category: string; countRank: number }[]).map((r) => `${r.category}:${r.countRank}`);

        expect(ranks.sort()).toEqual(['Ear:2', 'Eye:0', 'Eye:0', 'Growth:1', 'Growth:1']);
      });

      it('offers Most and Fewest phenotypes sorts on countRank', () => {
        const { componentInstance } = render(rows);

        expect(componentInstance.phenotypeSortOptions.slice(2)).toEqual([
          { label: 'Most phenotypes', field: 'countRank', order: 1 },
          { label: 'Fewest phenotypes', field: 'countRank', order: -1 },
        ]);
      });

      it.each([
        ['Most phenotypes', ['Eye', 'Growth', 'Ear']],
        ['Fewest phenotypes', ['Ear', 'Growth', 'Eye']],
      ])('lists each body system once when sorted by %s', (label, expected) => {
        const fixture = render(rows);
        const block = fixture.debugElement.query(By.directive(AssociationsTableBlockComponent))
          .componentInstance as AssociationsTableBlockComponent;
        block.selectedSort = block.sortOptions.find((o) => o.label === label);
        block.onSortChange();
        fixture.detectChanges();
        const groups = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('[data-group]')).map((el) =>
          el.getAttribute('data-group')
        );

        expect(groups).toEqual(expected);
      });
    });

    describe('None grouping and frequency order', () => {
      const withFrequency = (id: string, frequencyValue: number | undefined, category: string): DiseasePhenotypeRow => ({
        ...withEvidence(id, [], category),
        frequencyValue,
      });
      // Already in frequency order, as the resolver supplies them.
      const ordered = [
        withFrequency('HP:1', 0.9, 'Growth'),
        withFrequency('HP:2', 0.5, 'Eye'),
        withFrequency('HP:3', 0.2, 'Growth'),
        withFrequency('HP:4', undefined, 'Eye'),
      ];
      const names = (root: HTMLElement) =>
        Array.from(root.querySelectorAll('#phenotype-associations tbody tr:not([data-group])')).map((tr) =>
          tr.textContent?.match(/Phenotype (HP:\d)/)?.[1]
        );

      it('offers Body system, Evidence, then None', () => {
        const { componentInstance } = render([{ ...ordered[0], evidence: ['PCS'] }, ...ordered.slice(1)]);

        expect(componentInstance.phenotypeGroupByOptions.map((o) => o.label)).toEqual(['Body system', 'Evidence', 'None']);
      });

      it('makes None a flat list with no group field or chart', () => {
        const none = render(ordered).componentInstance.phenotypeGroupByOptions[1];

        expect(none.groupField).toBeUndefined();
        expect(none.summary).toBeUndefined();
        expect(none.rows).toEqual(ordered);
      });

      it('keeps frequency order inside each body system', () => {
        const root = render(ordered).nativeElement as HTMLElement;

        expect(names(root)).toEqual(['HP:1', 'HP:3', 'HP:2', 'HP:4']);
      });

      it('shows the None list in frequency order with no subheaders', () => {
        const fixture = render(ordered);
        const block = fixture.debugElement.query(By.directive(AssociationsTableBlockComponent))
          .componentInstance as AssociationsTableBlockComponent;
        block.selectedGroupBy = block.groupByOptions.find((o) => o.label === 'None');
        block.onGroupByChange();
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelectorAll('[data-group]')).toHaveLength(0);
        expect(names(root)).toEqual(['HP:1', 'HP:2', 'HP:3', 'HP:4']);
      });
    });

    it('offers Evidence after Body system and shows Body system by default', () => {
      const fixture = render([withEvidence('HP:1', ['PCS']), withEvidence('HP:2', [], 'Eye')]);
      const root = fixture.nativeElement as HTMLElement;

      expect(fixture.componentInstance.phenotypeGroupByOptions.map((o) => o.label)).toEqual(['Body system', 'Evidence', 'None']);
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
