import { Component } from '@angular/core';
import { ButtonDirective } from 'primeng/button';

@Component({
    selector: 'app-disclaimer',
    imports: [ButtonDirective],
    templateUrl: './disclaimer.component.html',
    styleUrls: ['./disclaimer.component.css']
})
export class DisclaimerComponent {

  constructor() {
  }

}
