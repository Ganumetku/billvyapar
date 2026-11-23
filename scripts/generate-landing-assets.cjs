const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');
const QRCode = require(path.resolve(__dirname, '../client/node_modules/qrcode'));

async function generateAssets() {
  const outputDir = path.resolve(__dirname, '../client/public/images/landing');
  fs.mkdirSync(outputDir, { recursive: true });
  const rawDir = path.resolve('/tmp/gstbillo-raw-assets');
  fs.mkdirSync(rawDir, { recursive: true });

  console.log('1. Starting preview server from client/dist on port 4173...');
  const server = spawn('npx', ['vite', 'preview', '--port', '4173'], {
    cwd: path.resolve(__dirname, '../client'),
    stdio: 'pipe'
  });

  server.stdout.on('data', data => console.log('[VITE]', data.toString().trim()));
  await new Promise(r => setTimeout(r, 2500));

  console.log('2. Launching headless Chrome (2x DPI for ultra-crisp screenshots)...');
  const browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 });

    // A. Hero Billing Desk Real Screenshot
    console.log('3. Generating hero-billing-desk screenshot on /invoices/new...');
    await page.goto('http://127.0.0.1:4173/invoices/new', { waitUntil: 'networkidle0' });

    // Fill realistic Kirana store data
    const shopInputs = await page.$$('input[placeholder="e.g. Maa Laxmi General Store"]');
    if (shopInputs.length > 0) {
      await shopInputs[0].click({ clickCount: 3 });
      await shopInputs[0].press('Backspace');
      await shopInputs[0].type('Shree Ganesh Kirana & General Store');
    }
    const upiInputs = await page.$$('input[placeholder="e.g. 9876543210@paytm"]');
    if (upiInputs.length > 0) {
      await upiInputs[0].click({ clickCount: 3 });
      await upiInputs[0].press('Backspace');
      await upiInputs[0].type('shreeganesh@upi');
    }
    const phoneInputs = await page.$$('input[placeholder="e.g. 9876543210"]');
    if (phoneInputs.length > 0) {
      await phoneInputs[0].click({ clickCount: 3 });
      await phoneInputs[0].type('9823456780');
    }
    const gstinInputs = await page.$$('input[placeholder="Leave empty if Non-GST"]');
    if (gstinInputs.length > 0) {
      await gstinInputs[0].click({ clickCount: 3 });
      await gstinInputs[0].type('27ABCDE1234F1Z5');
    }

    const custInput = await page.$('input[placeholder*="Search party"]');
    if (custInput) {
      await custInput.click({ clickCount: 3 });
      await custInput.type('Ramesh Sharma (Shop No. 4)');
    }

    const itemNameInput = await page.$('input[placeholder*="Type Item Name"]');
    if (itemNameInput) {
      await itemNameInput.click({ clickCount: 3 });
      await itemNameInput.type('Aashirvaad Shudh Chakki Atta (10kg)');
    }
    const numInputs = await page.$$('input[type="number"]');
    if (numInputs.length >= 2) {
      await numInputs[0].click({ clickCount: 3 });
      await numInputs[0].type('2');
      await numInputs[1].click({ clickCount: 3 });
      await numInputs[1].type('420');
    }

    await new Promise(r => setTimeout(r, 800));

    // Capture Hero Desk
    const heroRaw = path.join(rawDir, 'hero-billing-desk.png');
    await page.screenshot({ path: heroRaw, clip: { x: 30, y: 80, width: 1220, height: 750 } });
    console.log('   ✓ Captured hero-billing-desk.png');

    // B. Step 1: Shop & GST Details card
    console.log('4. Generating step1-shop-details screenshot...');
    const step1Raw = path.join(rawDir, 'step1-shop-details.png');
    const shopCard = await page.$('.bg-white.rounded-2xl.p-4');
    if (shopCard) {
      await shopCard.screenshot({ path: step1Raw });
      console.log('   ✓ Captured step1-shop-details.png');
    }

    // C. Step 2: Items table with CGST / SGST breakdown
    console.log('5. Generating step2-add-items screenshot...');
    const step2Raw = path.join(rawDir, 'step2-add-items.png');
    // Find Section 2 (Items)
    const itemsSection = await page.evaluateHandle(() => {
      const headings = Array.from(document.querySelectorAll('h2'));
      const itemH2 = headings.find(h => h.innerText.includes('Line Items'));
      return itemH2 ? itemH2.closest('.bg-white.rounded-2xl') : null;
    });
    if (itemsSection && itemsSection.asElement()) {
      await itemsSection.asElement().screenshot({ path: step2Raw });
      console.log('   ✓ Captured step2-add-items.png');
    }

    // D. Step 3: Trigger PDF download to display the post-bill success modal
    console.log('6. Generating step3-share-download screenshot with modal...');
    const step3Raw = path.join(rawDir, 'step3-share-download.png');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const downloadBtn = btns.find(b => b.innerText.includes('Download PDF') && b.offsetParent !== null);
      if (downloadBtn) downloadBtn.click();
    });
    await new Promise(r => setTimeout(r, 1200));
    await page.screenshot({ path: step3Raw, clip: { x: 360, y: 150, width: 560, height: 480 } });
    console.log('   ✓ Captured step3-share-download.png');

    // Close modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('button[aria-label="Close"]');
      if (closeBtn) closeBtn.click();
    });
    await new Promise(r => setTimeout(r, 500));

    // E. Feature 2: UPI QR Close-up on the Live Invoice Preview
    console.log('7. Generating feature-upi-qr screenshot...');
    const upiQrRaw = path.join(rawDir, 'feature-upi-qr.png');
    const qrContainer = await page.evaluateHandle(() => {
      const images = Array.from(document.querySelectorAll('img'));
      const qrImg = images.find(img => img.alt && img.alt.includes('UPI'));
      return qrImg ? qrImg.closest('.border') || qrImg.parentElement : null;
    });
    if (qrContainer && qrContainer.asElement()) {
      await qrContainer.asElement().screenshot({ path: upiQrRaw });
    } else {
      // Fallback: clip preview QR area
      await page.screenshot({ path: upiQrRaw, clip: { x: 740, y: 380, width: 480, height: 350 } });
    }
    console.log('   ✓ Captured feature-upi-qr.png');

    // F. Mobile WhatsApp Share Preview
    console.log('8. Generating feature-whatsapp mobile preview...');
    const waPage = await browser.newPage();
    await waPage.setViewport({ width: 390, height: 750, deviceScaleFactor: 2 });
    await waPage.goto('http://127.0.0.1:4173/invoices/new', { waitUntil: 'networkidle0' });
    
    // Switch to preview tab on mobile
    await waPage.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const prevBtn = btns.find(b => b.innerText.includes('Live Preview'));
      if (prevBtn) prevBtn.click();
    });
    await new Promise(r => setTimeout(r, 600));
    const waRaw = path.join(rawDir, 'feature-whatsapp.png');
    await waPage.screenshot({ path: waRaw, clip: { x: 10, y: 60, width: 370, height: 580 } });
    await waPage.close();
    console.log('   ✓ Captured feature-whatsapp.png');

    // G. Generate Standalone Real Invoice Templates HTML
    console.log('9. Generating 4 Real Invoice Templates (Kirana, Electronics, Garments, Hardware)...');
    
    // Generate QR code data URLs for sample templates
    const kiranaQr = await QRCode.toDataURL('upi://pay?pa=shreeganesh@upi&pn=Shree+Ganesh+Kirana&am=987.00&cu=INR', { margin: 1, width: 140 });
    const electQr = await QRCode.toDataURL('upi://pay?pa=radhemobiles@upi&pn=Radhe+Mobiles&am=3499.00&cu=INR', { margin: 1, width: 140 });
    const clothQr = await QRCode.toDataURL('upi://pay?pa=voguefashion@upi&pn=Vogue+Garments&am=2150.00&cu=INR', { margin: 1, width: 140 });
    const hardQr = await QRCode.toDataURL('upi://pay?pa=kalyanhw@upi&pn=Kalyan+Hardware&am=1640.00&cu=INR', { margin: 1, width: 140 });

    const templatesHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background: #f1f5f9; padding: 20px; }
    .mono { font-family: 'JetBrains Mono', monospace; }
  </style>
</head>
<body class="space-y-12">

  <!-- 1. Kirana Template -->
  <div id="template-kirana" class="w-[620px] bg-white border border-slate-300 rounded-lg p-6 shadow-sm space-y-4 text-xs text-slate-800">
    <div class="h-1 bg-blue-700 -mx-6 -mt-6 rounded-t-lg mb-4"></div>
    <div class="flex justify-between items-start border-b border-slate-200 pb-3">
      <div>
        <span class="text-[10px] font-bold tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">TAX INVOICE</span>
        <div class="text-base font-extrabold text-slate-900 mt-1">Shree Ganesh Kirana & General Store</div>
        <div class="text-[11px] text-slate-600">GSTIN: 27ABCDE1234F1Z5 • Phone: 9823456780</div>
        <div class="text-[11px] text-slate-600">Shop 4, Main Bazar, Pune, Maharashtra (27)</div>
      </div>
      <div class="text-right">
        <div class="font-mono font-bold text-slate-900 text-sm">#INV-2026-0142</div>
        <div class="text-[11px] text-slate-500">Date: 23 Nov 2026</div>
        <div class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1 inline-block">PAID IN FULL</div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px]">
      <div>
        <span class="text-slate-400 font-bold uppercase text-[9px] block">Billed To (Customer):</span>
        <div class="font-bold text-slate-900">Ramesh Sharma</div>
        <div class="text-slate-600">Phone: 9123456789</div>
      </div>
      <div>
        <span class="text-slate-400 font-bold uppercase text-[9px] block">Place of Supply:</span>
        <div class="font-bold text-slate-900">Maharashtra (27) - Intra-State</div>
        <div class="text-slate-600">Tax Type: CGST (2.5%) + SGST (2.5%)</div>
      </div>
    </div>

    <table class="w-full text-left border-collapse text-[11px]">
      <thead>
        <tr class="border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold bg-slate-50">
          <th class="py-1.5 px-2">#</th>
          <th class="py-1.5 px-2">Item Description</th>
          <th class="py-1.5 px-2 text-center">Qty</th>
          <th class="py-1.5 px-2 text-right">Rate</th>
          <th class="py-1.5 px-2 text-right">GST</th>
          <th class="py-1.5 px-2 text-right">Total</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        <tr>
          <td class="py-1.5 px-2 text-slate-400">1</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">Aashirvaad Shudh Chakki Atta (10kg)<div class="text-[9px] text-slate-500 font-mono">HSN: 1101</div></td>
          <td class="py-1.5 px-2 text-center font-mono">2 Bags</td>
          <td class="py-1.5 px-2 text-right font-mono">₹400.00</td>
          <td class="py-1.5 px-2 text-right font-mono">5%</td>
          <td class="py-1.5 px-2 text-right font-bold text-slate-900 font-mono">₹840.00</td>
        </tr>
        <tr>
          <td class="py-1.5 px-2 text-slate-400">2</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">Tata Salt Iodized (1kg)<div class="text-[9px] text-slate-500 font-mono">HSN: 2501</div></td>
          <td class="py-1.5 px-2 text-center font-mono">5 Pkts</td>
          <td class="py-1.5 px-2 text-right font-mono">₹28.00</td>
          <td class="py-1.5 px-2 text-right font-mono">5%</td>
          <td class="py-1.5 px-2 text-right font-bold text-slate-900 font-mono">₹147.00</td>
        </tr>
      </tbody>
    </table>

    <div class="flex justify-between items-end border-t border-slate-200 pt-3">
      <div class="flex items-center gap-3">
        <img src="${kiranaQr}" class="w-20 h-20 border border-slate-200 rounded p-1 bg-white">
        <div class="text-[10px] space-y-0.5">
          <div class="font-bold text-slate-900">Scan to Pay via UPI</div>
          <div class="text-blue-700 font-mono font-bold">shreeganesh@upi</div>
          <div class="text-slate-500">Instant PhonePe / GPay / Paytm</div>
        </div>
      </div>
      <div class="w-48 space-y-1 text-right text-[11px]">
        <div class="flex justify-between text-slate-600"><span>Taxable Value:</span><span class="font-mono">₹940.00</span></div>
        <div class="flex justify-between text-slate-600"><span>CGST (2.5%):</span><span class="font-mono">₹23.50</span></div>
        <div class="flex justify-between text-slate-600"><span>SGST (2.5%):</span><span class="font-mono">₹23.50</span></div>
        <div class="flex justify-between font-extrabold text-sm text-slate-900 pt-1 border-t border-slate-200">
          <span>Grand Total:</span>
          <span class="text-blue-700 font-mono">₹987.00</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 2. Electronics Template -->
  <div id="template-electronics" class="w-[620px] bg-white border border-slate-300 rounded-lg p-6 shadow-sm space-y-4 text-xs text-slate-800">
    <div class="h-1 bg-blue-700 -mx-6 -mt-6 rounded-t-lg mb-4"></div>
    <div class="flex justify-between items-start border-b border-slate-200 pb-3">
      <div>
        <span class="text-[10px] font-bold tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">GST TAX INVOICE (B2C)</span>
        <div class="text-base font-extrabold text-slate-900 mt-1">Radhe Mobiles & Electronics</div>
        <div class="text-[11px] text-slate-600">GSTIN: 27AABCR9876Q1Z2 • Phone: 9834567891</div>
        <div class="text-[11px] text-slate-600">Station Road, Dadar West, Mumbai (27)</div>
      </div>
      <div class="text-right">
        <div class="font-mono font-bold text-slate-900 text-sm">#INV-2026-0891</div>
        <div class="text-[11px] text-slate-500">Date: 23 Nov 2026</div>
        <div class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1 inline-block">PAID (UPI)</div>
      </div>
    </div>

    <table class="w-full text-left border-collapse text-[11px]">
      <thead>
        <tr class="border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold bg-slate-50">
          <th class="py-1.5 px-2">#</th>
          <th class="py-1.5 px-2">Device / Accessory</th>
          <th class="py-1.5 px-2">HSN</th>
          <th class="py-1.5 px-2 text-center">Qty</th>
          <th class="py-1.5 px-2 text-right">Rate</th>
          <th class="py-1.5 px-2 text-right">GST</th>
          <th class="py-1.5 px-2 text-right">Total</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        <tr>
          <td class="py-1.5 px-2 text-slate-400">1</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">OnePlus Nord Buds 2<div class="text-[9px] text-slate-500">S/N: ONPB2649102 • 1 Yr Brand Warranty</div></td>
          <td class="py-1.5 px-2 font-mono text-[10px]">8518</td>
          <td class="py-1.5 px-2 text-center font-mono">1</td>
          <td class="py-1.5 px-2 text-right font-mono">₹2,499.15</td>
          <td class="py-1.5 px-2 text-right font-mono">18%</td>
          <td class="py-1.5 px-2 text-right font-bold font-mono">₹2,949.00</td>
        </tr>
        <tr>
          <td class="py-1.5 px-2 text-slate-400">2</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">65W SuperVOOC Fast Type-C Charger</td>
          <td class="py-1.5 px-2 font-mono text-[10px]">8504</td>
          <td class="py-1.5 px-2 text-center font-mono">1</td>
          <td class="py-1.5 px-2 text-right font-mono">₹466.10</td>
          <td class="py-1.5 px-2 text-right font-mono">18%</td>
          <td class="py-1.5 px-2 text-right font-bold font-mono">₹550.00</td>
        </tr>
      </tbody>
    </table>

    <div class="flex justify-between items-end border-t border-slate-200 pt-3">
      <div class="flex items-center gap-3">
        <img src="${electQr}" class="w-20 h-20 border border-slate-200 rounded p-1 bg-white">
        <div class="text-[10px] space-y-0.5">
          <div class="font-bold text-slate-900">Scan & Verify UPI Receipt</div>
          <div class="text-blue-700 font-mono font-bold">radhemobiles@upi</div>
          <div class="text-slate-500">Official Merchant Account</div>
        </div>
      </div>
      <div class="w-48 space-y-1 text-right text-[11px]">
        <div class="flex justify-between text-slate-600"><span>Taxable:</span><span class="font-mono">₹2,965.25</span></div>
        <div class="flex justify-between text-slate-600"><span>CGST (9%):</span><span class="font-mono">₹266.88</span></div>
        <div class="flex justify-between text-slate-600"><span>SGST (9%):</span><span class="font-mono">₹266.88</span></div>
        <div class="flex justify-between font-extrabold text-sm text-slate-900 pt-1 border-t border-slate-200">
          <span>Net Amount:</span>
          <span class="text-blue-700 font-mono">₹3,499.00</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 3. Clothing & Fashion Template -->
  <div id="template-clothing" class="w-[620px] bg-white border border-slate-300 rounded-lg p-6 shadow-sm space-y-4 text-xs text-slate-800">
    <div class="h-1 bg-blue-700 -mx-6 -mt-6 rounded-t-lg mb-4"></div>
    <div class="flex justify-between items-start border-b border-slate-200 pb-3">
      <div>
        <span class="text-[10px] font-bold tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">BILL OF SUPPLY / CASH MEMO</span>
        <div class="text-base font-extrabold text-slate-900 mt-1">Vogue Fashion & Garments</div>
        <div class="text-[11px] text-slate-600">Boutique & Readymade Apparels • Phone: 9765432109</div>
        <div class="text-[11px] text-slate-600">Linking Road, Bandra West, Mumbai (27)</div>
      </div>
      <div class="text-right">
        <div class="font-mono font-bold text-slate-900 text-sm">#BILL-2026-302</div>
        <div class="text-[11px] text-slate-500">Date: 23 Nov 2026</div>
        <div class="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 mt-1 inline-block">RETAIL SALE</div>
      </div>
    </div>

    <table class="w-full text-left border-collapse text-[11px]">
      <thead>
        <tr class="border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold bg-slate-50">
          <th class="py-1.5 px-2">#</th>
          <th class="py-1.5 px-2">Apparel & Size</th>
          <th class="py-1.5 px-2 text-center">Qty</th>
          <th class="py-1.5 px-2 text-right">MRP Rate</th>
          <th class="py-1.5 px-2 text-right">Disc.</th>
          <th class="py-1.5 px-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        <tr>
          <td class="py-1.5 px-2 text-slate-400">1</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">Embroidered Anarkali Kurti<div class="text-[9px] text-slate-500">Size: M • Pure Rayon Cotton</div></td>
          <td class="py-1.5 px-2 text-center font-mono">1</td>
          <td class="py-1.5 px-2 text-right font-mono">₹1,199.00</td>
          <td class="py-1.5 px-2 text-right font-mono">₹100</td>
          <td class="py-1.5 px-2 text-right font-bold font-mono">₹1,099.00</td>
        </tr>
        <tr>
          <td class="py-1.5 px-2 text-slate-400">2</td>
          <td class="py-1.5 px-2 font-bold text-slate-900">Men's Comfort Stretch Denim Jeans<div class="text-[9px] text-slate-500">Size: 32 • Dark Blue Wash</div></td>
          <td class="py-1.5 px-2 text-center font-mono">1</td>
          <td class="py-1.5 px-2 text-right font-mono">₹1,150.00</td>
          <td class="py-1.5 px-2 text-right font-mono">₹99</td>
          <td class="py-1.5 px-2 text-right font-bold font-mono">₹1,051.00</td>
        </tr>
      </tbody>
    </table>

    <div class="flex justify-between items-end border-t border-slate-200 pt-3">
      <div class="flex items-center gap-3">
        <img src="${clothQr}" class="w-20 h-20 border border-slate-200 rounded p-1 bg-white">
        <div class="text-[10px] space-y-0.5">
          <div class="font-bold text-slate-900">Scan to Pay via UPI</div>
          <div class="text-blue-700 font-mono font-bold">voguefashion@upi</div>
          <div class="text-slate-500">Exchange within 7 days with bill</div>
        </div>
      </div>
      <div class="w-48 space-y-1 text-right text-[11px]">
        <div class="flex justify-between text-slate-600"><span>Total Items:</span><span class="font-mono">2 Pcs</span></div>
        <div class="flex justify-between text-slate-600"><span>Flat Discount:</span><span class="font-mono">-₹199.00</span></div>
        <div class="flex justify-between font-extrabold text-sm text-slate-900 pt-1 border-t border-slate-200">
          <span>Total Payable:</span>
          <span class="text-blue-700 font-mono">₹2,150.00</span>
        </div>
      </div>
    </div>
  </div>

  <!-- 4. Thermal POS Receipt -->
  <div id="template-thermal" class="w-[320px] bg-white border border-slate-300 rounded-lg p-5 shadow-sm font-mono text-[11px] space-y-3 text-slate-900">
    <div class="text-center space-y-0.5 border-b border-slate-300 pb-2">
      <div class="font-black text-sm">KALYAN HARDWARE STORE</div>
      <div class="text-[10px] text-slate-600">Sector 17, Vashi, Navi Mumbai</div>
      <div class="text-[10px] text-slate-600">GSTIN: 27AABCK5432R1Z8</div>
      <div class="text-[10px] text-slate-600">Ph: 9811223344</div>
    </div>

    <div class="flex justify-between text-[10px] text-slate-600 border-b border-slate-200 pb-1">
      <span>Rcpt #8921</span>
      <span>23/11/26 16:45</span>
    </div>

    <div class="space-y-1 border-b border-slate-200 pb-2">
      <div class="flex justify-between">
        <span class="font-bold">Finolex 1" PVC Pipe (10ft) x 2</span>
        <span>700.00</span>
      </div>
      <div class="flex justify-between">
        <span class="font-bold">Philips 12W LED Bulb x 4</span>
        <span>640.00</span>
      </div>
      <div class="flex justify-between">
        <span class="font-bold">Anchor Roma 6A Switch x 10</span>
        <span>300.00</span>
      </div>
    </div>

    <div class="space-y-0.5 text-right border-b border-slate-200 pb-2">
      <div class="flex justify-between text-slate-600"><span>Subtotal:</span><span>1,389.83</span></div>
      <div class="flex justify-between text-slate-600"><span>CGST 9%:</span><span>125.08</span></div>
      <div class="flex justify-between text-slate-600"><span>SGST 9%:</span><span>125.08</span></div>
      <div class="flex justify-between font-black text-sm text-slate-900 pt-1">
        <span>TOTAL DUE:</span>
        <span>₹1,640.00</span>
      </div>
    </div>

    <div class="text-center pt-1 space-y-1">
      <img src="${hardQr}" class="w-20 h-20 mx-auto border border-slate-200 rounded p-1 bg-white">
      <div class="text-[9px] text-slate-500">Scan UPI QR to Pay</div>
      <div class="text-[9px] text-slate-600">Thank you for visiting!</div>
    </div>
  </div>

</body>
</html>
`;
    const tempHtmlFile = path.resolve('/tmp/gstbillo-templates.html');
    fs.writeFileSync(tempHtmlFile, templatesHtml);

    const tmplPage = await browser.newPage();
    await tmplPage.setViewport({ width: 1000, height: 1600, deviceScaleFactor: 2 });
    await tmplPage.goto(`file://${tempHtmlFile}`, { waitUntil: 'networkidle0' });

    // Screenshot each template
    const kiranaEl = await tmplPage.$('#template-kirana');
    if (kiranaEl) await kiranaEl.screenshot({ path: path.join(rawDir, 'template-kirana.png') });

    const elecEl = await tmplPage.$('#template-electronics');
    if (elecEl) await elecEl.screenshot({ path: path.join(rawDir, 'template-electronics.png') });

    const clothEl = await tmplPage.$('#template-clothing');
    if (clothEl) await clothEl.screenshot({ path: path.join(rawDir, 'template-clothing.png') });

    const thermEl = await tmplPage.$('#template-thermal');
    if (thermEl) {
      await thermEl.screenshot({ path: path.join(rawDir, 'feature-thermal-print.png') });
      await thermEl.screenshot({ path: path.join(rawDir, 'template-hardware.png') });
    }

    await tmplPage.close();
    console.log('   ✓ Captured 4 sample invoice templates.');

    console.log('10. Converting all PNG screenshots to optimized WebP...');
    const rawFiles = fs.readdirSync(rawDir).filter(f => f.endsWith('.png'));
    for (const f of rawFiles) {
      const src = path.join(rawDir, f);
      const dest = path.join(outputDir, f.replace('.png', '.webp'));
      execSync(`/opt/homebrew/bin/cwebp -q 85 "${src}" -o "${dest}"`, { stdio: 'ignore' });
      console.log(`   ✓ Converted ${f} -> ${path.basename(dest)}`);
    }

    console.log('\n🎉 ALL REAL LANDING PAGE ASSETS GENERATED SUCCESSFULLY!');
  } finally {
    await browser.close();
    server.kill();
  }
}

generateAssets().catch(err => {
  console.error('\n❌ ASSET GENERATION FAILED:', err);
  process.exit(1);
});
