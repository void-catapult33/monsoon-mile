// npm install, then: node build.mjs   -> www/index.html, one file with everything inside
import {buildSync} from 'esbuild';import fs from 'fs';
const js=buildSync({entryPoints:['src/main.js'],bundle:true,minify:!process.argv.includes('--dev'),write:false,format:'iife',target:'chrome90',legalComments:'none'}).outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const f=(n,w)=>`@font-face{font-family:${n[0].toUpperCase()+n.slice(1)};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${n}/files/${n}-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const html=fs.readFileSync('index.src.html','utf8').replace('/*FONTS*/',()=>f('teko',600)+f('teko',700)+f('hind',500)+f('hind',700)).replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*JS*/',()=>'/* three.js, MIT licence, threejs.org/license. Fonts Teko and Hind, SIL Open Font Licence. */\n'+js);
fs.mkdirSync('www',{recursive:true});fs.writeFileSync('www/index.html',html);console.log((html.length/1024|0)+' KB');
