function scene(){
 const point=(x,y,z)=>[192+(x-y)*1.44,27+(x+y)*.49-z*1.13], pts=arr=>arr.map(a=>point(...a).join(',')).join(' ');
 let art='';
 function poly(a,fill,stroke='#949ba5',w=.7){art+=`<polygon points="${pts(a)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`}
 function line(a,col='#b7bdc6',w=.7,dash=''){art+=`<polyline points="${pts(a)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}"/>`}
 const slab=(x,y,z,l,d,c,w=0)=>poly([[x,y,z],[x+l,y,z],[x+l,y+d,z],[x,y+d,z]],c,'#959ca6',w);
 function block(x,y,z,l,d,h,a='#fff',b='#f0f2f4',c='#dfe3e8',w=.7){
 poly([[x,y+d,z],[x+l,y+d,z],[x+l,y+d,z+h],[x,y+d,z+h]],b,'#8c95a1',w);
 poly([[x+l,y,z],[x+l,y+d,z],[x+l,y+d,z+h],[x+l,y,z+h]],c,'#8c95a1',w);
 slab(x,y,z+h,l,d,a,w)}
 const wheel=(x,y,z)=>{let [u,v]=point(x,y,z);art+=`<g transform="translate(${u} ${v}) skewY(18)"><ellipse rx="4.5" ry="5.6" fill="#414955"/><ellipse rx="2.3" ry="3" fill="#c4cad1"/><ellipse rx="1.1" ry="1.5" fill="white"/></g>`};
 function truck(x,y){
 slab(x-2,y-2,0,50,20,'#cfd4da');
 block(x,y,3,45,14,2,'#68717d','#59606a','#414957');
 block(x,y,5,30,14,17,'white','#f8f9fb','#dce1e7');
 for(let i=1;i<10;i++)line([[x+3*i,y+14,6],[x+3*i,y+14,21]],'#dadee4',.65);
 block(x+31,y,5,12,14,12,'#fdfefe','#c8cfd7','#a6afbd');
 block(x+32,y,10,11.15,14.15,5,'#6b7380','#707b89','#414957',0);
 block(x+42,y,5,4,14,4,'white','#eff1f4','#cdd3da');block(x+43,y,4,4,14,1.6,'#697380','#697380','#59606a',0)
 wheel(x+6,y+14,4);wheel(x+25,y+14,4);wheel(x+38,y+14,4);
 let [u,v]=point(x+11,y+14,19);art+=`<g transform="translate(${u} ${v}) skewY(18)" color="#434b57">${I('Layers',12)}</g>`;
 }
 for(let i=-60;i<=150;i+=14){line([[i,-40,0],[i,160,0]],'#e7eaee',.5);line([[-60,i,0],[160,i,0]],'#e7eaee',.5)}
 slab(6,-3,0,94,103,'#f4f6f8');slab(2,71,0,122,20,'#e2e6eb');line([[1,81,0],[132,81,0]],'white',1.4,'6 4')
 line([[-9,111,1],[-9,57,1],[15,57,1]],'#818b97',1.1,'3 4')
 line([[94,78,1],[120,78,1],[120,37,1],[120,16,1]],'#687482',1.3,'3 4')
 block(13,7,0,69,40,29);block(12,6,29,71,42,2)
 for(let i=15;i<80;i+=4)line([[i,7,31.1],[i,47,31.1]],'#cbd0d7',.6)
 for(let j of [15,31])for(let i of [24,43,62])block(i,j,31,11,5,1.3,'#dee3e9','#c9d0d7','#a8b0bc',.55)
 for(let i of [18,34,50,66]){
 block(i,47,0,11,1,16,'#e1e4e9','#717b87','#b0b8c4',.6);
 for(let j=2;j<16;j+=2)line([[i,48,j],[i+11,48,j]],'#aab3bd',.5)
 line([[i,47,22],[i+11,47,22]],'#8a94a1',2)
 line([[i-2,49,0],[i-2,68,0],[i+13,68,0],[i+13,49,0]],'#c8ced6',.8)}
 block(14,47,17,67,5,1,'#fff','#afb8c3','#bdc4cd');
 block(82,16,0,16,31,19);
 for(let i of [6,13]){block(82,16,i,16.2,31.1,3.6,'#f1f2f3','#969fac','#77818e',0);for(let j=18;j<47;j+=5)line([[98.3,j,i],[98.3,j,i+4]],'#fff',.9)}
 block(85,21,19,8,7,2);
 for(let [x,y,z] of [[14,52,0],[22,52,0],[14,60,0],[14,52,8],[68,58,0],[76,58,0]]){block(x,y,z,7,7,8,'#fff','#e8ebef','#cbd1d8');line([[x+3.5,y,z+8],[x+3.5,y+7,z+8],[x+3.5,y+7,z+5]],'#8f98a3',1.7)}
 truck(32,73);
 for(let [x,y] of [[-9,111],[120,16]]){let [u,v]=point(x,y,0);art+=`<ellipse cx="${u}" cy="${v}" rx="7" ry="2.9" fill="#bfc6ce"/><g transform="translate(${u-12} ${v-25})" color="#343c48">${I('MapPin',24).replace('fill="none"','fill="white"')}</g>`}
 return `<div class="art" aria-hidden="true"><svg viewBox="0 0 396 144" stroke-linecap="round" stroke-linejoin="round"><defs><radialGradient id="fade"><stop offset="55%" stop-color="white"/><stop offset="100%" stop-color="white" stop-opacity="0"/></radialGradient><mask id="mask"><rect width="396" height="160" fill="url(#fade)"/></mask></defs><g mask="url(#mask)">${art.slice(0,art.indexOf('<polygon'))}</g>${art.slice(art.indexOf('<polygon'))}</svg></div>`
}
