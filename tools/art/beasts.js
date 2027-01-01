const fs=require('fs'),{at,p,o,g,line,op,tube,star,gem,seq,flower,ink,gold,pale,white,milk}=require('./heroes')
const roster=fs.readFileSync(__dirname+'/roster.txt','utf8').trim().split('\n').map(r=>{let [name,id,c,skill]=r.split('|');return {name,id,colors:c.split(' ').map(x=>'#'+x),skill}})
const {sin,cos,PI,abs,max,min}=Math
function beast(n,m,i){
 let {id,colors:[a,b,c]}=roster[n],has=(...k)=>k.includes(id)
 const bird=has('falcon','owl','gull','raven'),insect=has('moth','butterfly','bat'),water=has('koi','angler','puffer'),crust=has('cannon','hermit','crab'),bug=has('spider','woodspider','scorpion'),rock=has('golem','pillar','stump','mummy'),dragon=has('drake','wyrm'),pet=has('lion','fox','tiger','squirrel','mouse','jackal','mole','otter','ram','deer'),fly=bird||insect||water||has('jelly','lantern','drake','golem')
 const pair=fn=>fn(-1)+fn(1),pi=PI,q=sin(i*pi/4),k=cos(i*pi/4),move=m==='move',atk=m==='attack',dead=m==='defeat',hit=m==='hit',blink=m==='idle'&&(i|0)===6,
 u=atk?at([0,-.22,-.4,.82,1,.55,.17,0],i):0,pow=max(0,u),pain=hit?at([0,.5,1,.86,.55,.35,.1,0],i):0,d=dead?at([0,.15,.4,.66,.78,.89,.95,.99],i):0,flap=move?sin(i*pi/2):q,action=move?1:.26
 let under='',mid='',over='',face='',top='',base='',add='',s=n%7===0?1.025:1
 const h=fly?65:has('squid','cobra')?51:rock?45:has('clam','lotus','mushroom')?36:39
 const bob=fly?6*q:move?-6*abs(k):1.5*q
 const y=-h+bob-9*pow+6*pain,x=11*u-10*pain,turn=(fly?4:2)*q+10*u-14*pain
 const sh=(d,f=a,w=2.5)=>p(d,f,ink,w),ball=(x,y,r,f=a,ry=r)=>o(x,y,r,ry,f,ink,2.4),shine=(x,y,r=5)=>op(.65,o(x,y,r,r*.46,white)),jaw=()=>sh('M-1 7Q11 13 22 6Q19 22 9 21Q2 21 -1 7Z',ink)+p('M4 17Q9 12 16 16Q10 23 4 17Z','#ff8380')+p('M3 9L7 10L6 14ZM15 10L19 9L17 14Z',white)
 function leaf(X,Y,col,r,angle){return g(X,Y,sh('M0 0Q-23 -31 0 -44Q23 -20 0 0Z',col)+line(0,-4,0,-28,milk,1.8),angle,r)}
 function claw(X,Y,r,j){return g(X,Y,sh('M-9 9Q-24 -16 0 -24L-1 -10L13 -20Q22 -2 9 9Z',a)+p('M-8 4Q0 8 13 -5L7 7Z',b)+shine(-8,-12,4),r,j,1)}
 function crystal(X,Y,r,col,angle){return g(X,Y,sh('M-9 -5L-10 -25L0 -40L11 -24L8 -3Z',col)+p('M-7 -23L0 -36L-3 -17L-2 -9Z',white)+op(.44,p('M-3 -17L10 -23L6 -6L-2 -5Z',b)),angle,r)}
 function foot(j,ii=0){
 let step=sin(i*pi/4+j*pi/2+ii*pi),jump=move?min(0,cos(i*pi/4+j*pi/2+ii*pi))*10:0,X=j*18+ii*9+(move?step*11:0),Y=-6+jump
 let leg=line(j*14+x,y+15,X,Y,ink,14)+line(j*14+x,y+15,X,Y,b,11.5)
 return leg+ball(X,Y,11,rock?b:a,6)+line(X+3,Y-2,X+3,Y+3,ink,1.5)
 }
 let eyeY=-2,eyeX=7,eyeR=1,angry=pow>.5||has('raven','tiger','scorpion','jackal','falcon','cobra','golem','beetle','pillar','woodspider')
 function eye(j){
 let xx=eyeX+j*13
 let z=ball(0,0,6.1,ink,8.3)+o(0,4,4.7,3.5,c)+o(.8,0,3.4,5,ink)+o(-1.6,-3.8,2.4,2.3,white)+o(2.2,3.7,1.24,1.2,white)
 if(angry)z+=line(-7,-10,6,-6,ink,3)
 if(blink||pain>.4)z=p('M-6 -2L4 1L-6 4',null,ink,2.8)
 if(dead&&i>0)z=line(-4,-4,5,5,ink,2.9)+line(4,-4,-5,5,ink,2.9)
 return g(xx,eyeY,z,0,(j===1?-.88:1)*eyeR,eyeR)
 }
 function wings(j){
 let d0=has('bat')?sh('M0 2Q-12 -38 -52 -38L-55 4Q-39 -14 -32 5Q-21 -7 -13 12Z',b)+p('M-11 1Q-17 -23 -47 -33L-35 -3L-26 -11L-18 2Z',a):sh('M-3 12Q-37 22 -52 -9L-39 -9Q-56 -17 -57 -37Q-21 -28 0 -3Z',a)+p('M-6 9L-42 -5L-30 -7L-47 -25L-14 -9Z',b)+line(-40,-23,-16,-8,c,2.4)
 if(has('moth','butterfly'))d0=ball(-23,8,19,a,22)+sh(id==='butterfly'?'M0 8L-20 12Q-48 6 -52 -48Q-18 -44 0 -8Z':'M-1 11L-31 3Q-68 -56 -34 -53Q-1 -47 -1 11Z',a)+p('M-12 1L-35 -12L-42 -40L-25 -36Z',b)+gem(-30,-26,10,c)+o(-27,16,8,8,c,ink)+o(-14,-21,3,4,white)
 return g(j*(insect?12:18),3,d0,j*(-flap*27+28*u),-j*(insect?.94:.81),.91)
 }
 if(!fly&&!bug&&!crust&&!has('cobra','lotus','clam','squid'))base+=pair(j=>foot(j))
 if(pet||dragon){
 let tail=sh('M-20 16Q-44 16 -52 -7Q-67 -2 -60 15Q-50 36 -13 28Z',a)
 if(has('fox','squirrel'))tail=sh('M-15 20Q-55 45 -72 4Q-80 -32 -53 -47Q-62 -30 -35 -22Q-16 -14 -29 8Z',a)+p('M-53 -42Q-60 -22 -35 -19L-51 -14L-45 -9L-64 -14L-69 -4Q-75 -26 -53 -42Z',id==='fox'?milk:c)+p('M-65 -3Q-53 29 -35 14Q-42 33 -60 14Z',b)
 if(has('mouse','deer'))tail=p('M-15 17Q-58 44 -65 8Q-64 -14 -47 0Q-41 7 -50 11',null,ink,7)+p('M-15 17Q-58 44 -65 8Q-64 -14 -47 0Q-41 7 -50 11',null,c,3)
 if(has('mole'))tail=crystal(-23,12,.92,c,-51)
 under+=g(1,0,tail,q*8+pow*18)
 if(dragon)under+=g(-18,-8,wings(-1),-4,.72)
 under+=ball(-11,12,28,b,22)
 let pointed=has('fox','jackal','deer')||dragon
 under+=pair(j=>g(j*22,-23,pointed?sh('M-11 5L-6 -28Q17 -16 10 6Z',a)+p('M-5 0L-4 -19L6 -5Z',c):ball(0,-5,13,a)+o(0,-5,8,8,c),j*24,j,1))
 if(id==='lion')under+=seq(10,l=>ball(37*cos(l*pi/5),29*sin(l*pi/5),13,b))
 mid+=ball(2,0,34,a,29)+p('M-29 -3Q-19 6 -10 2Q4 -3 8 10Q16 -4 32 2Q34 24 6 28Q-19 29 -29 -3Z',milk)
 if(has('lion','tiger'))top+=p('M-16 -24L-9 -12L-24 -20ZM-6 -28L2 -15L8 -28ZM31 -11L19 -14L26 -19ZM-30 1L-15 6L-28 12Z',b)+gem(5,-22,9,c)
 if(id==='lion')top+=g(-30,-29,sh('M-4 21L-5 -22L1 -32L6 -22L4 21Z',milk)+line(-10,10,10,10,gold,5)+gem(0,10,6,a),-30)
 if(id==='squirrel')top+=g(-12,-23,sh('M-2 0L-20 -6L-12 -12L-22 -23L-6 -21L1 -34L8 -18L20 -25L15 -11L25 -9L3 1Z','#f34532')+line(0,3,2,-23,gold,2),q*8)
 if(id==='ram')top+=pair(j=>g(j*28,-20,ball(0,0,16,c)+p('M-10 1Q-6 -15 7 -7Q16 4 4 8Q-3 9 -1 0',null,b,3),0,j,1))
 if(id==='deer'||dragon)top+=pair(j=>g(j*17,-23,p('M0 4L6 -17L3 -29M6 -14L17 -21',null,ink,8)+p('M0 4L6 -17L3 -29M6 -14L17 -21',null,c,4),j*9,j,.94))+gem(2,-23,8,gold)
 if(id==='jackal')top+=sh('M-33 -8L-18 -25L16 -25L35 -13L28 -9L-10 -16Z',gold)+gem(3,-21,10,'#43ddd8')+seq(3,j=>line(-29,2+j*6,-20,8+j*6,c,3))
 if(id==='mole')top+=sh('M-37 -10Q-16 -52 24 -26L36 -12Z',gold)+crystal(-5,-12,.84,c,15)
 if(id==='otter')top+=o(-11,-17,8,4,milk)+g(-14,-29,ball(0,0,11,c)+shine(-2,-5,6),0,.85)
 if(id==='mouse')top+=sh('M-31 -13Q-6 -51 27 -22L33 -11Z',b)+pair(j=>ball(j*12,-20,11,gold)+o(j*12,-20,7,7,'#59c7ed',ink)+shine(j*12-2,-23,4))
 if(id==='drake')top+=g(0,-57,seq(4,l=>g(0,0,sh('M0 0L-9 -15L9 -19Z',l%2?gold:milk),l*90+i*28))+gem(0,0,4,c),q*9)
 if(id==='fox')top+=p('M-6 -24L4 -16L12 -24L3 -10Z',milk)+flower(-22,-26,8,gold)
 over+=ball(-23-pow*2,21+4*q,10,a,8)+ball(23+pow*20,18-pow*16,10,a,9)
 if(pow>.2)over+=seq(3,j=>line(24+pow*20+j*3,15-pow*16,29+pow*20+j*4,20-pow*16,white,1.8))
 }
 if(bird||insect){
 under+=pair(wings)
 if(bird)under+=pair(j=>g(j*10,23,sh('M-8 -3L-8 8L-2 4L2 10L8 3L4 -4Z',gold),-pow*56))
 if(insect)under+=pair(j=>g(j*11,-17,line(0,2,9,-23,ink,3)+ball(9,-23,4,c),j*q*8,j,1))+ball(0,16,15,b,21)
 mid+=ball(0,-2,insect?22:32,a,insect?20:31)
 if(bird)mid+=p('M-31 -7Q-9 -20 6 0Q21 -22 31 -9Q34 27 4 28Q-26 25 -31 -7Z',id==='raven'?b:milk)
 if(id==='owl')top+=pair(j=>o(6+j*13,-1,12,13,null,gold,2.4))+g(0,-33,o(0,0,39,10,null,gold,3)+star(-30,4,8,pale),-14+q*9)
 if(id==='gull')top+=sh('M-25 -22L-14 -38L7 -43L22 -24Z',milk)+line(-24,-23,23,-23,b,6)+star(4,-33,6,gold)
 if(id==='falcon')top+=sh('M-30 -19L-12 -16L-26 -40L9 -26L19 -34L14 -14Z',c)+sh('M-11 19Q-34 14 -58 31L-45 14L-70 8L-13 5Z','#25b479')
 if(id==='raven')top+=p('M-21 -34L-14 -49L9 -31L29 -38L17 -22Z',b,ink)+o(5,-23,8,8,c)+o(9,-25,7,7,b)+sh('M-20 22L-57 35L-51 21L-72 12L-24 10Z',c)
 if(id==='bat')top+=pair(j=>g(14*j,-14,sh('M-9 -3L6 -22L9 5Z',c),j*9,j,1))
 if(insect){eyeR=.82;eyeX=3;over+=gem(1,22,6,c)}
 }
 if(crust||bug){
 for(let j of [-1,1])for(let t=0;t<3;t++){
 let ht=move?9*sin(i*pi/2+t+j):q*2,ex=j*(37+t*9),ey=35+min(0,ht)-t*3,pts='M'+(18*j)+' 11L'+j*(30+9*t)+' '+(1+t*4+ht)+'L'+ex+' '+ey
 under+=tube(18*j,11,j*(33+9*t),t*4+ht-3,ex,ey,5.4,3.2,b)
 }
 if(id==='scorpion')under+=g(-22,7,p('M0 0Q-59 -28 0 -60',null,ink,11)+seq(6,t=>ball(-32*sin(t*.63),-t*11,10-t*.45,a))+sh('M0 -60Q19 -78 23 -48L11 -53L7 -46Z',c),pow*61+q*6)
 if(id==='cannon')under+=g(-5,-8,sh('M-21 15V-16H41V13Z',b)+line(-7,-10,37,-10,gold,4)+ball(42,0,11,ink,17)+o(43,0,6,13,'#211a36',gold,3)+star(55,0,15*pow,c),-31+q*2-pow*13)
 if(id==='hermit')under+=g(-18,-9,sh('M-20 -34H21L18 -23C55 0 28 41 -7 26Q-58 13 -20 -23Z',c)+line(-23,-36,23,-36,ink,9)+line(-23,-36,23,-36,gold,4)+p('M-31 -7L-26 -13L-17 -6L-10 -15',null,b,3),-26)
 if(bug&&id!=='scorpion')under+=ball(-22,-9,21,b)+seq(3,j=>o(-35+j*10,-16,3,4,c))
 mid+=ball(0,1,33,a,23)+p('M-26 11Q7 20 29 9Q13 32 -16 20Z',b)
 if(id==='crab')top+=seq(8,t=>g(-4,-19,sh('M-4 -10V-21H4V-10Z',gold),45*t))+ball(-4,-19,13,b)+gem(-4,-19,11,c)
 if(id==='woodspider')top+=seq(4,j=>leaf(-24+j*12,-16,a,.7,(j-1.5)*28+q*9))
 if(id==='spider')top+=g(-13,-24,ball(0,0,14,c)+ball(0,0,9,b)+ball(0,0,4,white)+line(-14,-3,-36,-14,gold,2),-20)
 if(crust||id==='scorpion')over+=pair(j=>claw(j*(36+pow*13),-2+4*q-12*pow,j*(27+pow*45),j))
 else over+=pair(j=>g(6+j*6,12,sh('M-4 -1L3 0L-1 8Z',white)))
 }
 if(water){
 under+=g(-26,0,sh('M0 -6Q-32 -32 -43 -28L-34 -1L-45 24Q-19 23 0 8Z',c)+p('M-13 -7L-34 -18L-22 -6L-31 -2Z',a),flap*20)
 if(id==='angler')under+=p('M0 -19Q5 -62 42 -40L43 -29',null,ink,5)+ball(43,-31+q*3,9,c)+shine(41,-33)
 if(id==='puffer')under+=seq(12,j=>g(0,0,sh('M-8 -24L0 -41L7 -23Z',c),30*j,1,1+pow*.27))
 if(id==='koi')under+=g(-8,-14,leaf(0,0,a,.68,-26)+leaf(0,0,gold,.53,-54))
 mid+=ball(0,0,34+pow*3,a,id==='puffer'?33:26)+p('M-29 7Q-3 22 32 4Q26 24 0 25Q-20 24 -29 7Z',id==='angler'?b:milk)
 over+=g(-19,8,sh('M0 -7L-20 -10Q-17 17 1 6Z',b)+line(-14,-6,-4,0,c,2),q*14)
 if(id==='koi')top+=o(-9,-15,8,6,milk)+o(16,-17,6,5,milk)+p('M13 12Q41 27 45 9M10 13Q23 25 7 35',null,gold,2)
 if(id==='angler')over+=seq(4,t=>g(-1+t*6,10,sh('M-3 0H3L0 6Z',white)))
 if(id==='puffer')top+=seq(5,t=>o(t*9-20,-15-5*sin(t*.8),2,2,b))
 }
 if(rock){
 if(id==='golem')under+=seq(3,j=>g(-17+j*16,29,sh('M-8 -3L9 0L0 15Z',b),q*18))
 mid+=sh('M-35 -4Q-34 -29 -10 -30Q4 -32 18 -29Q36 -26 35 -2Q36 22 20 29Q0 34 -19 29Q-36 22 -35 -4Z',a)+op(.5,p('M-33 2Q-22 20 6 21Q24 20 33 8Q30 24 18 28Q0 32 -18 27Q-32 20 -33 2Z',b))+op(.6,p('M-27 -14Q-22 -26 -6 -27Q-16 -22 -20 -12Q-24 -8 -27 -14Z',milk))
 if(id==='stump')top+=pair(j=>g(j*21,-19,sh('M-4 8L-9 -14L7 -12L5 11Z',a)+leaf(-1,-9,c,.78,25*q),j*38,j,1))+o(0,-24,26,7,c,ink)+o(0,-24,16,4,null,b,1.6)
 if(id==='mummy')top+=seq(4,j=>g(0,j<2?-25+j*9:20+(j-2)*8,sh('M-30 -5Q0 -1 30 -5Q32 0 28 4Q0 8 -28 4Q-32 0 -30 -5Z',j%2?a:milk,1.6),j%2?7:-9))+gem(3,-19,7,c)
 if(id==='pillar')top+=sh('M-23 -18L-24 -50L-8 -41L-4 -50L11 -39L21 -47L24 -18Z',a)+line(-28,-27,29,-27,b,8)+gem(2,-29,10,c)+line(12,-41,17,-33,gold,2)
 if(id==='golem')top+=seq(3,j=>crystal(-16+j*15,-19,.7+.24*(j%2),c,(j-1)*24))
 over+=pair(j=>g(j*(40+pow*9),8+flap*6*j-14*pow,sh('M-14 -2Q-13 -15 1 -16Q14 -15 14 0Q13 14 0 14Q-14 13 -14 -2Z',b)+line(-9,-4,8,-7,c,3),j*pow*46))
 }
 if(has('squid','jelly')){
 under+=seq(6,j=>{let x=-25+10*j,ex=x+8*cos(i*.78+j)+25*pow
 let d='M'+x+' 3q-9 14 1 23T'+ex+' '+(h-8-pow*18+q*3)
 return p(d,null,ink,11)+p(d,null,j%2?a:c,7)})
 mid+=sh('M-33 9Q-36 -33 1 -37Q38 -28 34 10Q25 18 13 11Q3 21 -5 13Q-25 21 -33 9Z',a)
 if(id==='squid')top+=sh('M-37 -17L-41 -38Q-18 -33 -13 -47Q4 -61 20 -44L41 -40L31 -20Z',b)+line(-31,-18,29,-21,gold,4)+star(2,-35,10,c)+o(9,11,6,6,c,ink)
 else top+=op(.79,p('M-26 -12Q-18 -31 0 -31L-7 -16Z',milk))+seq(5,j=>o(-21+j*10,-14-6*sin(j*.78),3,3,c))
 eyeY=-1
 }
 if(has('frog','turtle','cobra','beetle')){
 if(id==='turtle')under+=ball(-21,2,34,b,30)+seq(3,j=>crystal(-38+j*13,-14,.71,c,j*27-44))
 if(id==='cobra')under+=ball(-6,37,39,b,13)+ball(6,29,31,a,11)+ball(-1,-8,44,b,37)+pair(j=>gem(33*j,-18,9,c))
 if(id==='beetle')under+=ball(-17,-9,30,b,31)+line(-34,-29,-13,-22,gold,5)
 mid+=ball(3,1,30,a,24)+p('M-21 11Q9 4 28 8Q24 28 0 24Z',has('frog','turtle')?milk:c)
 if(id==='frog'){eyeY=-13;eyeR=1.12;mid+=pair(j=>ball(7+13*j,-14,12,a));top+=g(-16,-22,sh('M-6 0Q-14 -30 -4 -32Q7 -33 4 -18L13 -21L10 -7Z',b)+flower(-3,-28,7,c),q*15);if(pow>.1)over+=line(12,11,22+36*pow,6,'#ff7096',5)}
 if(id==='beetle')top+=sh('M-16 -18L-13 -48L-3 -34L3 -35L19 -54L15 -21L2 -13Z',a)+gem(1,-22,9,c)
 if(id==='turtle')top+=o(-16,-5,5,6,c)+o(-5,-16,3,3,c)
 if(id==='cobra')top+=gem(5,-20,8,c)+p('M9 10L25 18L32 14M25 18L28 24',null,'#ff3e63',3)
 }
 if(id==='lantern'){
 under+=g(0,30,line(0,0,0,25,ink,6)+line(0,0,0,25,c,4)+sh('M-3 14L-10 34L9 34L3 14Z',a),15*q)
 mid+=ball(0,0,31,a,34)+pair(j=>g(0,0,p('M-9 -33Q-26 -3 -9 28',null,b,3),0,j,1))
 top+=pair(j=>g(0,27*j,sh('M-20 -5H20L22 6H-22Z',b)+line(-18,-2,18,-2,gold,2)))+o(0,-39,10,9,null,gold,4)
 over+=pair(j=>g(j*41,1+q*6*j,sh('M0 11Q-13 6 -4 -9L4 -20Q5 -4 10 1Q12 9 0 11Z',a)+star(0,4,6,c),pow*48))
 }
 if(has('mushroom','lotus','clam')){
 if(id==='lotus')under+=seq(7,j=>leaf(0,3,j%2?a:'#ffdae6',1.04,(j-3)*25+q*6))+pair(j=>g(j*17,20,leaf(0,0,c,.86,66),0,j,1))
 if(id==='clam')under+=g(-4,2,seq(7,j=>leaf(0,10,a,1.12,(j-3)*20))+gem(2,-29,11,c),-19-26*pow)
 mid+=ball(0,3,27,milk,24)
 if(id==='mushroom')top+=g(0,-15,sh('M-42 -2Q-27 -44 4 -42Q34 -40 44 -2Q26 7 0 3Q-18 7 -42 -2Z',a)+p('M-38 -3L-20 -12Q1 -4 20 -12L39 -2Q0 7 -38 -3Z',b)+seq(4,j=>o(-26+j*17,-15-(j%2)*13,5+j,5,c,ink,1.3)),q*5+pow*14)
 else over+=sh('M-37 6Q-3 20 37 4Q30 41 0 33Q-35 36 -37 6Z',id==='lotus'?c:a)+seq(3,j=>line(-14+j*14,17,-8+j*9,28,milk,1.8))
 if(id==='clam')top+=o(5,-19,12,11,milk,ink)+shine(2,-23,6)
 eyeY=-1;eyeX=5
 }
 if(!mid)throw Error(id)
 face=pair(eye)+pair(j=>o(eyeX+j*18,eyeY+10,3.5,1.7,'#ff8876'))
 if(bird)face+=sh('M0 5L12 3L20 8L9 15Z',gold)
 else if(pet||dragon)face+=sh('M5 6L15 6L10 10Z',ink)+p('M4 12Q8 15 10 10Q12 15 17 11',null,ink,1.4)
 else face+=p('M4 8Q9 12 13 8',null,ink,1.7)
 if(pow>.6&&!bird)face+=jaw()
 if(!has('mummy','lantern','mushroom','frog'))face+=shine(-15,-12)
 const body=g(x,y,under+mid+top+face+over,turn)
 let art=base+body
 if(atk&&pow>0)art+=g(55+8*pow,-h-5,star(0,0,12*pow,c,ink)+star(0,0,6*pow,white),facing(i))
 if(hit&&pain>.1)art+=seq(3,l=>g((l-1)*26,-h-50+q*3,star(0,0,8*pain,gold,ink),l*55+i*19))
 if(dead){art=op(1-d,g(-9*d,0,art,-27*d,1-d*.33,1-d*.77))+seq(6,j=>g(52*d*sin(j*pi/3),-h+30*d*cos(j*pi/3)-d*14,star(0,0,(.08+sin(d*pi))*9,j%2?milk:c),j*14+i*9))}
 return g(96,166,art,0,s)
}
function facing(i){return i*24}
module.exports={beast,roster}
