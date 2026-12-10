import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { jsPDF } from '../node_modules/jspdf/dist/jspdf.es.min.js';
import { BLANK_BILL_VARIANTS, buildBlankGstPdf } from '../src/utils/blankBillPdf.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDir = path.resolve(__dirname, '..');
const downloadsDir = path.join(clientDir, 'public', 'downloads');
const previewsDir = path.join(clientDir, 'public', 'images', 'downloads');
const tmpDir = '/tmp/gstbillo-pdf-previews';

fs.mkdirSync(downloadsDir, { recursive: true });
fs.mkdirSync(previewsDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const configs = [
  {
    variant: BLANK_BILL_VARIANTS.A4_GST,
    pdfName: 'gst-tax-invoice-blank-a4.pdf',
    webpName: 'gst-tax-invoice-blank-a4.webp'
  },
  {
    variant: BLANK_BILL_VARIANTS.A5_BOOK,
    pdfName: 'gst-bill-book-a5-2-per-page.pdf',
    webpName: 'gst-bill-book-a5-2-per-page.webp'
  },
  {
    variant: BLANK_BILL_VARIANTS.A4_NON_GST,
    pdfName: 'non-gst-cash-memo-blank-a4.pdf',
    webpName: 'non-gst-cash-memo-blank-a4.webp'
  },
  {
    variant: BLANK_BILL_VARIANTS.A4_BILL_OF_SUPPLY,
    pdfName: 'bill-of-supply-blank-a4.pdf',
    webpName: 'bill-of-supply-blank-a4.webp'
  }
];

for (const cfg of configs) {
  const doc = buildBlankGstPdf(jsPDF, { variant: cfg.variant });
  const pdfPath = path.join(downloadsDir, cfg.pdfName);
  const arrayBuffer = doc.output('arraybuffer');
  fs.writeFileSync(pdfPath, Buffer.from(arrayBuffer));

  // Render crisp preview PNG from actual generated PDF via macOS QuickLook, then encode WebP
  execFileSync('qlmanage', ['-t', '-s', '1200', '-o', tmpDir, pdfPath], { stdio: 'ignore' });
  const pngPath = path.join(tmpDir, `${cfg.pdfName}.png`);
  const webpPath = path.join(previewsDir, cfg.webpName);
  execFileSync('cwebp', ['-q', '85', pngPath, '-o', webpPath], { stdio: 'ignore' });

  const sipsOut = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', pngPath], { encoding: 'utf-8' });
  const w = sipsOut.match(/pixelWidth:\s*(\d+)/)?.[1];
  const h = sipsOut.match(/pixelHeight:\s*(\d+)/)?.[1];
  const pdfSize = fs.statSync(pdfPath).size;
  const webpSize = fs.statSync(webpPath).size;

  console.log(`${cfg.pdfName}: pdf=${pdfSize}B, webp=${webpSize}B (${w}x${h})`);
}
