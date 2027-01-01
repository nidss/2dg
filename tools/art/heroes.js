const {cos,sin,PI:pi,min,max,abs,round}=Math, T=2*pi, rad=pi/180, clamp=t=>max(0,min(1,t)), seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),fmt=n=>Math.round(n*100)/100
const ink='#281b32',gold='#ffbf45',honey='#a9592a',pale='#fff3aa',milk='#fff8eb',skin='#ffdbb8',shadow='#ec9278',white='#ffffff'
let H,L,C,D,A,R,E,K,ci;
let palettes=[
['#252950','#505d98','#4aceac','#126267','#fff3d9','#87f4cd','#24aed4'],
['#c1a6ed','#fff4ff','#ae86ff','#493088','#f9e6ff','#ffd769','#b857ed'],
['#f6b586','#ffe1b4','#ffb724','#b64223','#fff1ce','#ff7064','#ec8029'],
['#ad2841','#ff6856','#985039','#472537','#ffc453','#ec3d36','#ff4b30'],
['#341e40','#7d375e','#744687','#322042','#b679bb','#ff244d','#ff3155'],
['#7c4433','#b66b45','#73ad40','#255343','#fff7cf','#ff8b28','#f49725']]
function palette(n){ci=n;[H,L,C,D,A,R,E]=palettes[n]}
// ---- สไตล์กลาง: ไล่เฉดนุ่ม เส้นในสีตามเนื้อ และเส้นขอบนอกเส้นเดียวรอบทั้งตัว ----
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,t)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
const isHex=c=>/^#[0-9a-f]{6}$/i.test(c||''),dark=c=>mix(c,'#3a1740',.58),used=new Set(),flat=new Set(['#ffffff','#281b32','#342038'])
function grad(c){if(!isHex(c)||flat.has(c.toLowerCase()))return c;used.add(c);return 'url(#g'+c.slice(1)+')'}
function defs(){
 const gs=[...used].map(c=>'<linearGradient id="g'+c.slice(1)+'" x1=".3" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="'+mix(c,'#fff6dc',.24)+'"/><stop offset=".5" stop-color="'+c+'"/><stop offset="1" stop-color="'+(c===skin?'#ffc9a2':mix(c,'#8a3a86',.2))+'"/></linearGradient>').join('')
 return '<defs>'+gs+'<filter id="one" filterUnits="userSpaceOnUse" x="-60" y="-60" width="1000" height="480" color-interpolation-filters="sRGB">'+
 '<feMorphology in="SourceAlpha" operator="dilate" radius="1.15" result="fat"/><feGaussianBlur in="fat" stdDeviation=".35" result="fat"/><feFlood flood-color="#3b2040"/><feComposite in2="fat" operator="in" result="line"/>'+
 '<feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="soft"/><feOffset in="soft" dx="-4" dy="-5" result="up"/><feComposite in="SourceAlpha" in2="up" operator="out" result="low"/><feFlood flood-color="#5b2a86" flood-opacity=".3"/><feComposite in2="low" operator="in" result="shade"/>'+
 '<feOffset in="soft" dx="3" dy="4" result="dn"/><feComposite in="SourceAlpha" in2="dn" operator="out" result="hi"/><feFlood flood-color="#fff8e0" flood-opacity=".38"/><feComposite in2="hi" operator="in" result="light"/>'+
 '<feMerge><feMergeNode in="line"/><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="light"/></feMerge></filter></defs>'}
function unify(s){return '<g filter="url(#one)">'+s+'</g>'}
function svg(w,h,s){return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" stroke-linejoin="round" stroke-linecap="round">'+defs()+s+'</svg>'}
function paint(fill,stroke,w){
 if(stroke===ink&&isHex(fill)&&fill!==ink){stroke=dark(fill);w*=.72}
 return ' fill="'+(fill?grad(fill):'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+fmt(w)+'"':'')}
function p(d,c=ink,b,w=2){return '<path d="'+d+'"'+paint(c,b,w)+'/>'}
function o(x,y,rx,ry,c,b,w=2){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+abs(rx)+'" ry="'+abs(ry)+'"'+paint(c,b,w)+'/>'}
function g(x,y,s,r=0,sx=1,sy=sx){return '<g transform="translate('+fmt(x)+' '+fmt(y)+') rotate('+fmt(r)+') scale('+fmt(sx)+' '+fmt(sy)+')">'+s+'</g>'}
function op(v,s){return '<g opacity="'+fmt(clamp(v))+'">'+s+'</g>'}
function line(x,y,X,Y,c,w){return p('M'+x+' '+y+'L'+X+' '+Y,null,c,w)}
function star(x,y,r,c=gold,b){return g(x,y,p('M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z',c,b,1.7),0,r/10)}
function gem(x,y,r,c){return g(x,y,p('M0 -8L8 0L0 8L-8 0Z',gold,ink,1.8)+p('M0 -5L5 0L0 5L-5 0Z',c, honey,1)+o(-1,-2,1.5,1.4,white),0,r/8)}
function tassel(x,y,s,r=0,c=R){return g(x,y,line(0,0,0,9,ink,2)+o(0,5,2.8,3,gold,ink,1)+p('M-1 8Q-4 11 -5 21Q0 24 5 21Q4 10 1 8Z',c,ink,1.6)+line(-1,12,-2,20,A,.9),r,s)}
function flower(x,y,r,c){return g(x,y,seq(5,i=>g(0,0,o(0,-6,4.7,5.4,c,ink,1.4)+o(0,-9,2.2,.9,'#ff8c89'),i*72))+o(0,0,4,4,gold,honey,1)+star(0,0,3,pale),0,r/10)}
function eye(x,y,s,blink,angry){
 let z=blink? p('M-8 0Q0 -6 7 0',null,ink,3):
 p('M-9 -4Q-3 -12 6 -8Q11 -3 7 6Q-2 13 -7 6Z',white)+o(1,0,6.6,9.4,ink)+o(1,4,5.4,5,E)+o(1,0,3.6,6,'#342038')+o(-1.8,-4,2.65,2.7,white)+o(4.1,2,1.5,1.45,white)+o(.1,7,2.1,.85,pale)+p('M-11 -8L-8 -7Q-2 -14 8 -8Q0 -10 -7 -4Z',ink,ink,.9);
 return g(x,y,z+p(angry?'M-9 -17L6 -12':'M-7 -14Q0 -18 6 -14',null,ink,1.7),0,s,1)
}
function pony(q,v){
 let pony=p('M0 1C-27 -18 -42 11 -41 17Q-35 9 -29 10Q-52 37 -27 57L-29 48Q-16 72 -36 78Q-6 82 -6 51Q1 66 -5 71Q15 64 6 33Q-4 12 0 1Z',H,ink,2.5)+p('M-34 18Q-22 4 -10 9L-16 12L-8 11Q-22 19 -26 32L-24 24L-31 31Z',L)+p('M-28 53Q-41 25 -14 9M-27 77Q-8 69 -15 46',null,ink,1.6)+p('M-1 0Q-15 -1 -10 11L-8 15L6 10Z',gold,ink)
 return g(-23,-24,pony,10+q*7+v*24,.90,.82)
}
function head(q,run,blink,strike,expr=0){
 let mage=ci===1,monk=ci===2,nin=ci===4,tiger=ci===5,gun=ci===3;
 let s='';
 if(ci===0||gun)s+=pony(q,run);
 if(mage)s+=g(-13,-3,p('M-18 0Q-10 38 -38 54Q-50 61 -54 72Q-30 82 -4 68Q24 54 26 15Z','#9473c8',ink,2.4)+p('M-10 32Q-20 60 -42 69Q-14 70 -2 46Z',H),run===1&&expr===6?65:9*run+4*q,run===1&&expr===6?.68:1);
 if(!monk)s+=p(nin?'M-33 18C-54 -12 -28 -39 0 -38Q45 -40 36 13Q41 27 31 31L21 26L-26 30L-37 23L-41 12Z':'M-31 20Q-47 -8 -28 -29Q-15 -43 5 -36C36 -39 46 -7 31 16L28 26L23 22L-22 28L-32 29L-28 24L-39 17Z',H,ink,2.6);
 if(monk)s+=o(1,-3,33,32,skin,ink,2.5);
 s+=p('M-30 -2C-29 -43 27 -45 33 -9Q34 -4 32 6C43 25 23 32 4 31Q-12 31 -19 24Q-31 25 -31 13Z',skin,ink,2.4);
 if(monk)s+=p('M-18 -29Q-39 0 -15 23Q-6 31 9 29L29 13L32 -1Q31 -27 6 -33Z',skin)+p('M-18 -28Q-33 -6 -12 17L-18 22Q-43 -4 -18 -28',shadow)+o(-12,-26,6,2.5,'#fff1c6')+seq(3,i=>o(9+i*6,-19+abs(i-1)*2,1.7,1.7,'#843d2d'));
 else s+=p('M-23 11L-17 17Q-14 -3 -3 0L11 -9L10 1L27 -13L33 0L30 -19L-13 -18Z','#f7ac87');
 s+=o(-21,13,8.6,9,skin,ink,2)+p('M-26 14Q-26 7 -19 11L-20 17Z',shadow)+o(-9,16,6,2.8,'#ff9b87')+o(31,14,3.1,2.2,'#ff9b87')+seq(3,i=>line(-13+3*i,16,-11+3*i,14,'#ff6a67',.85));
 s+=emote(2,7,1,expr,blink,strike)+emote(26,6,.71,expr,blink,false)
 if(nin)s+=p('M-15 14Q3 19 17 12L32 13L33 19Q30 33 6 31Q-12 30 -15 14Z','#3a2846',ink,1.8)+p('M-7 19L20 15L26 18L7 20Z','#60415b')
 else if(expr)s+=mouth(expr);else s+=strike?p('M12 18L21 17Q17 26 12 18Z','#e95d62',ink,1.3):p('M13 19Q17 22 20 18',null,'#a34343',1.45)
 if(!monk){
 s+=p('M-31 7Q-42 -15 -21 -29Q-7 -39 10 -33Q14 -41 23 -40L20 -34Q39 -31 39 -8L37 4L31 -9L28 -15Q26 -6 12 0Q16 -7 13 -17Q1 0 -15 -1L-13 11L-6 24Q-18 22 -21 4L-33 1L-25 -5Z',H,ink,2.2)
 s+=p('M-27 -12Q-19 -26 0 -28L-7 -24L8 -26Q1 -18 -9 -14L-8 -18L-17 -14L-15 -18Z M17 -29Q29 -30 34 -16L28 -21L29 -17L21 -21Z',L)
 s+=p('M-28 -2Q-10 -3 7 -24M13 -17L12 -24M-22 1Q-21 -4 -15 -8',null,ink,1.35)
 if(mage)s+=g(-28,-24,o(0,0,15,16,H,ink,2.3)+p('M-13 -3Q-10 -14 -1 -13Q-8 -8 -5 -2Z',L)+p('M-13 3Q-1 12 10 4',null,'#8765bc',2)+star(10,7,10,gold,ink)+star(10,7,5,pale)+tassel(7,11,.8,12+q*8,C))+g(21,-34,o(0,0,12,10,H,ink,2)+o(1,-4,7,3,L)+star(4,4,8,gold,ink))
 s+=op(.67,p('M-22 -18L-15 -22L-16 -19L-10 -22L-13 -17L-18 -16Z M23 -24L28 -21L26 -19Z',mage?white:gun?'#ffb884':nin?'#c780a7':tiger?'#d79564':'#9fafeb'))
 if(ci===0)s+=g(-16,-34,p('M-13 2L-14 -8L-7 -3L0 -14L7 -4L12 -9L11 3Z',gold,ink,2)+gem(0,-3,6,C)+tassel(-11,0,.85,25+q*7,C),-18)
 if(gun)s+=g(-7,-30,seq(2,i=>g(i*20,0,o(0,0,10,8,gold,ink)+o(0,0,7.5,5.7,'#57465c',honey,1.5)+p('M-5 -1Q-1 -6 3 -3L-3 1Z','#ffedc2'))),-7)+o(1,7,12,12,null,honey,3)+o(1,7,12,12,null,gold,1.7)+tassel(-10,12,.62,9+q*7,gold)
 if(nin)s+=g(-29,-19,p('M0 1Q-17 -14 -20 -3Q-26 9 -5 5L-26 21L-21 25L-3 9Z','#731d47',ink)+flower(0,0,11,R)+tassel(-2,8,.83,12+q*11,R))
 if(tiger)s+=g(0,-1,seq(2,i=>g(i?23:-29,-29,o(0,0,12,13,milk,ink,2.6)+o(0,0,7,7,'#e08e7a',ink,2)))+p('M-37 15L-44 10L-39 4L-47 5L-37 -9L-44 -9Q-36 -35 -8 -39Q21 -46 37 -21L40 -13L31 -17L26 -20Q6 -23 -12 -8L-12 -13L-22 0L-22 -6Z',milk,ink,2.3)+p('M-30 -27Q-24 -21 -13 -23Q-24 -16 -34 -22ZM-38 -15L-25 -13L-37 -8ZM-18 -35L-3 -31L-11 -28ZM-1 -38L12 -33L10 -39ZM24 -33L22 -25L29 -29Z',ink)+gem(15,-29,8,C)+tassel(-38,14,.8,q*12+12,C))
 }
 return s
}
function weapon(q,lv,back){
 if(ci===0)return p('M4 -3L45 -4L53 0L44 4L4 3Z','#b6caed',ink)+p('M10 -2L44 -3L50 0L12 1Z',white)+line(-9,0,9,0,ink,6)+gem(8,0,7,C)+tassel(-8,1,.84,8+q*9,C)
 if(ci===1)return g(0,0,p('M0 0L-8 -34Q20 -47 38 -13L0 1Z','#9761dd',ink)+p('M-6 -28Q18 -37 34 -10L21 -7Q13 -23 -4 -16Z','#cb9bff')+seq(6,i=>g(0,0,line(0,0,0,-(i===0?34:38),i%2?gold:'#4e318b',1.1),-12+16*i))+p('M-8 -34Q20 -47 38 -13',null,gold,2)+star(13,-26,7,pale)+o(0,0,4,4,gold,ink)+tassel(0,0,.88,15+q*8,C),4,.85,.85)
 if(ci===2)return line(0,-50,0,51,ink,6)+line(0,-50,0,50,'#ad6542',3.3)+line(0,42,0,50,gold,3)+o(0,-47,14,14,null,ink,6)+o(0,-47,14,14,null,gold,3.4)+seq(3,i=>o(11*i-11,-37+4*(i%2),4,7,null,ink,4)+o(11*i-11,-37+4*(i%2),4,7,null,gold,2.3))+gem(0,-46,8,R)+gem(0,-62,6,gold)+line(0,-33,0,-26,gold,4)
 if(ci===3)return p('M-17 -4H35V4H12L6 10L-2 6L-17 9Z','#9d542e',ink,2.4)+p('M-6 -7H54V0H-5Z','#674239',ink)+line(1,-5,53,-5,gold,2)+p('M50 -10H58V3H50Z',gold,ink)+line(53,-7,53,0,pale,2)+line(6,-11,6,-6,ink,4)+line(-4,-13,21,-13,ink,8)+line(-4,-13,21,-13,'#ab642b',5)+seq(3,i=>line(-2+i*11,-16,-2+i*11,-10,gold,3))+o(4,1,6,6,gold,ink,1.6)+o(4,1,3,3,honey)+line(29,-6,29,2,gold,3)
 if(ci===4)return line(-5,0,16,0,ink,6)+line(-5,0,16,0,gold,2.8)+p('M12 -2Q32 -19 35 14Q25 -1 15 5Z',white,ink,2)+p('M15 -1Q26 -12 31 6Q23 0 15 3Z','#dc9651')+gem(13,1,4,R)
 return p('M-5 3Q18 7 20 -28L34 -18Q26 9 -5 9Z',gold,ink,2)+p('M6 5Q24 0 24 -18L31 -17Q22 4 6 5',honey)+g(27,-24,o(0,0,11,5,gold,ink,2)+o(0,0,8,2.6,'#803920'),26)+star(17,-3,4,pale)+tassel(16,1,.92,q*9+5,C)
}
// แขนขาเป็นท่อโค้งชิ้นเดียว หัวท้ายมน ความหนาเรียวต่อเนื่อง
function tube(x,y,kx,ky,X,Y,r0,r1,c){
 const cx=1.4*kx-.2*(x+X),cy=1.4*ky-.2*(y+Y),N=10,l=[],r=[]
 for(let i=0;i<=N;i++){const t=i/N,u=1-t,a=u*u*x+2*u*t*cx+t*t*X,b=u*u*y+2*u*t*cy+t*t*Y
  let dx=2*u*(cx-x)+2*t*(X-cx),dy=2*u*(cy-y)+2*t*(Y-cy),n=Math.hypot(dx,dy)||1,w=r0+(r1-r0)*t
  l.push(fmt(a-dy/n*w)+' '+fmt(b+dx/n*w));r.unshift(fmt(a+dy/n*w)+' '+fmt(b-dx/n*w))}
 return p('M'+l.join('L')+'A'+r1+' '+r1+' 0 0 0 '+r[0]+'L'+r.join('L')+'A'+r0+' '+r0+' 0 0 0 '+l[0]+'Z',c,ink,2)
}
// จำกัดความยาวแขนขาไม่ให้ยืดเป็นแท่ง
function reach(x,y,X,Y,m){const d=Math.hypot(X-x,Y-y),t=d>m?m/d:1;return [x+(X-x)*t,y+(Y-y)*t,t]}
const legColor=()=>ci===1||ci===4?skin:ci===2||ci===5?milk:D,bootColor=()=>['#8a4a3a','#6a4bc0','#b5583a','#6b3a3c','#5a3566','#8f5a34'][ci]
function shoe(back,flip){const c=back?mix(bootColor(),'#3a1740',.3):bootColor()
 return g(0,0,p('M-7 -13Q-8 -18 0 -18Q8 -18 8 -12Q8 -9 12 -8Q18 -6 16 -1Q15 1 10 1H-6Q-11 1 -10 -4Q-9 -8 -7 -13Z',c,ink,2)+p('M-10 -3Q3 0 16 -3Q16 1 10 1H-6Q-10 1 -10 -3Z',gold)+p('M-8 -15Q0 -11 8 -15',null,A,3.4)+op(.6,o(9,-6,3,1.3,white,null,0)),0,flip?-1:1,1)}
function boot(x,y,X,Y,knee,ang,back){
 const r=ang*rad,ax=X+9*sin(r),ay=Y-10*cos(r),kx=(x+ax)/2+(knee-(x+X)/2)*.45
 return tube(x,y,kx,(y+ay)/2,ax,ay,8.5,6.2,legColor())+g(X,Y,shoe(back),ang)
}
function sleeve(x,y,X,Y,b,q,ex,ey){
 if(ex===undefined){ex=(x+X)/2-3;ey=(y+Y)/2+5}
 const wide=ci<3,ang=Math.atan2(Y-ey,X-ex)/rad,r=wide?8.6:6.4,c=b?mix(C,D,.45):C
 const bx=X-6*cos(ang*rad),by=Y-6*sin(ang*rad)
 return tube(x,y,ex,ey,bx,by,6.6,r,c)+g(bx,by,o(1.5,0,3.6,r+.6,A,ink,1.6)+p('M-3 '+(-r)+'Q0 0 -3 '+r,null,gold,1.7),ang)
}
function hand(x,y){const c=ci===3||ci===4?'#9a5d50':skin;return g(x,y,o(0,0,5.9,5.5,c,ink,1.9)+p('M-2 -3Q3 -4 3 0',null,mix(c,'#c8503c',.45),1.1))}
function torso(q,t,trim=false){
 // ชายผ้าด้านหลังพลิ้วโค้ง
 let s=trim?'':g(-6,-29,p('M2 -5Q-14 -11 -30 -9Q-45 -7 -50 3Q-43 1 -40 4Q-44 8 -42 13Q-22 14 2 5Z',ci===2?C:D,ink,2)+p('M-6 0Q-24 -4 -42 4',null,gold,1.6),-10+20*t+q*7)
 // เสื้อทรงระฆังมนชิ้นเดียว
 s+=p('M-9 -58Q1 -61 10 -57Q17 -49 14 -34Q17 -23 23 -15Q24 -10 17 -9Q10 -6 3 -9Q-5 -5 -13 -8Q-22 -6 -26 -11Q-28 -15 -22 -21Q-15 -30 -14 -41Q-15 -53 -9 -58Z',C,ink,2.2)
 s+=op(.75,p('M6 -31Q11 -19 8 -8.5Q17 -6 21 -11Q16 -22 13 -33Z',D))+op(.45,p('M-13 -32Q-16 -18 -24 -11Q-19 -8 -12 -10Q-7 -20 -6 -31Z',D))
 s+=p('M-9 -57Q-2 -46 4 -40Q9 -47 10 -56Q1 -60 -9 -57Z',A,ink,1.3)+p('M-11 -55Q-3 -41 12 -35',null,gold,2.6)+p('M10 -55Q8 -47 4 -41',null,gold,2)
 s+=p('M-23 -12Q-18 -9 -13 -11Q-5 -8.5 3 -12Q10 -9.5 20 -12',null,gold,1.8)
 const belt=ci===5?R:'#a65f3d';s+=p('M-14 -32Q0 -26 14 -32',null,dark(belt),8)+p('M-14 -32Q0 -26 14 -32',null,belt,5.4)+gem(3,-29,6,ci===1?gold:C)+tassel(-8,-26,.5,q*9+8,ci===5?R:gold)
 if(ci===2)s+=seq(6,i=>o(-15+i*5.6,-51+sin(i*pi/5)*9,4.1,4.1,'#8a4a3c',ink,1.4)+o(-16+i*5.6,-52.4+sin(i*pi/5)*9,1.2,1.1,'#ffd9a8'))
 if(ci===5)s+=seq(6,i=>o(-16+i*6.4,-51+sin(i*pi/5)*6,6.2,5.6,milk,ink,1.6))+seq(5,i=>o(-12+i*6.4,-52+sin((i+.5)*pi/5)*6,5,4,milk))
 if(ci===3)s+=seq(2,i=>g(-14+i*6,-28,p('M-2 0Q0 -2 2 0V8Q0 11 -2 8Z',gold,ink,1.4),12))
 return s
}
// ค่าระหว่างคีย์เฟรม ให้เรนเดอร์เฟรมกลางได้ (i เป็นทศนิยมได้)
function at(a,i){const k=Math.floor(i),b=a[Math.min(k+1,a.length-1)];return a[k]+(b-a[k])*(i-k)}
function armed(n,move,i){
 palette(n);let a=move==='attack'?0:move[0]==='A'?+move[1]:move==='cast'?7:-1,cast=a===7,jump=move==='jump',run=move==='run',idle=move==='idle',v=i*T/8,q=sin(v),k=cos(v),sway=run?sin(v*2):q;
 let w=a<0?0:at([0,-.55,-1,1,.92,.55,.22,.06],i),
 power=max(0,w),rise=max(0,-w),z=jump?at([6,-2,-8,-6,-3,0,7,3],i):run?abs(q)*4-5:idle?sway*1.7:rise*4+power*1.5,off=run?3:jump?2:w*4,
 tilt=run?13:jump?at([12,6,-3,-5,5,14,16,8],i):idle?q:10*w,
 X=26,Y=-42+q*2,B=-29,F=-33-q*3,angle=-16+q*3,blade=ci===0,gun=ci===3,nin=ci===4,bow=ci===5;
 if(run){X=20+k*10;Y=-38-abs(q)*8;B=-19-k*15;F=-31+q*8;angle=9+q*8}
 if(jump){X=23;Y=-41+z*.89;B=-26;F=-45-z;angle=-25+z*3}
 if(a>=0){
 let d=a%3,arc=sin(v+pi/5)
 X=25+power*(7-d*2)-rise*(d+3);Y=-44+(d-1)*power*15-rise*8;B=-24-10*w;F=-35-12*power+arc*7;
 angle=at([[-17,-41,-76,-5,14,22,1,-11],[-18,-50,-82,-10,12,4,-9,-14],[-18,20,35,-20,-64,-51,-30,-19],[-14,-41,-69,4,-33,4,-22,-19],[-15,6,32,0,-29,-41,-33,-19],[-16,-38,-70,-68,-14,-1,-9,-16],[-14,-37,-52,-3,-6,-8,-10,-14],[-18,-34,-51,-73,-80,-52,-28,-16]][a],i);
 if(cast){X=24;Y=-50-16*power;B=-32;F=-44-14*power;tilt=-6*w}
 if(ci===1){angle=angle*.9+22;Y-=power*7;tilt=w*5}
 if(ci===2){angle=(at([4,5,-10,9,12,6,5,4],i))+(a%3-1)*w*10;Y=-53-11*rise-(a===1?5*power:0);X=39+4*power;angle+=11;tilt=w*(a===3?13:6)}
 if(nin){B=-33+power*35;F=-32+power*9;tilt=13+10*w}
 if(bow){Y=-46-power*(a%2?7:13);X=25-(a>1?7:2)*power;angle=angle*.45+1;F=-29-18*power;tilt=(a%3-1)*w*9}
 }
 if(ci===2&&a<0){X=38;Y=-52;angle=14+q*3}
 if(ci===1){X+=7;Y+=1;if(a<0)angle+=32}
 if(nin&&a<0){angle=23+q*6;B-=6}
 if(bow&&a<0){X+=7;Y+=6}if(gun){angle=run?10+q*6:jump?-18+z:a>=0?at([-2,-3,-1,0,-15,-7,-2,-2],i)+[0,0,2,17,-22,-7,1,-20][a]*power:4+q*2;X=5+(run?2:0)-((i|0)===4?power*9:power*2);Y=-37-(run?3:0)-rise*5;B=X+21*cos(angle*rad);F=Y+21*sin(angle*rad)+4;tilt=run?11:jump?3:-power*(4+a)*1.5}
 if(a>0&&a<7){let vv=[0,1,-1,2,-2,3,-3][a];off+=power*vv;tilt+=vv*power*1.5;z+=power*vv;B+=vv*power*2;F-=vv*power*2; if(!gun&&ci!==2)Y+=vv*rise*2} if(ci===1&&a>=0) {X+=power*5; Y+=power*6} if(ci===2&&a>=0)angle-=power*5; if(blade&&a===6){angle=at([-16,-38,-73,-9,0,-4,-6,-12],i);Y+=power*9}let body='',rear='',limbs='',front='',s=run?1:jump?.7:power*.6,legs=[]
 for(let l of [-1,1]){
 let lx=l*14,ly=0,rot=0,knee=lx+3;
 if(run){let phase=v+(l<0?pi:0);lx=cos(phase)*23;ly=-max(0,-sin(phase))*19;rot=sin(phase)<0?max(0,10-lx)*1.5:-lx*.38;knee=lx*.5+max(0,-sin(phase))*24+6; if(ly===0)ly=-abs(rot)*.145}
 if(jump){let t=at([0,.4,.85,1,.75,.4,0,0],i);ly=-t*(l<0?10:14);lx+=l*8*t;rot=(l<0?39:-16)*t;knee=lx+16*t}
 if(a>=0){lx+=l*(power*(a%2?10:6)+rise*2);knee=lx+power*10}
 legs.push(boot(l*8+off,-24+z,lx,ly,knee,rot,l<0))
 }
 let hx=off+sin(tilt*rad)*43,hy=-90+z+(nin?3:0);
 let scarf=(gun||nin)?g(off,-50+z,p('M0 -3C-20 -17 -42 4 -62 -6Q-68 -4 -63 4Q-58 9 -48 9Q-54 15 -50 20Q-28 22 0 6Z',R,ink,2.4)+p('M-58 1Q-40 7 -16 -3Q-36 11 -58 1Z','#ff8180')+star(-47,6,4,gold),run?8+q*9:q*9):'';
 let arm1=sleeve(-11,-46,B,F,true,q),arm2=sleeve(9,-46,X,Y,false,q);
 let aft=arm1+(nin?g(B,F,weapon(q,0,true),155-54*power-q*17,.89):'')+hand(B,F)
 let held=g(X,Y,weapon(q,s),angle,blade?.94:1)
 let chest=g(0,-29, g(0,29,torso(q,s)),tilt);
 body=scarf+legs.join('')+g(off,z,chest+(gun?'':aft)+arm2);
 body+=g(hx,hy,head(q,s,((idle&&(i|0)===6)||(jump&&(i|0)===6)||(gun&&power>.9)),a>=0&&i>=2&&i<=5),tilt*.52+q*1.5)
 if(gun||nin)body+=g(off,z,p('M-17 -57Q-5 -53 14 -56L16 -48Q0 -42 -17 -49Z',R,ink,2)+p('M-11 -52L6 -49L13 -52',null,'#ff8580',1.6))
 return g(96,166,body+g(off,z,(gun?aft:'')+held+hand(X,Y)))
}
function emote(x,y,s,e,blink,angry){
 const happy=p('M-7 2Q-1 -7 7 2',null,ink,3), shut=p('M-7 0Q0 5 7 0',null,ink,2.6)
 let z=eye(0,0,1,blink,angry)
 if(e===1)z=happy
 if(e===2)z=s===1?happy:z
 if(e===3)z=eye(0,0,1,false,true)+line(-7,-12,6,-7,ink,2)
 if(e===4)z=o(0,0,7,9,white,ink,1.5)+o(1,1,2.6,3.4,ink)
 if(e===5)z=shut+o(1,6,6.9,2.5,'#6edbff',ink,1)+p('M-5 6Q-8 16 -5 19Q-2 15 -2 7Z','#7ad8ff')
 if(e===6)z=shut
 if(e===7)z=p('M0 8C-19 -4 -6 -13 0 -6C7 -15 17 -4 0 8Z','#ff3568',ink,1.5)+o(-4,-4,2,2,white)
 if(e===8)z=star(0,0,11,gold,ink)+star(0,0,5,white)
 if(e===9)z=p('M0 0Q-4 -3 -3 2Q2 7 5 0Q6 -8 -3 -7Q-12 -4 -6 6Q0 12 7 6',null,ink,2.4)
 if(e===10)z=line(-6,0,6,0,ink,2.5)+line(-3,0,-3,6,ink,2)
 if(e===11)z=p('M-6 -4L6 0L-6 5',null,ink,3)
 if(e===12)z=happy+o(-1,7,7,3,'#fa766e')
 if(e===13)z=eye(0,0,1,false,true)+o(-2,4,3,2,white)
 if(e===14)z=shut+line(-5,-8,4,-12,ink,1.8)
 if(e===15)z=line(-5,-5,5,5,ink,3)+line(5,-5,-5,5,ink,3)
 return g(x,y,z,0,(s!==1&&[11,3,14].includes(e)?-1:1)*s,1)
}
function mouth(e){
 if([4,9,15].includes(e))return o(16,18,3.5,4.8,'#86373e',ink,1.3)
 if([1,8,7,12].includes(e))return p('M9 16Q16 18 23 15Q21 25 16 25Q10 24 9 16Z','#ff6976',ink,1.4)+line(12,18,20,18,white,2.5)
 if([3,5,11].includes(e))return p('M10 21Q17 10 23 20L20 23L11 23Z',white,ink,1.5)
 if(e===10||e===14)return line(13,20,20,19,ink,1.4)
 if(e===6)return o(16,18,2,2,honey)
 return p('M11 18Q16 22 22 17',null,ink,1.6)
}
function backhead(q){
 let s=o(0,-3,34,34,ci===2?skin:H,ink,2.6)+o(-30,10,7,10,skin,ink)+o(30,10,7,10,skin,ink)
 if(ci!==2)s+=p('M-34 -8Q-42 18 -27 27L-25 22L-12 32L-8 26L5 31L9 26L25 29L25 23L33 28L34 -8Z',H,ink,2)+p('M-27 -12Q-9 -28 23 -15L16 -12L22 -10L8 -7L6 -12L-3 -7L-8 -11L-19 -6Z',L)
 else s+=o(-9,-24,11,4,'#fff0d6')
 if(ci===0||ci===3)s+=g(11,-3,pony(q,.1),-22)+gem(-8,-26,8,ci===3?gold:C)
 if(ci===1)s+=g(0,0,seq(2,j=>o(j?28:-28,-24,15,15,H,ink,2.3)+star(j?25:-25,-18,9,gold,ink))+p('M-20 -4L-29 51L-18 47L-18 56L5 51L3 57L30 50L20 -5Z',H,ink,1.9)+p('M-18 7L-18 33L-10 21L-6 31L2 10Z',L))
 if(ci===5)s+=seq(2,j=>o(j?27:-27,-29,11,12,milk,ink))+p('M-39 14Q-40 -40 0 -38Q42 -39 39 17L27 11L28 22L0 15L-27 22L-25 13Z',milk,ink)+p('M-31 -22L-12 -15L-35 -12ZM-9 -36L-1 -15L6 -36ZM31 -22L14 -15L36 -10Z')
 if(ci===4)s+=flower(24,-20,11,R)
 return s
}
function boot2(x,y,kx,ky,fx,fy,r,back,flip=false){
 const [X,Y,t]=reach(x,y,fx,fy,42);kx=x+(kx-x)*t;ky=y+(ky-y)*t
 const ax=X+9*sin(r*rad),ay=Y-10*cos(r*rad)
 return tube(x,y,(kx+(x+ax)/2)/2,(ky+(y+ay)/2)/2,ax,ay,8.8,6.2,legColor())+g(X,Y,shoe(back,flip),r)
}
function fist(x,y,r,open=false){
 const c=ci===3||ci===4?'#9a5d50':skin
 return g(x,y,(open?p('M-5 -3Q-4 -6 1 -6Q10 -7 10 -4Q10 -2 5 -2Q7 5 1 6Q-6 6 -5 -3Z',c,ink,1.9):o(0,0,6.5,6,c,ink,1.9)+p('M-1 -3Q4 -3 3 1',null,mix(c,'#c8503c',.45),1.1)),r)
}
function arm2(x,y,ex,ey,tx,ty,back,open=false){
 const [X,Y,t]=reach(x,y,tx,ty,37);ex=x+(ex-x)*t;ey=y+(ey-y)*t
 return fist(X,Y,Math.atan2(Y-ey,X-ex)/rad,open)+sleeve(x,y,X,Y,back,0,(ex+(x+X)/2)/2,(ey+(y+Y)/2)/2)
}
function art(n,m,i){
 palette(n)
 if(m==='attack'||m==='cast'||m.startsWith('A'))return armed(n,m,i)
 let face=m==='expressions',e=face?i:0,q=sin(i*pi/4),k=cos(i*pi/4),h=0,y=-32,bend=0,neck=0,bob=q*1.7,run=m==='run',walk=m==='walk',climb=m==='climb',back=m==='backRun'||climb,air=m==='jump',gesture=m==='gesture',swing=0
 let far=[20,-49,27,-35],near=[-24,-43,-24,-30],l=[-13,-17,-16,0,0],r=[17,-19,16,0,0],rear=false,open=false
 let w=at([0,.15,.72,1,.95,.56,.25,0],i),v=at([0,.52,1,.14,0,0,0,0],i),pr=at([0,.22,.47,.71,.91,1,1,1],i)
 if(m==='prone'||m==='rise'||m==='fall'){
 let u=m==='prone'?1:m==='rise'?at([1,1,.8,.57,.36,.18,.06,0],i):pr
 h=4*u;y+=u*14;bend=80*u;neck=-64*u;bob=q;near=[2+10*u,-42+26*u,-22+46*u,-33+27*u];far=[22+20*u,-43+23*u,28+44*u,-34+26*u]
 l=[-15-22*u,-17+7*u,-16-43*u,-10*u,-75*u];r=[17-37*u,-18+5*u,16-64*u,-17*u,-60*u];e=u>.55?6:11
 if(m==='rise'&&i===7)e=0
 }
 if(m==='sit'){h=-5;y=-14;bob=q;neck=5;r=[18,-11,42,-4,-36];l=[4,-16,20,-5,-29];near=[-23,-26,-31,-8];far=[22,-26,27,-13]}
 if(m==='crouch'){h=-3;y=-21+q;bend=28;neck=4;far=[28,-27,35,-10];near=[-13,-21,2,-10];r=[24,-24,24,0,0];l=[-23,-12,-32,0,0];e=13}
 if(gesture){let u=at([0,.4,.84,1,1,1,.78,.12],i);far=[26,-48,31+16*u,-34-25*u];near=[-22,-38,-20+20*u,-32-12*u];open=true;bend=7*u;e=u>.6?2:0}
 if(m==='guard'){let u=.91+q*.06;h=1;y+=5;bend=10;far=[23,-43,34,-58*u];near=[-13,-36,5,-55*u];l=[-20,-20,-28,0,0];r=[25,-20,24,0,0];e=13}
 if(run||walk||m==='backRun'){
 const fast=!walk,reach=fast?29:17;h=fast?4:0;y=-32-(fast?6:2)*abs(k);bend=back?0:fast?22:6;neck=fast?-4:0;swing=fast?1:.32;bob=sin(i*pi/2)*1.4
 function leg(sign){let foot=sign*k,raise=max(0,-sign*q),tx=foot*reach-raise*(fast?14:3),lift=raise*(fast?22:10),ank=raise*(fast?66:27)-foot*13
 return [foot*16+raise*(fast?23:11)+h,-17-lift*.71,tx,-lift-abs(ank)*.16,ank]}
 l=leg(-1);r=leg(1)
 if(back){l[2]-=8;r[2]+=8;l[0]-=8;r[0]+=8;near=[-26,-49,-24,-42+17*k];far=[26,-49,24,-42-17*k]}
 else{let sn=fast?1:.66;near=[-8-21*k*sn,-37-abs(k)*9,5-31*k*sn,-32+15*k*sn-(fast?9:0)];far=[15+18*k*sn,-40-abs(k)*5,20+21*k*sn,-33-14*k*sn-(fast?6:0)]}
 }
 if(climb){h=q*4;bob=2*k;far=[34,-69-11*q,38,-78-17*q];near=[-35,-69+11*q,-38,-78+17*q];l=[-20,-25-11*q,-14,-12-11*q,0];r=[20,-25+11*q,14,-12+11*q,0]}
 if(air){let t=at([0,.45,.93,1,1,.72,.23,0],i);y+=at([8,-3,-6.5,-7,-7,-5,6,2],i);bend=13-14*t;bob=0;neck=at([4,-5,-6,-3,0,6,10,1],i);swing=.8*t
 far=[24,-49,26+13*t,-33-33*t];near=[-26,-39,-24-17*t,-31-16*t];r=[15+13*t,-16-20*t,15+16*t,-24*t,-28*t];l=[-16+8*t,-17-6*t,-16-14*t,-16*t,62*t];e=(i|0)===3?1:(i|0)===6?11:0}
 if(['jab','cross','uppercut','kick','airKick','spin'].includes(m)){
 let j=m==='jab',upper=m==='uppercut',kick=['kick','airKick','spin'].includes(m),leap=m==='airKick',spin=m==='spin'
 if(spin){w=at([0,.16,.49,.78,1,.79,.31,0],i);back=i===2||i===3;rear=i===2}
 h=(j?11:15)*w-6*v;y+=v*5+(kick?-4:4)*w;bob=0;bend=(kick?-15:upper?12:26)*w-10*v;neck=(kick?14:-6)*w;swing=w;e=w>.44?3:13
 l=[-19+9*w,-18-4*w,-21-10*w,-3*w,10*w];r=[21+13*w,-19-7*w,21+9*w,0,0]
 near=[-18-7*w,-43,5-17*w,-56+15*w];far=[19,-42,26,-55]
 if(!kick){
 let arm=[20+22*w-7*v,-42-(upper?18:-4)*w,24+46*w-9*v,-48+(upper?-38:9)*w+v*10]
 if(j)far=arm;else{far=[25,-40,27-5*w,-51+12*w];near=arm}
 if(upper){arm[2]-=13*w;y-=5*w;neck=-4;arm[0]-=1}
 }else{
 let z=leap?sin(i*pi/7):0,raised=spin?1.1:1
 y-=12*z;near=[-21,-39,-29-13*w,-31-26*w];far=[26,-43,29+7*w,-46-17*w]
 l=[-12+15*w,-18-18*z,-17+12*w-19*z,-20*z,64*z]
 r=[13+25*w,-18-31*w-10*v-18*z,13+54*w-2*v,-4-42*w*raised-14*z-8*v,12*v+84*w]
 if(spin&&i===2){r=[19,-23,25,-23,23];l=[-22,-18,-21,-1,0]}
 }
 }
 if(m==='hit'){let u=at([0,.71,1,.8,.64,.32,.15,0],i);h=-12*u;bend=-19*u;neck=-6*u;far=[17,-44,35,-44-13*u];near=[-19,-44,-30,-32-8*u];e=u>.4?11:0;r[2]+=12*u}
 const lying=['prone','rise','fall'].includes(m),sitting=m==='sit'
 let topX=h+sin(bend*rad)*31,topY=y-30*cos(bend*rad)+bob
 let hx=h+sin(bend*rad)*54,hy=y-57*cos(bend*rad)+bob
 if(lying){hy=min(-33,hy)+q*1.4;hx=h+42*sin(bend*rad);neck=-bend*.49}
 if(!lying&&[0,1,3].includes(ci))hx=max(-8,hx);if(m==="kick"||m==="airKick")swing*=.68;let a=arm2(topX-10,topY+6,...near,false),b=arm2(topX+9,topY+5,...far,true,open)
 let limbs=boot2(h-6,y,...l,true,back)+boot2(h+7,y,...r,false)
 let form=g(h,y,g(0,30,torso(q,swing,lying||sitting)),bend,1,lying?.82:1)
 if(back)form+=g(h,y-10,p('M-14 -16H14L13 9H-13Z',D,ink)+gem(0,-5,8,R))
 let headArt=g(hx,hy,back?backhead(q):head(q,lying?1:swing,(m==='idle'&&(i|0)===6)||m==='prone',false,e),bend*.62+neck+q*1.6,lying?.89:1)
 let scarf=(ci===3||ci===4)&&!lying?g(topX,topY,p('M0 -3Q-22 -14 -56 -6Q-64 -2 -56 4Q-52 6 -46 6Q-54 12 -50 17Q-28 16 0 6Z',R,ink)+star(-33,6,5,gold),q*8+swing*7):''
 let cloth=ci===3||ci===4?g(topX,topY+4,p('M-17 0Q2 6 16 -3V6Q6 13 -16 8Z',R,ink,1.6),bend*.45):''
 let body=scarf+b+limbs+form+headArt+cloth+a
 if(m==='jab'||gesture||m==='guard')body=scarf+limbs+form+headArt+cloth+b+a
 if(back)body=scarf+limbs+form+headArt+b+a
 if(m==='kick'||m==='airKick'||m==='spin'&&!back)body=scarf+b+boot2(h-6,y,...l,true)+boot2(h+5,y-2,...r,false)+form+headArt+cloth+a
 if(lying||sitting)body=limbs+form+headArt+b+a
 return g(96,166,body,0,rear?-1:1,1)
}
module.exports={at,unify,mix,dark,tube,art,svg,p,o,g,line,op,star,gem,seq,flower,ink,gold,pale,white,milk}
