import { Component } from '@angular/core';
import { AlbumGalleryComponent } from '../../../../shared/album-gallery/album-gallery.component';
import { SocialLinksComponent } from '../../../../shared/social-links/social-links.component';

@Component({
  selector: 'app-album',
  imports: [AlbumGalleryComponent, SocialLinksComponent],
  templateUrl: './album.component.html',
})
export class AlbumComponent {}
