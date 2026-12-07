import { Component } from '@angular/core';
import { ContentPageComponent } from '../../content-page/content-page.component';

@Component({
    selector: 'app-contact',
    imports: [ContentPageComponent],
    templateUrl: './contact.component.html'
})
export class ContactComponent {
  generalContacts = [
    { name: 'Peter Robinson', affiliation: 'The Jackson Laboratory for Genomic Medicine',
      email: 'peter.robinson@jax.org', src: 'assets/contact-images/peter-robinson.jpg' },
    { name: 'Sebastian Köhler', affiliation: 'Monarch Initiative & Information Architect at Ada Health',
    email: 'dr.sebastian.koehler@gmail.com', src: 'assets/contact-images/sebastian-kohler.jpg' }
  ];

  technicalContacts = [
    { name: 'Michael Gargano', affiliation: 'The Jackson Laboratory for Genomic Medicine',
      email: 'michael.gargano@jax.org', src: 'assets/contact-images/michael-gargano.jpg' }
  ];

  constructor() {}
}
