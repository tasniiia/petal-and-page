// The hand-tied bouquet from the Bouquets view, drawn as an SVG string with the shared #hd-* flower heads.
/* eslint-disable */
let BQfn;
var HSC={sunflower:1.0,dahlia:.95,peony:1.02,rose:.92,hibiscus:.95,marigold:.88,poppy:.88,zinnia:.88,lily:.95,cosmos:.84,pansy:.8,orchid:.9,daffodil:.85,cherry:.82,cornflower:.8,daisy:.8};
(function(){
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)/4294967296}
function f1(x){return (+x).toFixed(1)}
function pick(l,x){return l[Math.floor(x*l.length)%l.length]}
var TIES=['#8A6A45','#B38B54','#D98B96','#8FB09A','#C9775B','#E3D3A2','#9DB4C9'],TWINE=['#A67C4E','#B8905C','#8E6B42','#C2A06A'];
function shade(hex,a){var n=parseInt(hex.slice(1),16);function f(v){return Math.max(0,Math.min(255,Math.round(v+a)))}return '#'+[(n>>16)&255,(n>>8)&255,n&255].map(function(v){return f(v).toString(16).padStart(2,'0')}).join('')}
function sprig(kind,angle,len,flip){
  var sway=(flip?-1:1)*len*.16,ex=-sway*.5;
  function pt(t){return {x:2*(1-t)*t*sway+t*t*ex,y:2*(1-t)*t*(-len*.55)+t*t*-len,a:Math.atan2(2*(1-t)*(-len*.55)+2*t*(-len+len*.55),2*(1-t)*sway+2*t*(ex-sway))*180/Math.PI+90}}
  var p='',k,t,q,side;
  if(kind==='euc'){for(k=1;k<=7;k++){t=.18+k/7*.8;q=pt(t);side=k%2?-1:1;var r=(3.6-t*1.2)*(.9+.2*((k*37)%5)/5);p+='<g transform="translate('+f1(q.x)+' '+f1(q.y)+') rotate('+Math.round(q.a+side*62)+')"><ellipse cy="'+(-r*1.1)+'" rx="'+r+'" ry="'+r*1.2+'" fill="'+(k%3?'#A8C1AF':'#95B3A1')+'" opacity=".92"/></g>'}}
  else if(kind==='leaf'){for(k=1;k<=6;k++){t=.2+k/6*.78;q=pt(t);side=k%2?-1:1;var l=11-t*4;p+='<g transform="translate('+f1(q.x)+' '+f1(q.y)+') rotate('+Math.round(q.a+side*48)+')"><path d="M0 0 Q'+l*.34+' '+-l*.5+' 0 '+-l+' Q'+-l*.34+' '+-l*.5+' 0 0Z" fill="'+(k%2?'#86AB8F':'#779F83')+'" opacity=".92"/></g>'}
    var tp=pt(1);p+='<path d="M'+tp.x+' '+tp.y+' q2.4 -4 0 -9 q-2.4 5 0 9Z" fill="#86AB8F" opacity=".92" transform="rotate('+Math.round(tp.a)+' '+tp.x+' '+tp.y+')"/>'}
  else{[[.55,-1],[.72,1],[.9,-1],[.98,1]].forEach(function(a,k){var q=pt(a[0]),sd=a[1],bx=q.x+sd*9,by=q.y-6;p+='<path d="M'+f1(q.x)+' '+f1(q.y)+' Q'+f1(q.x+sd*3)+' '+f1(q.y-6)+' '+f1(bx)+' '+f1(by)+'" stroke="#9DB8A4" stroke-width=".7" fill="none"/>';[[0,0],[-2,1.6],[2,1.4]].forEach(function(o){p+='<circle cx="'+(bx+o[0])+'" cy="'+(by+o[1])+'" r="1.5" fill="#fff" stroke="#E3EAE5" stroke-width=".35"/>'})})}
  return '<g transform="translate(100 176) rotate('+angle+')"><path d="M0 0 Q'+f1(sway)+' '+f1(-len*.55)+' '+f1(ex)+' '+-len+'" stroke="#7FA38A" stroke-width="1" fill="none" stroke-linecap="round"/>'+p+'</g>'}
function look(k){var r=function(x){return hash(k+':'+x)},style=[0,1,2,0,1,4][Math.floor(r('w')*6)];
  return {r:r,style:style,W:44+r('tw')*14,top:116+r('top')*10,tilt:(r('tilt')-.5)*13,tie:style===4?176+r('tie')*8:194+r('tie')*8,bow:pick(['bow','knot','band','bow'],r('bow')),tieCol:pick(TIES,r('tc')),mirror:r('m')>.5,paper:r('p')}}
function sheet(G,W,topY,dip,skew){var h=G-topY,lx=100-W,rx=100+W;return 'M100 '+G+' C'+(100-W*.22)+' '+(G-h*.32)+' '+(lx+W*.04)+' '+(topY+h*.3)+' '+lx+' '+(topY+skew)+' Q'+(100-W*.5)+' '+(topY-7+dip)+' 100 '+(topY+2)+' Q'+(100+W*.5)+' '+(topY+9-dip)+' '+rx+' '+(topY-skew)+' C'+(rx-W*.04)+' '+(topY+h*.3)+' '+(100+W*.22)+' '+(G-h*.32)+' 100 '+G+'Z'}
function handTie(y,col,sd,kind,twine,rot){
  var dark=shade(col,-34),light=shade(col,44),w=twine?1.25:2.1;
  function line(d,wd){wd=wd||w;return '<path d="'+d+'" stroke="'+dark+'" stroke-width="'+(wd+.7)+'" fill="none" stroke-linecap="round" opacity=".55"/><path d="'+d+'" stroke="'+col+'" stroke-width="'+wd+'" fill="none" stroke-linecap="round"/>'+(twine?'<path d="'+d+'" stroke="'+light+'" stroke-width="'+wd*.4+'" fill="none" stroke-linecap="round" stroke-dasharray="1.3 1.6"/>':'<path d="'+d+'" stroke="'+light+'" stroke-width="'+wd*.3+'" fill="none" stroke-linecap="round" opacity=".8" transform="translate(-.3 -.4)"/>')}
  function loop(m,k,lift){return 'M100 '+y+' C'+(100+m*5*k)+' '+(y-9*k-lift)+' '+(100+m*15*k)+' '+(y-8*k-lift)+' '+(100+m*14*k)+' '+(y-1-lift*.3)+' C'+(100+m*13*k)+' '+(y+4*k)+' '+(100+m*6*k)+' '+(y+3*k)+' 100 '+y}
  var s='<g transform="translate('+sd*.8+' 0) rotate('+rot+' 100 '+y+')">'+line('M91 '+(y-.6)+' Q100 '+(y+2.6)+' 109 '+(y-.6));
  if(kind!=='band'){if(kind!=='knot')s+=line(loop(-1,.88,0))+line(loop(1,1.12,1.2));
    s+=line('M99.3 '+(y+1)+' C'+(96-sd)+' '+(y+8)+' '+(92-sd*2)+' '+(y+13)+' '+(91-sd*3)+' '+(y+21))+line('M100.8 '+(y+1)+' C'+(103+sd)+' '+(y+7)+' '+(106+sd)+' '+(y+11)+' '+(105+sd*2)+' '+(y+16.5));
    if(twine)s+='<path d="M'+(91-sd*3)+' '+(y+21)+' l-.9 2.4 M'+(91-sd*3)+' '+(y+21)+' l.6 2.7 M'+(91-sd*3)+' '+(y+21)+' l1.5 2.2" stroke="'+dark+'" stroke-width=".6" stroke-linecap="round" fill="none"/>'}
  return s+'<circle cx="100" cy="'+(y+.4)+'" r="'+(twine?1.7:1.9)+'" fill="'+col+'" stroke="'+dark+'" stroke-width=".6"/></g>'}
function wrap(P,part){
  var style=P.style,W=P.W,top=P.top,tie=P.tie,sd=P.mirror?-1:1,ribbon=P.tieCol!==TIES[0]&&P.tieCol!==TIES[1],bare=style===4;
  var c=[['#B48E5A','#CDAA76','#E0C494','#8F6D3F'],null,['#CBC4B4','#E1DBCC','#EFEBDF','#9C9585'],null][style];
  if(style===1){var t=[['#E9B9B6','#F4D3D0','#FBE6E3'],['#BCD1BC','#D5E4D3','#E8F1E5'],['#EAD39A','#F3E4BC','#FAF0D6'],['#C9BEDB','#DDD5E8','#EEE9F4']][Math.floor(P.paper*4)];c=t.concat(['#00000030'])}
  var op=style===1?[.95,.92,.9]:[1,1,1],body='',back='';
  if(!bare){var bk=sheet(tie,W+7,top-5,3,2),md=sheet(tie,W+1,top+1,-2,-3),fr=sheet(tie,W-5,top+8,2,1),pl='';
    [-.62,-.28,.12,.5].forEach(function(f,i){var tx=100+(W-5)*f;pl+='<path d="M100 '+(tie-2)+' Q'+(100+(tx-100)*.35)+' '+((tie+top)/2+6)+' '+tx+' '+(top+12+(i%2)*3)+'" stroke="'+c[3]+'" stroke-width="1" fill="none" opacity=".35" stroke-linecap="round"/><path d="M'+(100+sd*2)+' '+(tie-6)+' Q'+(100+(tx-100)*.4+3)+' '+((tie+top)/2+4)+' '+(tx+3)+' '+(top+15)+'" stroke="#fff" stroke-width="1.4" fill="none" opacity=".35" stroke-linecap="round"/>'});
    var pr='';if(style===2){for(var y2=top+22,i=0;y2<tie-14;y2+=8,i++){var w2=(W-8)*(tie-y2)/(tie-top)*.85;pr+='<path d="M'+(100-w2)+' '+y2+' L'+(100+w2)+' '+y2+'" stroke="#7F7A6C" stroke-width="1.4" stroke-dasharray="'+['6 2 11 3','11 3 4 2','4 2 8 2 5 3'][i%3]+'" opacity=".4"/>'}}
    back='<path d="'+bk+'" fill="'+c[0]+'" opacity="'+op[0]+'" transform="rotate('+-12*sd+' 100 '+tie+')"/><path d="'+md+'" fill="'+c[1]+'" opacity="'+op[1]+'" transform="rotate('+10*sd+' 100 '+tie+')"/>';
    body='<path d="'+fr+'" fill="'+c[2]+'" opacity="'+op[2]+'"/>'+pr+pl}
  var col=ribbon?P.tieCol:TWINE[Math.floor(P.paper*TWINE.length)],y=tie,cr='';
  if(!bare)[-9,-4.5,0,4.5,9].forEach(function(dx,i){cr+='<path d="M'+(100+dx*.5)+' '+(y-1)+' Q'+(100+dx*.9)+' '+(y-7)+' '+(100+dx*1.5)+' '+(y-13-(i%2)*3)+'" stroke="'+(c?c[3]:'#0004')+'" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".45"/>'});
  if(part==='back'){var b='';if(bare)[-12,-6,-1,5,11,15].forEach(function(dx,i){b+='<path d="M'+(100+dx*.15)+' '+(tie-6)+' L'+(100+dx)+' '+(242+(i*7)%9)+'" stroke="'+(i%2?'#4A8A5C':'#5C9468')+'" stroke-width="2.6" stroke-linecap="round"/>'});return '<g>'+b+back+'</g>'}
  return '<g>'+body+cr+handTie(y,col,sd,P.bow,!ribbon,(P.paper-.5)*16)+'</g>'}
function bunch(list,k,o){o=o||{};var DZ=o.dense||1,BG=o.big||1,OV=o.ov||1.04;
  var P=look(k),r=P.r,n=list.length,hs=BG*(n<=5?.6:n<=9?.48:n<=14?.38:n<=22?.31:.27)*(.94+r('hs')*.12),Rx=(o.dx||DZ)*(n<=5?40:n<=9?58:70)*(.95+r('R')*.1),Ry=(o.dy||DZ)*(n<=5?26:n<=9?35:40),cx=100+(r('cx')-.5)*8,cy=(n<=5?86:n<=9?84:80)+(r('cy')-.5)*4;
  var heads=list.map(function(sp,i){var rr=Math.sqrt((i+.5)/n),th=i*2.39996+r('ph')*6,sc=hs*(.9+.04*3)*1.5*(HSC[sp]||.9);return {sp:sp,i:i,sc:sc,rad:27*sc,x:cx+rr*Rx*Math.cos(th),y:cy+rr*Ry*Math.sin(th),rot:(hash(sp+i)-.5)*70}});
  for(var it=0;it<90;it++){for(var i=0;i<n;i++)for(var j=i+1;j<n;j++){var a=heads[i],b=heads[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),want=(a.rad+b.rad)*OV;if(d>=want)continue;if(d<.01){dx=Math.cos(i*2.1+j);dy=Math.sin(i*2.1+j);d=1}var pu=(want-d)/2;a.x-=dx/d*pu;a.y-=dy/d*pu*.8;b.x+=dx/d*pu;b.y+=dy/d*pu*.8}
    heads.forEach(function(h){var ex=(h.x-cx)/(Rx+h.rad*.4),ey=(h.y-cy)/(Ry+h.rad*.4),e=Math.hypot(ex,ey);if(e>1){h.x=cx+(h.x-cx)/e;h.y=cy+(h.y-cy)/e}})}
  heads.forEach(function(h){var dome=Math.min(1,Math.abs(h.x-cx)/Rx);h.y+=dome*dome*7;h.r=Math.hypot(h.x-cx,h.y-cy)});
  var BIG=1.1,th0=P.tilt*Math.PI/180;function place(x,y){var rx=100+(x-100)*Math.cos(th0)-(y-240)*Math.sin(th0),ry=240+(x-100)*Math.sin(th0)+(y-240)*Math.cos(th0);return [100+BIG*(rx-100),132+BIG*(ry-132)]}
  var minX=999,maxX=-999,minY=999;heads.forEach(function(h){var p=place(h.x,h.y),re=h.rad*1.2*BIG;minX=Math.min(minX,p[0]-re);maxX=Math.max(maxX,p[0]+re);minY=Math.min(minY,p[1]-h.rad*1.5*BIG)});
  if(P.style!==4)[-12,12].forEach(function(deg){var a=deg*(P.mirror?-1:1)*Math.PI/180;[-1,1].forEach(function(sx){var rxl=sx*(P.W+7),ryl=P.top-5-P.tie,p=place(100+rxl*Math.cos(a)-ryl*Math.sin(a),P.tie+rxl*Math.sin(a)+ryl*Math.cos(a));minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0])})});
  var shx=0,shy=0;if(maxX>192)shx=192-maxX;if(minX+shx<8)shx=8-minX;if(minY<6)shy=6-minY;shx/=BIG;shy/=BIG;
  var order=heads.slice().sort(function(a,b){return b.r-a.r}),count=5+Math.floor(r('gc')*3),lean=(r('gl')-.5)*22,s='';
  for(var i2=0;i2<count;i2++){var an=-62+124*(i2+.5)/count+(r('a'+i2)-.5)*18+lean*.4,kv=r('k'+i2);s+=sprig(kv<.42?'euc':kv<.78?'leaf':'baby',an,(66+r('l'+i2)*40)*(1-Math.abs(an)/230),r('f'+i2)>.5)}
  order.forEach(function(h){s+='<path d="M'+(100+(h.x-100)*.12)+' 176 Q'+(100+(h.x-100)*.5)+' '+(h.y+176)/2+' '+f1(h.x)+' '+f1(h.y)+'" stroke="#4F8A5D" stroke-width="1.6" fill="none" stroke-linecap="round"/>'});
  if(P.style!==4){var tips=3+Math.floor(r('ts')*3);for(var t2=0;t2<tips;t2++){var dx2=(t2-(tips-1)/2)*(4+r('t'+t2)*3);s+='<path d="M'+(100+dx2*.5)+' '+P.tie+' L'+(100+dx2*1.2)+' '+(244+r('tl'+t2)*8)+'" stroke="#4A8A5C" stroke-width="2.6" stroke-linecap="round"/>'}}
  s+=wrap(P,'back');
  order.forEach(function(h){s+='<g class="bh" data-i="'+h.i+'" style="--i:'+h.i+'" transform="translate('+f1(h.x)+' '+f1(h.y)+')"><g transform="scale('+h.sc.toFixed(2)+') rotate('+Math.round(h.rot)+')"><use href="#hd-'+h.sp+'"/></g><circle r="12" fill="transparent"/></g>'});
  s+=wrap(P,'front');
  return '<g transform="translate('+f1(shx)+' '+f1(shy)+') rotate('+f1(P.tilt)+' 100 240)">'+s+'</g>'}
var VASES=[['#B7CDBB','#9DB8A3'],['#E0A58C','#CC8E74'],['#EADFC9','#D6C8AC'],['#AFC4D6','#93AEC4']];
function budVase(list,k){var seed=hash(k),vi=Math.floor(seed*4),c1=VASES[vi][0],c2=VASES[vi][1],one=list.length===1,
  spots=one?[{x:100,y:70,lean:0}]:[{x:85,y:84,lean:-1},{x:117,y:62,lean:1}],s='<ellipse cx="100" cy="229" rx="30" ry="5" fill="#1F3A2E" opacity=".1"/><g transform="translate(0 -22)">'+sprig('euc',-18,54,true)+sprig(seed>.5?'leaf':'baby',16,58,false)+'</g>';
  list.slice(0,2).forEach(function(b,i){s+='<path d="M'+(100+(i?2:-2))+' 158 Q'+(100+spots[i].x)/2+' '+(158+spots[i].y)/2+' '+spots[i].x+' '+spots[i].y+'" stroke="#4F8A5D" stroke-width="2.4" fill="none" stroke-linecap="round"/>'});
  s+='<defs><linearGradient id="bv'+vi+'" x1="0" x2="1"><stop offset="0" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient></defs><path d="M93 152 h14 v20 c0 6 7 9 7 22 v32 c0 6 -6 10 -14 10 s-14 -4 -14 -10 v-32 c0 -13 7 -16 7 -22z" fill="url(#bv'+vi+')"/><ellipse cx="100" cy="152" rx="7" ry="2.2" fill="'+c2+'"/><ellipse cx="100" cy="152" rx="5" ry="1.3" fill="#2F4A3F" opacity=".55"/><path d="M91 192 q-2 14 0 30" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>';
  list.slice(0,2).forEach(function(sp,i){s+='<g class="bh" data-i="'+i+'" style="--i:'+i+'" transform="translate('+spots[i].x+' '+spots[i].y+')"><g transform="scale('+((one?.82:.7)*1.45*(HSC[sp]||.9)).toFixed(2)+') rotate('+spots[i].lean*14+')"><use href="#hd-'+sp+'"/></g><circle r="14" fill="transparent"/></g>'});return s}
BQfn=function(list,seed,o){o=o||{};var k='b'+(seed||1),L=list.slice(0,24),body=(o.vase||L.length<3)?budVase(L,k):bunch(L,k,o);
  return '<svg viewBox="0 0 200 262" class="bq" role="img" aria-label="Bouquet of '+list.length+(list.length===1?' flower':' flowers')+'">'+body+'</svg>'};
})();

export default function BQ(list, seed, opts) {
  return BQfn(list, seed, opts);
}
