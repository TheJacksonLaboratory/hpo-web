import { Component, DestroyRef, HostListener, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { JdsTermBrowserComponent, JdsTermBrowserFacade, JdsTermSelectEvent } from '@jax-data-science/components';
import { map, switchMap } from 'rxjs/operators';
import { EntityType, Language, PanelMenuItem } from '../../models/models';
import { EntityDataResolverService } from './entity-data.resolvers';
import { EntityPageViewModel } from './entity-page.types';
import { buildSections } from './entity-page.sections';
import { TermPageContentComponent } from './content/term-page-content.component';
import { GenePageContentComponent } from './content/gene-page-content.component';
import { DiseasePageContentComponent } from './content/disease-page-content.component';
import { OnThisPagePanelMenuComponent } from '../../components/entity/on-this-page-panel-menu/on-this-page-panel-menu.component';
import { ExportAssociationsButtonComponent } from '../../components/entity/export-associations-button/export-associations-button.component';
import { ReportEntryIssueButtonComponent } from '../../components/entity/report-entry-issue-button/report-entry-issue-button.component';
import { SessionHistoryComponent } from '../../components/session/session-history.component';
import { LanguageService } from '../../services/language/language.service';
import { SessionHistoryService } from '../../services/session-history/session-history.service';
import { EntityErrorState, isMissingEntityError } from '../../../error/not-found-state';

/**
 * The single routed component behind the phenotype, gene, and disease detail
 * pages. All three routes point here and are told apart by the route's
 * `data.entityType`, so the three pages share one shell instead of being three
 * near-duplicate components - see `docs/adr/0001-HPO-68-unified-entity-page.md`.
 *
 * The shell owns everything that is the same for every entity type: the page
 * grid, and the sticky right rail holding the "On this page" panel menu, the
 * download button and the report-issue button. What differs per type is the
 * content component rendered in the middle column and the optional left rail
 * beside it.
 */
@Component({
  selector: 'app-entity-page',
  standalone: true,
  imports: [
    ButtonDirective,
    TermPageContentComponent,
    GenePageContentComponent,
    DiseasePageContentComponent,
    JdsTermBrowserComponent,
    OnThisPagePanelMenuComponent,
    ExportAssociationsButtonComponent,
    ReportEntryIssueButtonComponent,
    SessionHistoryComponent,
  ],
  templateUrl: './entity-page.component.html',
})
export class EntityPageComponent implements OnInit {
  /** Exposes the enum to the template so it can narrow on `viewModel.kind`. */
  readonly EntityType = EntityType;

  /** Which entity page this is, from the route's `data.entityType`. */
  entityType: EntityType;

  private readonly destroyRef = inject(DestroyRef);

  /** Loads the ancestor tree the phenotype page's term browser renders. */
  readonly termBrowser = inject(JdsTermBrowserFacade);

  /** The resolved page data, or null while loading or after a failure. */
  viewModel: EntityPageViewModel | null = null;

  /** "On this page" items for the current view model, rebuilt on each resolve. */
  sections: PanelMenuItem[] = [];

  /** True while a resolve is in flight, including on in-page navigation to another entity. */
  loading = true;

  /**
   * Language the page renders in. Owned here rather than in the content
   * component because the left rail and the content column both translate
   * against it.
   */
  selectedLanguage: Language = this.languageService.default;

  /** True while the hierarchy drawer is open on viewports narrower than `lg`. */
  treeOpen = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private resolverService: EntityDataResolverService,
    private languageService: LanguageService,
    private sessionHistory: SessionHistoryService,
  ) {
    this.languageService.active$.subscribe((active) => this.onActiveLanguageChange(active));
  }

  /**
   * Resolves the entity on entry and on every subsequent id change, so
   * navigating between two terms re-fetches instead of leaving stale data on
   * screen. Failures render the error page without changing the URL, so the
   * requested id stays in the address bar; there is nothing partial worth rendering.
   *
   * The active language is re-checked after each swap, because the entity just
   * navigated to may not have a translation for the language the previous one
   * was showing.
   */
  ngOnInit(): void {
    this.entityType = this.route.snapshot.data['entityType'];
    let requestedId = '';

    this.route.paramMap
      .pipe(
        switchMap((params) => {
          this.loading = true;
          this.treeOpen = false;
          this.viewModel = null;
          this.sections = [];
          const context = this.sessionHistory.captureContext();
          requestedId = params.get('id') ?? '';
          return this.resolverService
            .resolve(this.entityType, requestedId)
            .pipe(map((viewModel) => ({ viewModel, context })));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ viewModel, context }) => {
          this.viewModel = viewModel;
          this.sections = buildSections(viewModel);
          if (viewModel.kind === EntityType.PHENOTYPE) {
            this.termBrowser.load(viewModel.id);
          }
          this.sessionHistory.record({ entityType: viewModel.kind, id: viewModel.id, label: viewModel.title }, context);
          this.loading = false;
          this.onActiveLanguageChange(this.languageService.languageSubject.value);
        },
        error: (error: unknown) => {
          this.loading = false;
          const state: EntityErrorState = {
            entityType: this.entityType,
            id: requestedId,
            notFound: isMissingEntityError(error),
          };
          this.router.navigate(['/error'], { skipLocationChange: true, state });
        },
      });
  }

  /** Opens the hierarchy drawer. */
  openTree(): void {
    this.treeOpen = true;
  }

  /**
   * Navigates to the term chosen in the term browser.
   *
   * @param event The term browser's selection.
   */
  onTermSelect(event: JdsTermSelectEvent): void {
    this.router.navigate(['/term', event.term.id]);
  }

  /** Closes the hierarchy drawer. Bound to the backdrop click and the Escape key. */
  @HostListener('document:keydown.escape')
  closeTree(): void {
    this.treeOpen = false;
  }

  /**
   * Falls back to the default language when the app-wide active language is one
   * the current entity has no translation for, so navigating from a translated
   * term to an untranslated one does not leave the selector on a dead option.
   */
  private onActiveLanguageChange(active: Language): void {
    const available = this.viewModel && 'languages' in this.viewModel ? this.viewModel.languages : [];
    const exists = available.some((language) => language.language === active.language);
    this.selectedLanguage = exists ? active : this.languageService.default;
  }
}
