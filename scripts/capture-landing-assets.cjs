// Captures the landing page screenshots from the real bill desk with a fully filled sample bill.
// Usage: build the client, start `npx vite preview --port 4173` in client/, then run
//   node scripts/capture-landing-assets.cjs
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const OUT_DIR = path.resolve(__dirname, '../client/public/images/landing');
const RAW_DIR = '/tmp/gstbillo-landing-raw';
const CWEBP = fs.existsSync('/opt/homebrew/bin/cwebp') ? '/opt/homebrew/bin/cwebp' : 'cwebp';

fs.rmSync(RAW_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

const SHOP = {
  businessName: 'Shree Ganesh Kirana Store',
  tradeName: 'Shree Ganesh Kirana Store',
  phone: '9823456780',
  gstin: '27ABCDE1234F1Z5',
  addressLine1: 'Shop 4, Main Bazar',
  city: 'Pune',
  stateCode: '27',
  stateName: 'Maharashtra',
  upiId: 'shreeganesh@upi'
};

const ITEMS = [
  { name: 'Aashirvaad Atta 10kg', hsn: '1101', qty: '2', rate: '420', gst: '5' },
  { name: 'Surf Excel Matic 2kg', hsn: '3402', qty: '1', rate: '499', gst: '18' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function typeInto(handle, text) {
  await handle.click({ clickCount: 3 });
  await handle.press('Backspace');
  await handle.type(text, { delay: 2 });
}

async function sectionCard(page, headingText) {
  const handle = await page.evaluateHandle((text) => {
    const h = [...document.querySelectorAll('h2')].find((el) => el.innerText.includes(text));
    return h ? h.closest('.rounded-2xl') : null;
  }, headingText);
  return handle.asElement();
}

async function fillBill(page) {
  await page.evaluate(() => {
    document.querySelector('header')?.style.setProperty('display', 'none');
    document.querySelectorAll('a[href*="wa.me"], a[aria-label*="WhatsApp" i]').forEach((a) => {
      if (getComputedStyle(a).position === 'fixed') a.style.display = 'none';
    });
  });

  await typeInto(await page.$('input[placeholder^="e.g. Ramesh"]'), 'Ramesh Sharma');

  const itemsCard = await sectionCard(page, 'Items / Products');
  for (let i = 0; i < ITEMS.length; i++) {
    if (i > 0) {
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Add Another Item')?.click());
      await sleep(200);
    }
    const item = ITEMS[i];
    const names = await itemsCard.$$('input[placeholder^="Item name"]');
    await typeInto(names[i], item.name);
    await page.keyboard.press('Escape');
    const hsns = await itemsCard.$$('input[placeholder^="HSN"]');
    await typeInto(hsns[i], item.hsn);
    await page.keyboard.press('Escape');
    const rates = await itemsCard.$$('input[type=number][placeholder="0"]');
    await typeInto(rates[i], item.rate);
    const qtyHandle = await page.evaluateHandle((rate) => {
      const row = [...rate.closest('.rounded-2xl').querySelectorAll('input[type=number]')];
      const idx = row.indexOf(rate);
      return row[idx - 1];
    }, rates[i]);
    await typeInto(qtyHandle.asElement(), item.qty);
    const selects = await itemsCard.$$('select');
    for (const s of selects) {
      const isGst = await s.evaluate((el) => [...el.options].some((o) => o.value === '18') && [...el.options].some((o) => o.value === '5'));
      if (!isGst) continue;
      const rowOk = await s.evaluate((el, r) => el.closest('[class*="rounded-xl"]')?.contains(r), rates[i]);
      if (rowOk) { await s.select(item.gst); break; }
    }
  }
  await page.mouse.click(5, 5);
  await sleep(800);
}

async function newBillPage(browser, viewport) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'deny' });
  await page.goto(`${BASE}/invoices/new`, { waitUntil: 'networkidle0' });
  await page.evaluate((shop) => localStorage.setItem('gstbillo_guest_profile', JSON.stringify(shop)), SHOP);
  await page.reload({ waitUntil: 'networkidle0' });
  await fillBill(page);
  return page;
}

async function shotEl(el, name) {
  if (!el) throw new Error(`element for ${name} not found`);
  await el.screenshot({ path: path.join(RAW_DIR, `${name}.png`) });
  console.log('  captured', name);
}

// Screenshot the live bill preview from its top edge down to the bottom of the element returned by `untilFn(bill)`.
async function shotBillTop(page, name, untilFn) {
  const box = await page.evaluate((fnSrc) => {
    const bill = document.querySelector('.shadow-xl.select-none');
    bill.scrollIntoView({ block: 'start' });
    const end = new Function(`return (${fnSrc})`)()(bill);
    const b = bill.getBoundingClientRect();
    const e = end.getBoundingClientRect();
    return { x: b.left + window.scrollX, y: b.top + window.scrollY, width: b.width, height: e.bottom - b.top + 14 };
  }, untilFn.toString());
  await page.screenshot({ path: path.join(RAW_DIR, `${name}.png`), clip: box, captureBeyondViewport: true });
  console.log('  captured', name);
}

async function openSuccessPopup(page) {
  const errorsBefore = await page.evaluate(() => document.body.innerText.match(/Please (enter|select)[^\n]*/g));
  if (errorsBefore) throw new Error('form has validation errors: ' + errorsBefore.join(' | '));
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /^\s*(Download PDF|PDF)\s*$/.test(x.innerText) && x.offsetParent);
    b.click();
  });
  await page.waitForFunction(() => document.body.innerText.includes('Bill Generated Successfully'), { timeout: 15000 });
  await sleep(500);
  return (await page.evaluateHandle(() => {
    const h = [...document.querySelectorAll('h3')].find((el) => el.innerText.includes('Bill Generated Successfully'));
    return h.closest('.rounded-2xl');
  })).asElement();
}

const whatsappHtml = (shop) => `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
  body { margin:0; font-family: -apple-system, "Segoe UI", Roboto, sans-serif; background:#efeae2; }
  .phone { width: 360px; background:#efeae2; }
  .bar { background:#075e54; color:#fff; padding:12px 14px; display:flex; align-items:center; gap:10px; }
  .avatar { width:34px; height:34px; border-radius:50%; background:#cfd8dc; color:#37474f; display:flex; align-items:center; justify-content:center; font-weight:700; }
  .name { font-weight:600; font-size:15px; } .sub { font-size:11px; opacity:.8; }
  .chat { padding:14px 10px 18px; display:flex; flex-direction:column; gap:6px; }
  .bubble { align-self:flex-end; max-width:82%; background:#d9fdd3; border-radius:8px; padding:6px 8px 4px; font-size:13.5px; color:#111b21; box-shadow:0 1px 0.5px rgba(0,0,0,.13); }
  .doc { display:flex; align-items:center; gap:10px; background:#c9f0c2; border-radius:6px; padding:10px; }
  .pdf { width:30px; height:36px; background:#e53935; color:#fff; font-size:9px; font-weight:700; border-radius:3px; display:flex; align-items:flex-end; justify-content:center; padding-bottom:4px; box-sizing:border-box; }
  .meta { font-size:10.5px; color:#667781; text-align:right; margin-top:2px; }
  .tick { color:#53bdeb; }
</style></head><body><div class="phone">
  <div class="bar"><div class="avatar">RS</div><div><div class="name">Ramesh Sharma</div><div class="sub">online</div></div></div>
  <div class="chat">
    <div class="bubble"><div class="doc"><div class="pdf">PDF</div><div><div style="font-weight:600">TAX_INVOICE_INV-2026-0001.pdf</div><div style="font-size:11px;color:#667781">1 page • PDF</div></div></div>
      <div class="meta">11:42 <span class="tick">✓✓</span></div></div>
    <div class="bubble">Namaste Ramesh Sharma!<br><br>Your invoice #INV-2026-0001 from <b>${shop.businessName}</b> is ready.<br><br><b>Bill Amount:</b> ₹1,471<br><b>Status:</b> Paid in Full<br><b>Date:</b> ${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}<br><br>Thank you for doing business with us!
      <div class="meta">11:42 <span class="tick">✓✓</span></div></div>
  </div>
</div></body></html>`;

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new'
  });

  try {
    console.log('Desktop captures...');
    const desk = await newBillPage(browser, { width: 1280, height: 1000, deviceScaleFactor: 2 });
    await shotBillTop(desk, 'hero-billing-desk', (bill) => bill.querySelector('img[alt="UPI QR Code"]').closest('.p-3'));
    await shotEl(await sectionCard(desk, 'Your Shop / Business Details'), 'step1-shop-details');
    await shotEl(await sectionCard(desk, 'Items / Products'), 'step2-add-items');
    await shotEl((await desk.evaluateHandle(() => document.querySelector('img[alt="UPI QR Code"]').closest('.space-y-3, .space-y-2, .space-y-4') || document.querySelector('img[alt="UPI QR Code"]').closest('.p-3').parentElement)).asElement(), 'feature-upi-qr');
    await desk.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('More Options'))?.click());
    await sleep(400);
    await shotEl((await desk.evaluateHandle(() => {
      const bos = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Bill of Supply'));
      return bos.closest('.grid').parentElement;
    })).asElement(), 'feature-gst-toggle');
    await desk.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('More Options'))?.click());
    await sleep(300);
    await shotEl(await openSuccessPopup(desk), 'step3-share-download');
    await desk.browserContext().close();

    console.log('Mobile captures...');
    const mob = await newBillPage(browser, { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await shotEl(await sectionCard(mob, 'Your Shop / Business Details'), 'step1-shop-details-mobile');
    await shotEl(await sectionCard(mob, 'Items / Products'), 'step2-add-items-mobile');
    await mob.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('More Options'))?.click());
    await sleep(400);
    await shotEl((await mob.evaluateHandle(() => {
      const bos = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Bill of Supply'));
      return bos.closest('.grid').parentElement;
    })).asElement(), 'feature-gst-toggle-mobile');
    await mob.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('More Options'))?.click());
    await shotEl(await openSuccessPopup(mob), 'step3-share-download-mobile');
    await mob.evaluate(() => document.querySelector('button[aria-label="Close"]')?.click());
    await sleep(300);
    await mob.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Live Preview/.test(b.innerText))?.click());
    await sleep(800);
    await shotBillTop(mob, 'hero-billing-desk-mobile', (bill) => {
      const label = [...bill.querySelectorAll('*')].find((el) => el.children.length === 0 && /^GRAND TOTAL$/i.test(el.textContent.trim()));
      return label.closest('.rounded-xl, .rounded-2xl');
    });
    await shotEl((await mob.evaluateHandle(() => document.querySelector('img[alt="UPI QR Code"]').closest('.p-3'))).asElement(), 'feature-upi-qr-mobile');
    await mob.browserContext().close();

    console.log('WhatsApp chat preview...');
    const wa = await browser.newPage();
    await wa.setViewport({ width: 360, height: 640, deviceScaleFactor: 2 });
    await wa.setContent(whatsappHtml(SHOP), { waitUntil: 'load' });
    await shotEl(await wa.$('.phone'), 'feature-whatsapp');
    await wa.close();
  } finally {
    await browser.close();
  }

  console.log('Converting to WebP...');
  for (const f of fs.readdirSync(RAW_DIR).filter((n) => n.endsWith('.png'))) {
    const src = path.join(RAW_DIR, f);
    const dest = path.join(OUT_DIR, f.replace(/\.png$/, '.webp'));
    execSync(`"${CWEBP}" -quiet -q 85 "${src}" -o "${dest}"`);
    if (f === 'hero-billing-desk.png') {
      execSync(`"${CWEBP}" -quiet -q 82 -resize 600 0 "${src}" -o "${path.join(OUT_DIR, 'hero-billing-desk-sm.webp')}"`);
    }
    const dims = execSync(`sips -g pixelWidth -g pixelHeight "${src}"`).toString().match(/\d+/g).slice(-2).join('x');
    console.log(`  ${path.basename(dest)} ${dims}`);
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
