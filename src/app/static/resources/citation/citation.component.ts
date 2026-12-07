import { Component } from '@angular/core';
import { ContentPageComponent } from '../../content-page/content-page.component';

@Component({
    selector: 'app-citation',
    imports: [ContentPageComponent],
    templateUrl: './citation.component.html'
})
export class CitationComponent {
  constructor() {
  }

}
