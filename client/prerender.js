import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.resolve(__dirname, 'dist');
const templatePath = path.resolve(distDir, 'index.html');
const ssrEntryPath = path.resolve(__dirname, 'dist-ssr', 'entry-server.js');

async function prerender() {
  console.log('🚀 Starting Pre-rendering for GSTBillo public routes...');

  if (!fs.existsSync(templatePath)) {
    throw new Error(`Client build template not found at ${templatePath}. Run vite build first.`);
  }

  if (!fs.existsSync(ssrEntryPath)) {
    throw new Error(`SSR bundle not found at ${ssrEntryPath}. Run vite build --ssr first.`);
  }

  const template = fs.readFileSync(templatePath, 'utf-8');
  const { renderRoute, routesConfig } = await import(ssrEntryPath);

  const routes = Object.keys(routesConfig);

  for (const route of routes) {
    console.log(`  Rendering route: ${route}`);
    const { html, metadata } = renderRoute(route);

    let pageHtml = template;

    // 1. Inject rendered HTML into root
    pageHtml = pageHtml.replace('<div id="root"></div>', `<div id="root">${html}</div>`);

    // 2. Replace Title
    if (metadata.title) {
      pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${metadata.title}</title>`);
      pageHtml = pageHtml.replace(
        /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta property="og:title" content="${metadata.title}" />`
      );
      pageHtml = pageHtml.replace(
        /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta name="twitter:title" content="${metadata.title}" />`
      );
    }

    // 3. Replace Meta Description
    if (metadata.description) {
      pageHtml = pageHtml.replace(
        /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta name="description" content="${metadata.description}" />`
      );
      pageHtml = pageHtml.replace(
        /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta property="og:description" content="${metadata.description}" />`
      );
      pageHtml = pageHtml.replace(
        /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta name="twitter:description" content="${metadata.description}" />`
      );
    }

    // 4. Replace Canonical URL, og:url & twitter:url
    if (metadata.canonical) {
      pageHtml = pageHtml.replace(
        /<link\s+rel="canonical"\s+href="[\s\S]*?"\s*\/?>/i,
        `<link rel="canonical" href="${metadata.canonical}" />`
      );
      pageHtml = pageHtml.replace(
        /<meta\s+property="og:url"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta property="og:url" content="${metadata.canonical}" />`
      );
      pageHtml = pageHtml.replace(
        /<meta\s+name="twitter:url"\s+content="[\s\S]*?"\s*\/?>/i,
        `<meta name="twitter:url" content="${metadata.canonical}" />`
      );
    }

    // 4b. Replace Robots meta tag for noindex routes (Task 1 & 2)
    if (metadata.noindex) {
      pageHtml = pageHtml.replace(
        /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
        '<meta name="robots" content="noindex, follow" />'
      );
    }

    // 5. Inject Structured Schema JSON-LD
    if (metadata.schema) {
      const schemaTag = `<script id="seo-json-ld" type="application/ld+json">${JSON.stringify(metadata.schema)}</script>`;
      if (pageHtml.includes('id="seo-json-ld"')) {
        pageHtml = pageHtml.replace(/<script id="seo-json-ld"[\s\S]*?<\/script>/i, schemaTag);
      } else {
        pageHtml = pageHtml.replace('</head>', `  ${schemaTag}\n</head>`);
      }
    }

    // 6. Write to destination files
    if (route === '/') {
      fs.writeFileSync(templatePath, pageHtml, 'utf-8');
      console.log(`    ✓ Wrote client/dist/index.html (${(pageHtml.length / 1024).toFixed(1)} KB)`);
    } else {
      const cleanSlug = route.replace(/^\//, '');
      const routeDir = path.resolve(distDir, cleanSlug);
      fs.mkdirSync(routeDir, { recursive: true });

      const routeIndexPath = path.resolve(routeDir, 'index.html');
      fs.writeFileSync(routeIndexPath, pageHtml, 'utf-8');

      // Also write clean slug.html for direct asset routing fallback
      const directHtmlPath = path.resolve(distDir, `${cleanSlug}.html`);
      fs.writeFileSync(directHtmlPath, pageHtml, 'utf-8');

      console.log(`    ✓ Wrote client/dist/${cleanSlug}/index.html (${(pageHtml.length / 1024).toFixed(1)} KB)`);
    }
  }

  // Clean up dist-ssr
  const distSsrDir = path.resolve(__dirname, 'dist-ssr');
  if (fs.existsSync(distSsrDir)) {
    fs.rmSync(distSsrDir, { recursive: true, force: true });
    console.log('  Cleaned up temporary SSR build directory.');
  }

  console.log('✅ Pre-rendering completed successfully!');
}

prerender().catch((err) => {
  console.error('❌ Pre-rendering failed:', err);
  process.exit(1);
});
