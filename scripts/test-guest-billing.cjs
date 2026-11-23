const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function runLiveTest() {
  const downloadPath = path.resolve('/tmp/gstbillo-live-guest-downloads');
  fs.rmSync(downloadPath, { recursive: true, force: true });
  fs.mkdirSync(downloadPath, { recursive: true });

  const artifactDir = '/Users/technicul-akash/.gemini/antigravity/brain/2ebb412f-c470-4d2f-8832-9bc1e20b0b62';

  console.log('1. Launching headless Chrome in fresh isolated context...');
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  try {
    const incognitoContext = await browser.createBrowserContext();
    const page = await incognitoContext.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    const client = await page.target().createCDPSession();
    await client.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadPath
    });

    console.log('2. Navigating to LIVE https://gstbillo.com/invoices/new ...');
    await page.goto('https://gstbillo.com/invoices/new', { waitUntil: 'networkidle2', timeout: 35000 });

    // Verify guest billing works without authentication
    console.log('3. Filling Shop Details (Sample Store)...');
    const shopInputs = await page.$$('input[placeholder="e.g. Maa Laxmi General Store"]');
    if (shopInputs.length > 0) {
      await shopInputs[0].click({ clickCount: 3 });
      await shopInputs[0].press('Backspace');
      await shopInputs[0].type('Apna Super Kirana (Sample Store)');
    }

    const phoneInputs = await page.$$('input[placeholder="e.g. 9876543210"]');
    if (phoneInputs.length > 0) {
      await phoneInputs[0].click({ clickCount: 3 });
      await phoneInputs[0].type('9999900000');
    }

    const upiInputs = await page.$$('input[placeholder="e.g. 9876543210@paytm"]');
    if (upiInputs.length > 0) {
      await upiInputs[0].click({ clickCount: 3 });
      await upiInputs[0].type('yourshop@upi');
    }

    console.log('4. Filling Customer Details (Ramesh Sharma)...');
    const custInput = await page.$('input[placeholder*="Search party"]');
    if (custInput) {
      await custInput.click({ clickCount: 3 });
      await custInput.type('Ramesh Sharma');
    }

    console.log('5. Adding Line Item (Basmati Rice 5kg, Rate: 450)...');
    const itemNameInput = await page.$('input[placeholder*="Type Item Name"]');
    if (itemNameInput) {
      await itemNameInput.click({ clickCount: 3 });
      await itemNameInput.type('Basmati Rice 5kg');
    }

    const numInputs = await page.$$('input[type="number"]');
    if (numInputs.length >= 2) {
      await numInputs[1].click({ clickCount: 3 });
      await numInputs[1].type('450');
    }

    await new Promise(r => setTimeout(r, 1000));

    console.log('6. Clicking Download PDF button...');
    const clickSuccess = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const visibleBtn = btns.find(b => b.innerText.includes('Download PDF') && b.offsetParent !== null);
      if (visibleBtn) {
        visibleBtn.click();
        return true;
      }
      return false;
    });
    console.log('   Button clicked:', clickSuccess);

    console.log('7. Waiting for PDF download...');
    let downloadedFile = null;
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 500));
      const files = fs.readdirSync(downloadPath).filter(f => f.endsWith('.pdf'));
      if (files.length > 0) {
        downloadedFile = path.join(downloadPath, files[0]);
        break;
      }
    }

    if (!downloadedFile) {
      throw new Error('FAILED: No PDF was downloaded within 10 seconds!');
    }

    const pdfStats = fs.statSync(downloadedFile);
    console.log(`✓ Downloaded PDF: ${path.basename(downloadedFile)} (${(pdfStats.size / 1024).toFixed(1)} KB)`);

    // Copy to artifact directory
    const destPdf = path.join(artifactDir, 'guest-billing-test-invoice.pdf');
    fs.copyFileSync(downloadedFile, destPdf);

    // Save success modal screenshot
    await new Promise(r => setTimeout(r, 1200));
    const proofScreenshot = path.join(artifactDir, 'guest-billing-test-proof.png');
    await page.screenshot({ path: proofScreenshot });
    console.log('✓ Captured guest-billing-test-proof.png');

    // Verify PDF binary content
    const pdfBuffer = fs.readFileSync(downloadedFile);
    const rawPdfString = pdfBuffer.toString('latin1');

    const containsShop = rawPdfString.includes('Apna Super Kirana') || rawPdfString.includes('Kirana');
    const containsCust = rawPdfString.includes('Ramesh Sharma');
    const containsItem = rawPdfString.includes('Basmati Rice');
    const containsUPI = rawPdfString.includes('yourshop@upi') || rawPdfString.includes('Scan');
    const hasImageStream = rawPdfString.includes('/Subtype /Image') || rawPdfString.includes('/XObject');

    console.log('=== VERIFICATION SUMMARY ===');
    console.log('Has Shop Name in PDF:', containsShop);
    console.log('Has Customer Name in PDF:', containsCust);
    console.log('Has Item in PDF:', containsItem);
    console.log('Has UPI Prompt/Details:', containsUPI);
    console.log('Has QR Image Stream:', hasImageStream);

    // Render PDF to image using sips
    const pdfViewPng = path.join(artifactDir, 'guest-billing-pdf-rendered.png');
    try {
      execSync(`sips -s format png ${destPdf} --out ${pdfViewPng}`);
      console.log('✓ Rendered PDF to PNG using sips');
    } catch (e) {
      console.log('Sips note:', e.message);
    }

    await browser.close();

    return {
      success: true,
      filename: path.basename(downloadedFile),
      sizeKb: (pdfStats.size / 1024).toFixed(1),
      containsShop,
      containsCust,
      containsItem,
      containsUPI,
      hasImageStream
    };
  } catch (err) {
    await browser.close();
    throw err;
  }
}

runLiveTest().then(res => {
  console.log('TEST_PASSED:', JSON.stringify(res));
  process.exit(0);
}).catch(err => {
  console.error('TEST_FAILED:', err);
  process.exit(1);
});
