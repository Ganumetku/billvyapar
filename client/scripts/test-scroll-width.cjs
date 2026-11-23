const puppeteer = require('puppeteer-core');

const pages = [
  '/',
  '/gst-bill-kaise-banaye',
  '/vyapar-alternative-free',
  '/gst-invoice-format',
  '/free-billing-software-for-shop',
  '/privacy-policy',
  '/terms-of-use',
  '/support'
];

const widths = [320, 360, 390, 412, 768, 1024];

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  console.log('Testing horizontal scroll (document.documentElement.scrollWidth <= window.innerWidth)...');
  let hasFailure = false;

  for (const pagePath of pages) {
    console.log(`\nTesting page: ${pagePath}`);
    const page = await browser.newPage();

    for (const w of widths) {
      await page.setViewport({ width: w, height: 800 });
      await page.goto(`http://127.0.0.1:4173${pagePath}`, { waitUntil: 'networkidle2' });

      const check = await page.evaluate(() => {
        const scrollWidth = document.documentElement.scrollWidth;
        const innerWidth = window.innerWidth;
        const bodyScrollWidth = document.body.scrollWidth;
        
        let offendingElements = [];
        if (scrollWidth > innerWidth || bodyScrollWidth > innerWidth) {
          const allElements = document.querySelectorAll('*');
          for (const el of allElements) {
            const rect = el.getBoundingClientRect();
            if (rect.right > innerWidth + 1) {
              const tag = el.tagName.toLowerCase();
              const cls = (el.className || '').toString().slice(0, 50);
              const id = el.id ? `#${el.id}` : '';
              offendingElements.push({
                element: `${tag}${id}.${cls}`,
                right: Math.round(rect.right),
                width: Math.round(rect.width),
                text: el.innerText ? el.innerText.slice(0, 30).trim() : ''
              });
              if (offendingElements.length >= 5) break;
            }
          }
        }

        return {
          scrollWidth,
          innerWidth,
          bodyScrollWidth,
          overflow: scrollWidth > innerWidth || bodyScrollWidth > innerWidth,
          offendingElements
        };
      });

      const status = check.overflow ? 'FAIL ❌' : 'PASS ✅';
      console.log(`  Width ${w}px: ${status} (scrollWidth: ${check.scrollWidth}, innerWidth: ${check.innerWidth})`);
      if (check.overflow) {
        hasFailure = true;
        console.log('    Offending elements:', JSON.stringify(check.offendingElements, null, 2));
      }
    }

    await page.close();
  }

  await browser.close();
  if (hasFailure) {
    console.log('\n❌ Failures detected in horizontal scroll tests.');
    process.exit(1);
  } else {
    console.log('\n✅ All pages passed horizontal scroll tests across all widths!');
  }
})();
