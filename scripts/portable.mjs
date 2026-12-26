// Bundle the production build and the exact game textures into a file:// friendly copy.
import {readFileSync as file,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>file(join('dist',p),'utf8');
const data=(name,mime)=>'data:'+mime+';base64,'+file(join('dist',name)).toString('base64');
const page=read('index.html');
const js=read(page.match(/src="(\/assets\/[^"]+.js)"/)[1]);
const css=read(page.match(/href="(\/assets\/[^"]+.css)"/)[1]);
const style=(read('fonts/fonts.css')+'\n'+css).replace(/url\(['"]?\/?(fonts\/[\w.-]+\.woff2)['"]?\)/g,
  (_,p)=>'url('+data(p,'font/woff2')+')');
const images=['table','actors','cabinet'].map(id=>
  '<script type="text/plain" id="atlas-'+id+'">'+data('lucky/'+id+'.png','image/png')+'</script>').join('\n');
const notices=['planck/LICENSE.txt','lucide-react/LICENSE','react/LICENSE','react-dom/LICENSE','phaser/LICENSE.md','scheduler/LICENSE']
  .map(p=>p+'\n'+file(join('node_modules',p),'utf8')).join('\n');
const output='dist/FlipHero-Stage-1-Alpha-0.1.html';
writeFileSync(output,`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>FlipHero • Lucky Break • Alpha 0.1</title><style>${style}</style>
<body><div id="root"></div>${images}
<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>
<!-- ${notices.replaceAll('--','—')} --></body></html>`);
console.log(output);
