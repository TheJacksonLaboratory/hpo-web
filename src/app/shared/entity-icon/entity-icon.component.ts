import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faBullseye, faDna, faStethoscope } from '@fortawesome/free-solid-svg-icons';
import { EntityType } from '../../browser/models/models';

/** Font Awesome icon for each entity type. */
export const ENTITY_ICON: Record<EntityType, IconDefinition> = {
  [EntityType.PHENOTYPE]: faBullseye,
  [EntityType.DISEASE]: faStethoscope,
  [EntityType.GENE]: faDna,
};

/** Font Awesome transform applied to each entity type's icon, if any. */
const ICON_TRANSFORM: Partial<Record<EntityType, string>> = {
  [EntityType.GENE]: 'rotate-45',
};

/** Background color of each entity type's badge. */
const BADGE_COLOR: Record<EntityType, string> = {
  [EntityType.PHENOTYPE]: '#0b4470',
  [EntityType.DISEASE]: '#26706a',
  [EntityType.GENE]: '#2f3ea8',
};

/**
 * The icon of an entity type: a phenotype term, a disease or a gene.
 *
 * Plain, the icon takes the surrounding text color and size. As a badge, it is
 * a white icon centred on a rounded square in the type's color. The icon is
 * decorative and hidden from assistive technology.
 */
@Component({
  selector: 'app-entity-icon',
  standalone: true,
  imports: [FaIconComponent],
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    @if (badge()) {
      <span
        class="inline-flex size-8 items-center justify-center rounded-md text-base text-white"
        [style.background-color]="badgeColor()"
      >
        <fa-icon [icon]="icon()" [transform]="transform()" />
      </span>
    } @else {
      <fa-icon [icon]="icon()" [transform]="transform()" />
    }
  `,
})
export class EntityIconComponent {
  /** The entity type whose icon is shown. */
  readonly type = input.required<EntityType>();

  /** Whether to show the icon on a colored badge. */
  readonly badge = input(false);

  /** Icon definition for {@link type}. */
  readonly icon = computed(() => ENTITY_ICON[this.type()]);

  /** Font Awesome transform for {@link type}, or undefined for none. */
  readonly transform = computed(() => ICON_TRANSFORM[this.type()]);

  /** Badge background color for {@link type}. */
  readonly badgeColor = computed(() => BADGE_COLOR[this.type()]);
}
