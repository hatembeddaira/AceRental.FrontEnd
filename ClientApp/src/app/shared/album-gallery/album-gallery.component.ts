import { Component, ElementRef, HostListener, computed, input, signal, viewChild } from '@angular/core';
import { ALBUM_PHOTOS, ALBUM_PLACEHOLDER_COUNT } from '../site-info';

@Component({
  selector: 'app-album-gallery',
  templateUrl: './album-gallery.component.html',
  styleUrl: './album-gallery.component.css',
})
export class AlbumGalleryComponent {
  readonly limit = input<number | undefined>(undefined);

  readonly photos = ALBUM_PHOTOS;
  readonly visiblePhotos = computed(() => {
    const limit = this.limit();
    return limit ? this.photos.slice(0, limit) : this.photos;
  });
  readonly placeholders = computed(() =>
    Array.from({ length: this.limit() ?? ALBUM_PLACEHOLDER_COUNT }),
  );

  readonly selected = signal<number | null>(null);
  readonly currentPhoto = computed(() => {
    const index = this.selected();
    return index === null ? null : this.photos[index];
  });

  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private trigger: HTMLElement | null = null;

  open(index: number, trigger: EventTarget | null): void {
    this.trigger = trigger as HTMLElement | null;
    this.selected.set(index);
    setTimeout(() => this.closeButton()?.nativeElement.focus());
  }

  close(): void {
    this.selected.set(null);
    this.trigger?.focus();
  }

  next(): void {
    this.move(1);
  }

  previous(): void {
    this.move(-1);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.selected() === null) return;
    if (event.key === 'Escape') this.close();
    if (event.key === 'ArrowRight') this.next();
    if (event.key === 'ArrowLeft') this.previous();
  }

  private move(step: number): void {
    const index = this.selected();
    if (index === null || !this.photos.length) return;
    this.selected.set((index + step + this.photos.length) % this.photos.length);
  }
}
