// Publish only the Vite web entry and its assets. Never inline the audio here.
import {readFileSync, writeFileSync, copyFileSync, cpSync, mkdirSync, readdirSync, statSync} from 'node:fs';
import assert from 'node:assert/strict';
const html=readFileSync('dist/index.html','utf8');
const files=readdirSync('dist/assets',{recursive:true}).map(name=>name.replaceAll('\\','/'));
const startup=files.filter(name=>/\.(js|css)$/.test(name) && html.includes('./assets/'+name));
assert(startup.some(name=>name.endsWith('.js')) && startup.some(name=>name.endsWith('.css')), 'Run a web build first');
assert(startup.reduce((size,f)=>size+statSync('dist/assets/'+f).size,Buffer.byteLength(html))<5_000_000,'Startup budget exceeded');
for(const file of startup)assert(!readFileSync('dist/assets/'+file,'utf8').includes('data:audio/'),'Unexpected inline audio');
assert(!files.some(name=>name.endsWith('.wav')), 'Uncompressed audio');
mkdirSync('../assets',{recursive:true});
cpSync('dist/assets','../assets',{recursive:true});
for(const name of ['apple-touch-icon.png','favicon.ico','manifest.webmanifest'])
  copyFileSync('dist/'+name,'../'+name);
assert.equal(readFileSync('dist/favicon.svg','utf8').trim(),decodeURIComponent(html.match(/svg\+xml,([^"]+)/)[1]));
for(const image of html.matchAll(/content="https:[^"]+\/(assets\/screenshots\/[^"]+)"/g))
  assert(statSync('../'+image[1]).size>0, 'Missing social image');
// Keep the standalone build self-contained. Pages also serves fallback icons.
const icon=html.match(/<link rel="icon" href="data:image\/svg\+xml,([^"]+)"\s*\/>/);
assert(icon, 'Expected the embedded game favicon');
for(const name of ['favicon.ico','apple-touch-icon.png'])assert(statSync('../'+name).size>0);
const manifest=JSON.parse(readFileSync('../manifest.webmanifest','utf8'));
assert.equal(manifest.start_url,'./');
for(const icon of manifest.icons){
  const png=readFileSync('../'+icon.src);
  assert.equal(png.readUInt32BE(0),0x89504e47);
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
}
writeFileSync('../favicon.svg',decodeURIComponent(icon[1])+'\n');
writeFileSync('../index.html',html.replace(icon[0],[
  '<link rel="icon" href="./favicon.ico?v=nn2" sizes="16x16 32x32 48x48" />',
  '<link rel="icon" type="image/svg+xml" sizes="any" href="./favicon.svg?v=nn2" />',
  '<link rel="manifest" href="./manifest.webmanifest" />',
  '<meta name="apple-mobile-web-app-title" content="NEURAL NITRO" />',
  '<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png?v=nn2" />'
].join('\n    ')));
console.log('Pages build ready. Review the root index.html and assets before committing.');
