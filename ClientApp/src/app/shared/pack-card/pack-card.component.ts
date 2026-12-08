import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FeaturedPack } from '../../public/features/acceuil/acceuil.data';

@Component({
  selector: 'app-pack-card',
  imports: [RouterLink],
  templateUrl: './pack-card.component.html',
  styleUrl: './pack-card.component.css',
})
export class PackCardComponent {
  readonly pack = input.required<FeaturedPack>();
}
