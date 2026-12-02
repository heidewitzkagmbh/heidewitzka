import fs from 'node:fs';
import path from 'node:path';
const origin='https://www.heidewitzka.io';
const allowed=new Set(['ai','blog','kampagnen','search','shop']);
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const previous=new Set([...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
const urls=new Set();
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]]));}
function walk(dir=''){for(const entry of fs.readdirSync(dir||'.',{withFileTypes:true})){const p=path.posix.join(dir,entry.name);if(entry.isDirectory()){if(dir||allowed.has(entry.name))walk(p);continue;}if(!entry.isFile()||!p.endsWith('.html'))continue;
const route='/'+p.replace(/(?:^|\/)index\.html$/,m=>m.startsWith('/')?'/':'').replace(/\.html$/,'').replace(/\/$/,'');
const url=origin+route;
if(!dir&&!previous.has(url))continue;
const head=fs.readFileSync(p,'utf8').split(/<\/head>/i)[0];
const tags=[...head.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(m=>attrs(m[0]));
if(tags.some(t=>/^(robots|googlebot)$/i.test(t.name||'')&&/\b(noindex|none)\b/i.test(t.content||'')))continue;
if(!tags.some(t=>t.rel==='canonical'&&t.href===url))continue;
if((config.redirects||[]).some(t=>t.source===route))continue;
urls.add(url);
}}
walk();
if(urls.size<50)throw Error('Unexpectedly small sitemap: '+urls.size);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].sort().map(u=>'  <url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Sitemap:',urls.size,'URLs; added:',[...urls].filter(u=>!previous.has(u)),'removed:',[...previous].filter(u=>!urls.has(u)));
