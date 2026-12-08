import { Component, OnDestroy, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { NgxExtendedPdfViewerModule, pdfDefaultOptions } from 'ngx-extended-pdf-viewer';

export interface PdfPreviewDialogData {
  /** URL objet (blob:) du PDF à afficher ; libérée à la fermeture. */
  pdfSrc: string;
  /** Nom proposé au téléchargement. */
  fileName: string;
}

/** Modale d'aperçu d'un document PDF (devis envoyé, facture…). */
@Component({
  selector: 'app-pdf-preview-dialog',
  imports: [MatDialogModule, NgxExtendedPdfViewerModule],
  templateUrl: './pdf-preview-dialog.component.html',
  styleUrl: './pdf-preview-dialog.component.css',
})
export class PdfPreviewDialogComponent implements OnDestroy {
  readonly data = inject<PdfPreviewDialogData>(MAT_DIALOG_DATA);

  constructor() {
    pdfDefaultOptions.assetsFolder = 'assets/ngx-extended-pdf-viewer';
  }

  ngOnDestroy(): void {
    URL.revokeObjectURL(this.data.pdfSrc);
  }
}
