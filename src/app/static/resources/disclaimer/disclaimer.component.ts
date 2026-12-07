import { Component } from '@angular/core';
import { ContentPageComponent } from '../../content-page/content-page.component';
import { ButtonDirective } from 'primeng/button';

@Component({
    selector: 'app-disclaimer',
    imports: [ContentPageComponent, ButtonDirective],
    templateUrl: './disclaimer.component.html'
})
export class DisclaimerComponent {

  constructor() {
  }

}
