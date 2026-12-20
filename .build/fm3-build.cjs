const fs=require('fs'),L=require('lucide'),read=n=>fs.readFileSync('.build/'+n,'utf8');

const old=read('fm-main.js'),prefix=old.slice(0,old.indexOf("const reset=")),helpers=old.slice(old.indexOf("function btn("),old.indexOf("function shell("))+old.slice(old.indexOf("function suggest("),old.indexOf("function list("));
const ship=read('fm3-ship.js'),main=[prefix,helpers,read('fm2-art.js'),read('fm3-status.js'),...['shell','flow','metrics','events'].map(file=>read('fm3-'+file+'.js'))].join('\n'),names=[...new Set((ship+main).match(/['"][A-Z][a-zA-Z0-9]*['"]/g).map(x=>x.slice(1,-1)).filter(x=>Array.isArray(L[x])))];
let obj=Object.fromEntries(names.map(n=>[n,L[n].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')]));
const ic='/*'+read('node_modules/lucide/LICENSE')+'*/\nconst glyphs='+JSON.stringify(obj)+'; function icon(name,size=18){if(!glyphs[name])throw Error("icon "+name);return \x60<svg xmlns="http://www.w3.org/2000/svg" width="\x24{size}" height="\x24{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\x24{glyphs[name]}</svg>\x60}';

const html=read('fm-ui.html').replace('交互原型</title>','交互原型 V0.3</title>').replace('</style>',()=>read('fm2-visual.css')+'\n'+read('fm3-status.css')+'\n</style>').replace('/*ICON_DATA*/',()=>ic).replace('/*CUSTOMER*/',()=>ship).replace('/*WORKSPACE*/',()=>main);
new Function(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('docs/FlowMind-交互原型-V0.3.html',html);
console.log('Built',html.length,names.length);
