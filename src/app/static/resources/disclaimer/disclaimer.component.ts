import { Component, inject } from '@angular/core';
import { ContentPageComponent } from '../../content-page/content-page.component';
import { ButtonDirective } from 'primeng/button';
import { ConsentService } from '../../../shared/consent/consent.service';

@Component({
    selector: 'app-disclaimer',
    imports: [ContentPageComponent, ButtonDirective],
    templateUrl: './disclaimer.component.html'
})
export class DisclaimerComponent {
  protected readonly consent = inject(ConsentService);
}
