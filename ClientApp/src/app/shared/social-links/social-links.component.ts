import { Component } from '@angular/core';
import { SOCIAL_LINKS } from '../site-info';

@Component({
  selector: 'app-social-links',
  templateUrl: './social-links.component.html',
  styleUrl: './social-links.component.css',
})
export class SocialLinksComponent {
  readonly links = SOCIAL_LINKS;
}
