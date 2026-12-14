import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { ConsentService } from '../../shared/consent/consent.service';

/**
 * Bar fixed to the bottom of the page asking whether Google Analytics cookies
 * may be set, shown while {@link ConsentService.bannerVisible} is true. Accept
 * and Decline carry equal weight.
 */
@Component({
  selector: 'app-cookie-banner',
  imports: [RouterLink, ButtonDirective],
  templateUrl: './cookie-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CookieBannerComponent {
  protected readonly consent = inject(ConsentService);
}
