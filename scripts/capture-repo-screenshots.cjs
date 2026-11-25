const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const http = require('http');

const distDir = path.resolve(__dirname, '../client/dist');
const repoScreenshotsDir = path.resolve(__dirname, '../docs/screenshots');
fs.mkdirSync(repoScreenshotsDir, { recursive: true });

function startServer(port = 4180) {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  const server = http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    let filePath = path.join(distDir, reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    } else if (!fs.existsSync(filePath)) {
      filePath = path.join(distDir, 'index.html');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`Local test server running at http://127.0.0.1:${port}`);
      resolve(server);
    });
  });
}

async function run() {
  const server = await startServer(4180);

  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();

    // 1. Desktop 1280px Homepage
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });
    await page.goto('http://127.0.0.1:4180/', { waitUntil: 'networkidle0' });
    const deskScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    console.log(`1280px scrollWidth <= innerWidth: ${deskScroll}`);
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'homepage-1280px.png'), fullPage: false });
    console.log('Saved docs/screenshots/homepage-1280px.png');

    // Desktop Footer
    const footerDesk = await page.$('footer');
    if (footerDesk) {
      await footerDesk.screenshot({ path: path.join(repoScreenshotsDir, 'footer-1280px.png') });
      console.log('Saved docs/screenshots/footer-1280px.png');
    }

    // 2. Tablet 768px Homepage
    await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2 });
    await page.goto('http://127.0.0.1:4180/', { waitUntil: 'networkidle0' });
    const tabScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    console.log(`768px scrollWidth <= innerWidth: ${tabScroll}`);
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'homepage-768px.png'), fullPage: false });
    console.log('Saved docs/screenshots/homepage-768px.png');

    // 3. Mobile 360px Homepage (English)
    await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2 });
    await page.goto('http://127.0.0.1:4180/', { waitUntil: 'networkidle0' });
    const mobScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    console.log(`360px scrollWidth <= innerWidth: ${mobScroll}`);
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'homepage-360px.png'), fullPage: false });
    console.log('Saved docs/screenshots/homepage-360px.png');

    // Mobile Footer (scroll to bottom)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'footer-360px.png'), fullPage: false });
    console.log('Saved docs/screenshots/footer-360px.png');

    // 4. Mobile 360px Hindi Font Check
    // Switch to Hindi via toggle button
    await page.evaluate(() => {
      const spans = Array.from(document.querySelectorAll('span, button'));
      const hiToggle = spans.find(s => s.innerText && s.innerText.trim() === 'हिंदी');
      if (hiToggle) hiToggle.click();
    });
    await new Promise(r => setTimeout(r, 500));
    const hindiFontInfo = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      const comp = window.getComputedStyle(h1);
      return {
        text: h1 ? h1.innerText : '',
        fontFamily: comp.fontFamily,
        fontSize: comp.fontSize,
        lineHeight: comp.lineHeight
      };
    });
    console.log('Hindi H1 Typography Info:', JSON.stringify(hindiFontInfo, null, 2));
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise(r => setTimeout(r, 300));
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'hindi-mobile-360px.png'), fullPage: false });
    console.log('Saved docs/screenshots/hindi-mobile-360px.png');

    // 5. Guide Page at 360px
    await page.goto('http://127.0.0.1:4180/gst-bill-kaise-banaye', { waitUntil: 'networkidle0' });
    await page.screenshot({ path: path.join(repoScreenshotsDir, 'gst-bill-kaise-banaye-360px.png'), fullPage: false });
    console.log('Saved docs/screenshots/gst-bill-kaise-banaye-360px.png');

    // 6. Rate Dropdowns (/invoices/new)
    await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 2 });
    await page.goto('http://127.0.0.1:4180/invoices/new', { waitUntil: 'networkidle0' });

    // Click rate dropdown today
    const rateBtns = await page.$$('button');
    let rateDropdownBtn = null;
    for (const b of rateBtns) {
      const txt = await page.evaluate(el => el.innerText, b);
      if (txt && (txt.includes('18%') || txt.includes('GST'))) {
        rateDropdownBtn = b;
        break;
      }
    }
    if (rateDropdownBtn) {
      await rateDropdownBtn.click();
      await new Promise(r => setTimeout(r, 400));
      await page.screenshot({ path: path.join(repoScreenshotsDir, 'rate-dropdown-today.png'), fullPage: false });
      console.log('Saved docs/screenshots/rate-dropdown-today.png');
    }

    // Set invoice date to pre-22-Sep-2025
    await page.evaluate(() => {
      const dateInput = document.querySelector('input[type="date"]');
      if (dateInput) {
        dateInput.value = '2025-08-15';
        dateInput.dispatchEvent(new Event('input', { bubbles: true }));
        dateInput.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await new Promise(r => setTimeout(r, 500));
    if (rateDropdownBtn) {
      await rateDropdownBtn.click();
      await new Promise(r => setTimeout(r, 400));
      await page.screenshot({ path: path.join(repoScreenshotsDir, 'rate-dropdown-pre-22-sep-2025.png'), fullPage: false });
      console.log('Saved docs/screenshots/rate-dropdown-pre-22-sep-2025.png');
    }

  } finally {
    await browser.close();
    server.close();
  }
}

run().catch(err => {
  console.error('Error running screenshots script:', err);
  process.exit(1);
});
