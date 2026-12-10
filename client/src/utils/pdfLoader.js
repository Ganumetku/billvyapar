/**
 * Dynamically imports the PDF generator bundle so jsPDF/html2canvas (pdf-vendor)
 * only downloads when a user actually generates, prints, or shares an invoice PDF.
 */
export async function generateInvoicePDFLazy(invoice) {
  const { generateInvoicePDF } = await import('./pdfGenerator');
  return generateInvoicePDF(invoice);
}
