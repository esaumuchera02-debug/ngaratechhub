type PdfJsDocument = { numPages: number; destroy?: () => Promise<void> };
type PdfJsModule = { GlobalWorkerOptions: { workerSrc: string }; getDocument: (source: { data: Uint8Array }) => { promise: Promise<PdfJsDocument> } };

/** Read the real page tree from the uploaded PDF; never accept a manually entered page count. */
export async function inspectPdfPages(file: File): Promise<number> {
  if (file.size < 8 || file.size > 50 * 1024 * 1024) throw new Error("PDF must be between 8 bytes and 50MB.");
  const signature = new TextDecoder().decode(await file.slice(0, 5).arrayBuffer());
  if (signature !== "%PDF-") throw new Error("The file is not a valid PDF. Please export or save it again.");
  const moduleUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
  const pdfjs = await import(/* @vite-ignore */ moduleUrl) as unknown as PdfJsModule;
  pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  const pages = pdf.numPages;
  await pdf.destroy?.();
  if (!Number.isSafeInteger(pages) || pages < 1) throw new Error("No readable pages were found in this PDF.");
  return pages;
}
