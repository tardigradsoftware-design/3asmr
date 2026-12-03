import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lambdafs = require('@sparticuz/chromium/build/lambdafs.js').default;
const bin = path.join(path.dirname(require.resolve('@sparticuz/chromium/package.json')), 'bin');
await lambdafs.inflate(path.join(bin, 'al2023.tar.br'));
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib';
process.env.FONTCONFIG_PATH = '/tmp/fonts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml' };
const server = http.createServer((req,res)=>{ let p=decodeURIComponent((req.url||'/').split('?')[0]); if(p==='/')p='/index.html'; const f=path.join(dist,p); if(!fs.existsSync(f)){res.writeHead(404);res.end();return;} res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(res); });
await new Promise(r=>server.listen(4180,'127.0.0.1',r));
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: true, timeout: 60000,
  args:['--no-sandbox','--no-zygote','--single-process','--disable-gpu','--disable-dev-shm-usage','--mute-audio'], defaultViewport:{width:1380,height:900} });
const page = await browser.newPage();
await page.evaluateOnNewDocument(()=>{ localStorage.setItem('3asmr:settings:v1', JSON.stringify({seed:42871,duration:30})); localStorage.setItem('3asmr:welcomed','1'); });
await page.goto('http://127.0.0.1:4180/?debug=1',{waitUntil:'networkidle0'});
await page.waitForSelector('.mode-card');
const names = await page.evaluate(() => [...document.querySelectorAll('.mode-card')].map(e => e.querySelector('.mode-name').textContent));
fs.mkdirSync(path.join(root,'test-artifacts','shots'),{recursive:true});
for (const n of names) {
  await page.evaluate((name)=>{ [...document.querySelectorAll('.mode-card')].find(c=>c.querySelector('.mode-name').textContent===name).click(); }, n);
  const waitMs = ['Çift Pres','Dev Pres','Dört Yön'].includes(n) ? 980 : (['Kanca Çarkı','Öğütücü'].includes(n) ? 2600 : 4200);
  await new Promise(r=>setTimeout(r,waitMs));
  const file = n.replace(/[^a-z0-9]/gi,'_') + '.png';
  await page.screenshot({ path: path.join(root,'test-artifacts','shots',file) });
  console.log('shot', n);
}
await browser.close(); server.close();
