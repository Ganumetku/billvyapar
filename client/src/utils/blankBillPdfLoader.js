/**
 * Dynamically imports jsPDF (pdf-vendor chunk) only when a user generates a Custom Bill Book PDF.
 */
export async function generateCustomBlankBillPdf({ variant, shopDetails }) {
  const [{ jsPDF }, { buildBlankGstPdf }] = await Promise.all([
    import('jspdf'),
    import('./blankBillPdf')
  ]);
  return buildBlankGstPdf(jsPDF, { variant, shopDetails });
}
