import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Card } from 'primeng/card';
import { HighlightPipe } from '../../../../shared/pipes/highlight.pipe';
import { EntityIconComponent } from '../../../../shared/entity-icon/entity-icon.component';
import { EntityType } from '../../../models/models';

/** Entity type of each search result category. */
const CATEGORY_TYPE: Record<SearchResultItem['category'], EntityType> = {
  term: EntityType.PHENOTYPE,
  disease: EntityType.DISEASE,
  gene: EntityType.GENE,
};

export interface SearchResultItem {
  category: 'term' | 'disease' | 'gene';
  id: string;
  routerLink: string;
  title: string;
  subtitle: string;
  matchingString: string;
  description: string;
}

@Component({
  selector: 'app-search-result-card',
  standalone: true,
  imports: [RouterLink, Card, HighlightPipe, EntityIconComponent],
  templateUrl: './search-result-card.component.html',
})
export class SearchResultCardComponent {
  @Input({ required: true }) item: SearchResultItem;
  @Input() query = '';

  /** Entity type of {@link item}, which picks its icon. */
  get entityType(): EntityType {
    return CATEGORY_TYPE[this.item.category];
  }
}
