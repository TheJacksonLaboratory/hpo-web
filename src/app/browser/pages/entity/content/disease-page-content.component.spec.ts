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

  function render() {
    TestBed.configureTestingModule({
      imports: [DiseasePageContentComponent],
      providers: [provideRouter([]), { provide: UtilityService, useValue: {} }],
    });
    const fixture = TestBed.createComponent(DiseasePageContentComponent);
    fixture.componentInstance.viewModel = viewModel;
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  /** Body rows of one section's table, group subheaders excluded. */
  function dataRows(root: HTMLElement, anchorId: string): NodeListOf<Element> {
    return root.querySelectorAll(`#${anchorId} tbody tr:not(.bg-jslate-700)`);
  }

  it('lists every phenotype (HP term) with no paginator (HPO-239)', () => {
    const root = render();

    expect(root.querySelector('#phenotype-associations p-paginator')).toBeNull();
    expect(dataRows(root, 'phenotype-associations').length).toBe(phenotypes.length);
  });

  it('lists every gene with no paginator', () => {
    const root = render();

    expect(root.querySelector('#gene-associations p-paginator')).toBeNull();
    expect(dataRows(root, 'gene-associations').length).toBe(genes.length);
  });
});
