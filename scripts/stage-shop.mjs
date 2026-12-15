import { copyFileSync, readFileSync, unlinkSync } from 'node:fs';

const products = JSON.parse(readFileSync('api/_shop/catalog.json', 'utf8'));
copyFileSync('sitemap.xml', 'api/_shop/sitemap.xml');

// Vercel serves existing static files ahead of rewrites. The build checkout is disposable,
// and the storefront function already has a copy of the complete catalog and sitemap.
if (process.env.VERCEL === '1') {
  for (const product of products) unlinkSync('shop/' + product.slug + '.html');
  unlinkSync('shop.html');
  unlinkSync('sitemap.xml');
}
