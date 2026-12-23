// Draw a generative particle field in logical pixels, with a faceted glass shield.
export function paint(canvas){
 const c=canvas.getContext('2d'), W=1000,H=275;
 canvas.width=W*2;canvas.height=H*2;c.scale(2,2);
 const glow=(x,y,r,rgb,alpha)=>{let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
 glow(667,145,280,'0,101,255',.32);glow(674,145,155,'5,223,252',.23);
 let seed=1948;const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
 for(let i=0;i<420;i++){let x=rand()*W,y=rand()*H; c.fillStyle='rgba(96,205,255,'+rand()*.5+')'; c.fillRect(x,y,rand()*2,1.3)}
 for(let k=0;k<2;k++)for(let row=0;row<42;row++){
  let t=row/41;
  for(let j=0;j<245;j++){
   let x=j*4.2+row*.85, y=151+(t-.5)*106+Math.sin(x*.009+1.9*t+k*2.8)*42+Math.sin(x*.015-2*t+k)*26;
   let v=Math.pow(Math.sin(t*Math.PI),.7)*(.35+.55*Math.sin(x*.006-k*2)**2);
   c.fillStyle='rgba('+(k?'37,143,255':'34,225,255')+','+v+')';c.beginPath();c.arc(x,y,(k?.65:1.05)*(.4+v),0,7);c.fill()
  }
 }
 c.translate(666,130);c.rotate(.13);
 const shield=new Path2D('M0 -102 Q40 -77 88 -74 L86 -11 Q80 61 0 108 Q-80 61 -86 -11 L-88 -74 Q-40 -77 0 -102 Z');
 const grad=(x,y,a,b,stops)=>{let g=c.createLinearGradient(x,y,a,b);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g};
 c.shadowColor='#009aff';c.shadowBlur=48;
 for(let n=9;n>=0;n--){c.save();c.translate(n*.97,n*.62);c.fillStyle=grad(-80,-80,76,75,['#0476cc','#032975','#1377ee','#42dafa','#0934bd','#04a9ff']);c.fill(shield);c.restore();c.shadowBlur=0}
 c.fillStyle=grad(-65,-95,67,87,['#e4ffff','#5bd4ff','#127fff','#00cbff','#bbffff']);c.fill(shield);
 c.save();c.scale(.96,.96);c.fillStyle=grad(-85,-66,91,70,['#0c7edb','#0047b7','#09286b','#0056ed','#66eaff']);c.fill(shield);
 c.scale(.9,.9);c.lineWidth=2;c.strokeStyle='#9cefff';c.stroke(shield);c.clip(shield);
 c.fillStyle=grad(-81,-70,63,81,['#209dff','#0c57c6','#042863','#06236b']);c.fill(shield);
 c.fillStyle=grad(0,-80,80,90,['#75eaff55','#0097ff16','#087bffc0']);c.fillRect(0,-110,100,230);
 c.fillStyle=grad(-90,-85,83,-20,['#a1ffffaa','#90daff15']);c.fill(new Path2D('M-100 -115H100V-84L-90 29Z'));
 for(let y=-98;y<110;y+=5)for(let x=-85;x<85;x+=5){c.fillStyle='rgba(127,218,255,'+rand()*.2+')';c.fillRect(x,y,1,1)}
 c.restore();c.strokeStyle='#cbffff';c.lineWidth=1.5;c.stroke(shield);c.shadowColor='#3afcff';c.shadowBlur=23;c.strokeStyle='#e1ffff';c.lineCap='round';c.lineJoin='round';c.lineWidth=14;c.stroke(new Path2D('M-35 -2L-9 24L37 -28'));c.shadowBlur=0;
 glow(-77,-73,29,'130,255,255',.95);glow(48,66,18,'53,243,255',.8);
}
