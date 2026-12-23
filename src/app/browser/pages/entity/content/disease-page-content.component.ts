import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UtilityService } from '../../../../shared/utility/utility.service';
import { AssociationsTableBlockComponent, SortOption } from '../../../components/entity/associations-table-block/associations-table-block.component';
import { GroupByOption, labelledGroupByOption } from '../../../components/entity/associations-table-block/group-by-option';
import { IdBadgeComponent } from '../../../components/entity/id-badge/id-badge.component';
import { PhenotypeSource, SourcesCellComponent } from '../../../components/entity/sources-cell/sources-cell.component';
import { evidenceLabel, fileNameSlug, groupByLabels } from '../association-grouping';
import { BODY_SYSTEM_ORDER } from '../entity-data.resolvers';
import { DiseasePageViewModel, DiseasePhenotypeRow } from '../entity-page.types';

/**
 * The disease page's content column: the disease header followed by its
 * phenotype and gene association sections.
 *
 * Renders the middle column only. The page grid and the sticky "On this page"
 * aside belong to {@link EntityPageComponent}.
 */
@Component({
  selector: 'app-disease-page-content',
  standalone: true,
  imports: [RouterLink, AssociationsTableBlockComponent, IdBadgeComponent, SourcesCellComponent],
  templateUrl: './disease-page-content.component.html',
})
export class DiseasePageContentComponent {
  /** The resolved disease page data. */
  @Input({ required: true })
  set viewModel(viewModel: DiseasePageViewModel) {
    this._viewModel = viewModel;
    this.phenotypeGroupByOptions = this.buildPhenotypeGroupByOptions(viewModel);
    this.phenotypeExportName = `${fileNameSlug(viewModel.disease.id)}-phenotypes`;
  }
  get viewModel(): DiseasePageViewModel {
    return this._viewModel;
  }
  private _viewModel: DiseasePageViewModel;

  /**
   * Choices for the phenotype table's "Group by" dropdown, rebuilt whenever
   * {@link viewModel} is set. Evidence is offered only when some phenotype has
   * an evidence code.
   */
  phenotypeGroupByOptions: GroupByOption[] = [];

  /** File name stem for the phenotype chart's downloads. */
  phenotypeExportName = '';

  /**
   * Where each section's "contribute" call to action points when that section
   * is empty.
   *
   * TODO(HPO-201): replace the placeholders with the real contribution targets.
   */
  readonly contributeLinks = {
    phenotype: 'https://www.google.com',
    gene: 'https://www.google.com',
  };

  /**
   * "Sort by" options offered above the phenotype table while Body system is
   * selected: by body system name, or by how many phenotypes a body system
   * holds through the rows' `countRank`.
   */
  readonly phenotypeSortOptions: SortOption[] = [
    { label: 'Body System (A-Z)', field: 'category', order: 1 },
    { label: 'Body System (Z-A)', field: 'category', order: -1 },
    { label: 'Most phenotypes', field: 'countRank', order: 1 },
    { label: 'Fewest phenotypes', field: 'countRank', order: -1 },
  ];

  constructor(public utilityService: UtilityService) {}

  /**
   * Builds the phenotype table's group-by options.
   *
   * @param viewModel The disease page data whose `phenotypeAssoc` is grouped.
   * @returns `Body system`, charted by phenotype count with each row carrying the `countRank`
   * of its body system; `Evidence` when some phenotype has an evidence code; then `None`, the
   * flat list in the order given.
   */
  private buildPhenotypeGroupByOptions(viewModel: DiseasePageViewModel): GroupByOption[] {
    const phenotypes = viewModel.phenotypeAssoc;
    const { summary } = groupByLabels(phenotypes, (p) => [p.category]);
    const countRank = new Map(summary.map((entry, index) => [entry.label, index]));
    const options: GroupByOption[] = [
      {
        label: 'Body system',
        rows: phenotypes.map((p) => ({ ...p, countRank: countRank.get(p.category) })),
        groupField: 'category',
        groupOrder: BODY_SYSTEM_ORDER,
        summary,
      },
    ];

    if (phenotypes.some((phenotype) => phenotype.evidence.length)) {
      options.push(
        labelledGroupByOption(
          'Evidence',
          phenotypes,
          (p) => p.evidence.map(evidenceLabel),
          { one: 'phenotype', many: 'phenotypes' },
          'type of evidence'
        )
      );
    }
    options.push({ label: 'None', rows: phenotypes });
    return options;
  }

  /**
   * The linkable provenance entries for one phenotype annotation.
   *
   * @param row The phenotype row whose `sources` to render.
   * @returns One entry per source, labelled by which database it came from.
   */
  phenotypeSources(row: DiseasePhenotypeRow): PhenotypeSource[] {
    return row.sources.map((source) => {
      if (this.utilityService.isTermIdExpected(source, 'PMID')) {
        return { label: 'PubMed', href: this.utilityService.getExternalTermIdUrlFromId(source) };
      }
      if (this.utilityService.isTermIdExpected(source, 'BOOKSHELF')) {
        return { label: 'Gene Review', href: source };
      }
      return {
        label: this.utilityService.getDiseaseDatabaseName(source),
        href: this.utilityService.getExternalTermIdUrlFromId(source),
      };
    });
  }
}
