import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentPageComponent } from '../../content-page/content-page.component';

@Component({
    selector: 'app-license',
    imports: [ContentPageComponent, RouterLink],
    templateUrl: './license.component.html'
})
export class LicenseComponent {
  constructor() {
  }

}
