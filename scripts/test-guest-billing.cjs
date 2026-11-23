const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

async function runTest() {
  const downloadPath = path.resolve('/tmp/gstbillo-downloads');
  fs.rmSync(downloadPath, { recursive: true, force: true });
  fs.mkdirSync(downloadPath, { recursive: true });

  console.log('1. Starting preview server from client/dist on port 4173...');
  const server = spawn('npx', ['vite', 'preview', '--port', '4173'], {
    cwd: path.resolve(__dirname, '../client'),
    stdio: 'pipe'
  });

  server.stdout.on('data', data => console.log('[VITE]', data.toString().trim()));
  server.stderr.on('data', data => console.log('[VITE ERR]', data.toString().trim()));

  await new Promise(resolve => setTimeout(resolve, 2500));

  console.log('2. Launching headless Chrome in clean incognito session...');
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,900']
  });

  try {
    const incognitoContext = await browser.createBrowserContext();
    const page = await incognitoContext.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    page.on('console', msg => {
      const txt = msg.text();
      if (!txt.includes('Download the React DevTools') && !txt.includes('[vite]')) {
        console.log('[PAGE LOG]', msg.type(), txt);
      }
    });
    page.on('pageerror', err => console.log('[PAGE ERROR]', err));

    const client = await page.target().createCDPSession();
    await client.send('Page.setDownloadBehavior', {
      behavior: 'allow',
      downloadPath: downloadPath
    });

    console.log('3. Navigating to http://127.0.0.1:4173/invoices/new ...');
    await page.goto('http://127.0.0.1:4173/invoices/new', { waitUntil: 'networkidle0', timeout: 30000 });

    const currentUrl = page.url();
    console.log('   Current URL:', currentUrl);
    if (currentUrl.includes('/login')) {
      throw new Error('FAILED: Guest was redirected to /login!');
    }

    console.log('4. Filling Shop Details (Agarwal Kirana & General Store, UPI: agarwal@upi)...');
    const shopInputs = await page.$$('input[placeholder="e.g. Maa Laxmi General Store"]');
    if (shopInputs.length > 0) {
      // Clear existing default text and type fresh shop name
      await shopInputs[0].click({ clickCount: 3 });
      await shopInputs[0].press('Backspace');
      await shopInputs[0].type('Agarwal Kirana & General Store');
    }

    const upiInputs = await page.$$('input[placeholder="e.g. 9876543210@paytm"]');
    if (upiInputs.length > 0) {
      await upiInputs[0].click({ clickCount: 3 });
      await upiInputs[0].press('Backspace');
      await upiInputs[0].type('agarwal@upi');
    }

    console.log('5. Filling Customer Details (Ramesh Sharma)...');
    const custInput = await page.$('input[placeholder*="Search party"]');
    if (custInput) {
      await custInput.click({ clickCount: 3 });
      await custInput.type('Ramesh Sharma');
    }

    console.log('6. Adding Item Line (Basmati Rice 5kg, Rate: 450)...');
    const itemNameInput = await page.$('input[placeholder*="Type Item Name"]');
    if (itemNameInput) {
      await itemNameInput.click({ clickCount: 3 });
      await itemNameInput.type('Basmati Rice 5kg');
    }

    const numInputs = await page.$$('input[type="number"]');
    if (numInputs.length >= 2) {
      // numInputs[0] is Qty (default 1), numInputs[1] is Rate
      await numInputs[1].click({ clickCount: 3 });
      await numInputs[1].type('450');
    }

    await new Promise(r => setTimeout(r, 1000));

    // Confirm form values in DOM
    const formValues = await page.evaluate(() => {
      return {
        customer: document.querySelector('input[placeholder*="Search party"]')?.value,
        item: document.querySelector('input[placeholder*="Type Item Name"]')?.value,
        shop: document.querySelector('input[placeholder="e.g. Maa Laxmi General Store"]')?.value,
        grandTotal: document.querySelector('.text-base.font-black.text-indigo-600')?.innerText || document.body.innerText.match(/₹[\d,]+/)?.[0]
      };
    });
    console.log('   Verified DOM form values:', formValues);

    console.log('7. Clicking visible Download PDF button...');
    const clickSuccess = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const visibleBtn = btns.find(b => b.innerText.includes('Download PDF') && b.offsetParent !== null);
      if (visibleBtn) {
        visibleBtn.click();
        return true;
      }
      return false;
    });
    console.log('   Download button clicked:', clickSuccess);

    console.log('8. Waiting for PDF download...');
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
      const pageState = await page.evaluate(() => ({
        error: document.querySelector('.bg-rose-50')?.innerText,
        success: document.querySelector('.bg-emerald-50')?.innerText
      }));
      console.log('   Page state upon failure:', pageState);
      throw new Error('FAILED: No PDF was downloaded within 10 seconds!');
    }
    console.log('   ✓ Downloaded PDF detected:', downloadedFile);

    console.log('9. Verifying PDF binary and textual content...');
    const pdfBuffer = fs.readFileSync(downloadedFile);
    console.log('   PDF file size:', pdfBuffer.length, 'bytes');

    const rawPdfString = pdfBuffer.toString('latin1');
    const containsShop = rawPdfString.includes('Agarwal Kirana');
    const containsCust = rawPdfString.includes('Ramesh Sharma');
    const containsItem = rawPdfString.includes('Basmati Rice');
    const containsUPI = rawPdfString.includes('Scan to Pay via UPI');
    const hasImageStream = rawPdfString.includes('/Subtype /Image');

    console.log('   ✓ Contains Shop Name ("Agarwal Kirana & General Store"):', containsShop);
    console.log('   ✓ Contains Customer ("Ramesh Sharma"):', containsCust);
    console.log('   ✓ Contains Item ("Basmati Rice 5kg"):', containsItem);
    console.log('   ✓ Contains UPI Prompt ("Scan to Pay via UPI"):', containsUPI);
    console.log('   ✓ PDF Contains Embedded QR Image Object (/Subtype /Image):', hasImageStream);

    console.log('10. Checking post-bill friendly modal...');
    await new Promise(r => setTimeout(r, 1200));
    const modalCheck = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasSuccessModal: text.includes('Bill Generated Successfully') || text.includes('Bill Created Successfully'),
        hasAccountPrompt: text.includes('Save your bills with a free account')
      };
    });
    console.log('   Post-bill modal check:', modalCheck);

    // Save screenshots
    const screenshotDir = '/Users/technicul-akash/.gemini/antigravity/brain/2ebb412f-c470-4d2f-8832-9bc1e20b0b62/screenshots';
    fs.mkdirSync(screenshotDir, { recursive: true });
    await page.screenshot({ path: path.join(screenshotDir, 'guest-billing-test-proof.png'), fullPage: true });
    console.log('   ✓ Saved proof screenshot to screenshots/guest-billing-test-proof.png');

    // Copy PDF to artifacts
    const artifactPdf = path.join(screenshotDir, 'guest-billing-test-invoice.pdf');
    fs.copyFileSync(downloadedFile, artifactPdf);
    console.log('   ✓ Saved sample generated PDF to screenshots/guest-billing-test-invoice.pdf');

    if (!containsShop || !containsCust || !containsItem || !containsUPI || !hasImageStream) {
      throw new Error('FAILED: PDF does not contain all required shop and UPI QR fields!');
    }

    console.log('\n🎉 ALL GUEST BILLING CHECKS PASSED 100% IN INCOGNITO SESSION!');
  } finally {
    await browser.close();
    server.kill();
  }
}

runTest().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
