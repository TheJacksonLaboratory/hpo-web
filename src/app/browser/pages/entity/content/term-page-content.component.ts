import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from 'primeng/button';
import { PrimeTemplate } from 'primeng/api';
import { Select } from 'primeng/select';
import { Language, MedicalActionSourceExtended } from '../../../models/models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { UtilityService } from '../../../../shared/utility/utility.service';
import { LanguageService } from '../../../services/language/language.service';
import { AssociationsTableBlockComponent, SortOption } from '../../../components/entity/associations-table-block/associations-table-block.component';
import { GroupByOption, labelledGroupByOption } from '../../../components/entity/associations-table-block/group-by-option';
import { IdBadgeComponent } from '../../../components/entity/id-badge/id-badge.component';
import { PhenotypeSource, SourcesCellComponent } from '../../../components/entity/sources-cell/sources-cell.component';
import { evidenceLabel, fileNameSlug } from '../association-grouping';
import { TermPageViewModel } from '../entity-page.types';

/**
 * The phenotype page's content column: the term summary followed by its four
 * association sections.
 *
 * Renders the middle column only. The page grid, the hierarchy rail beside it,
 * and the sticky "On this page" aside belong to {@link EntityPageComponent} and
 * are shared with the gene and disease pages.
 *
 * Columns are declared explicitly here rather than generated from a column
 * config, by design - a developer reading this file sees exactly what the
 * phenotype page renders. See `docs/adr/0001-HPO-68-unified-entity-page.md`.
 */
@Component({
  selector: 'app-term-page-content',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    ButtonDirective,
    PrimeTemplate,
    Select,
    TranslatePipe,
    AssociationsTableBlockComponent,
    IdBadgeComponent,
    SourcesCellComponent,
  ],
  templateUrl: './term-page-content.component.html',
})
export class TermPageContentComponent {
  /** The resolved phenotype page data. */
  @Input({ required: true })
  set viewModel(viewModel: TermPageViewModel) {
    this._viewModel = viewModel;
    this.diseaseGroupByOptions = this.buildDiseaseGroupByOptions(viewModel);
    this.diseaseExportName = `${fileNameSlug(viewModel.term.name)}-diseases`;
  }
  get viewModel(): TermPageViewModel {
    return this._viewModel;
  }
  private _viewModel: TermPageViewModel;

  /**
   * Choices for the disease table's "Group by" dropdown, rebuilt whenever
   * {@link viewModel} is set. Inheritance and Evidence are offered only when
   * some disease carries the field.
   */
  diseaseGroupByOptions: GroupByOption[] = [];

  /** File name stem for the disease chart's downloads. */
  diseaseExportName = '';

  /**
   * Language to render translatable fields in. Owned by
   * {@link EntityPageComponent} so the hierarchy rail and this column always
   * agree; the selector below writes back through {@link LanguageService}.
   */
  @Input({ required: true }) selectedLanguage: Language;

  /**
   * Where each section's "contribute" call to action points when that section
   * is empty. Split per association type because each is curated through its
   * own channel.
   *
   * TODO(HPO-68): placeholders - replace with the real contribution targets
   * for examples, publications, disease, gene, MAxO and LOINC annotations.
   */
  readonly contributeLinks = {
    examples: 'https://www.google.com',
    publications: 'https://www.google.com',
    disease: 'https://www.google.com',
    gene: 'https://www.google.com',
    medicalActions: 'https://www.google.com',
    loinc: 'https://www.google.com',
  };

  /**
   * Explanatory copy shown under a section heading. Lives here so a qualifier
   * like "inferred" can be spelled out in the section without cluttering the
   * label, which also appears in the "On this page" panel.
   *
   * TODO(HPO-68): wording needs a curator's review - it describes how the data
   * is derived, which is a domain claim rather than a UI one.
   */
  readonly sectionDescriptions = {
    disease: 'Diseases curated with this phenotype and this phenotypes children.',
    gene: 'Genes associated with the diseases annotated with this phenotype.',
  };

  /** "Sort by" options offered above the disease associations table. */
  readonly diseaseSortOptions: SortOption[] = [
    { label: 'Disease Name (A-Z)', field: 'name', order: 1 },
    { label: 'Disease Name (Z-A)', field: 'name', order: -1 },
    { label: 'Disease Id (A-Z)', field: 'id', order: 1 },
  ];

  /** "Sort by" options offered above the gene associations table. */
  readonly geneSortOptions: SortOption[] = [
    { label: 'Gene Symbol (A-Z)', field: 'name', order: 1 },
    { label: 'Gene Symbol (Z-A)', field: 'name', order: -1 },
    { label: 'Gene Id (A-Z)', field: 'id', order: 1 },
  ];

  constructor(public utilityService: UtilityService, private languageService: LanguageService) {}

  /**
   * Switches the app-wide display language. The new value arrives back as
   * {@link selectedLanguage} from the parent rather than being set here, so the
   * rail and this column can never disagree.
   *
   * @param language One of the term's available languages.
   */
  changeLanguage(language: Language): void {
    this.languageService.change(language);
  }

  /**
   * Builds the disease table's group-by options.
   *
   * @param viewModel The phenotype page data whose `diseaseAssoc` is grouped.
   * @returns `None`, then `Inheritance` and `Evidence` where the rows carry those fields.
   */
  private buildDiseaseGroupByOptions(viewModel: TermPageViewModel): GroupByOption[] {
    const diseases = viewModel.diseaseAssoc;
    const options: GroupByOption[] = [{ label: 'None', rows: diseases }];
    const noun = { one: 'disease', many: 'diseases' };

    if (diseases.some((disease) => disease.inheritance)) {
      options.push(
        labelledGroupByOption('Inheritance', diseases, (d) => d.inheritance?.map((t) => t.name) ?? [], noun, 'mode of inheritance')
      );
    }
    if (diseases.some((disease) => disease.evidence)) {
      options.push(
        labelledGroupByOption('Evidence', diseases, (d) => (d.evidence ?? []).map(evidenceLabel), noun, 'type of evidence')
      );
    }
    return options;
  }

  /**
   * The PubMed-linkable sources for a medical action. Entries that are not
   * PMIDs have no link target and are omitted.
   *
   * @param action The medical action whose `sources` to render.
   * @returns One entry per PMID, labelled with the PMID and linked to its PubMed page.
   */
  medicalActionSources(action: MedicalActionSourceExtended): PhenotypeSource[] {
    return action.sources
      .filter((source) => this.utilityService.isTermIdExpected(source, 'PMID'))
      .map((source) => ({ label: source, href: this.utilityService.getExternalTermIdUrlFromId(source) }));
  }
}
