// Everything here is a line of ink. Tone is only ever how thick the line is.
export const W=2400,H=1350;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k;export{clamp,mix};
export function sheet(c){c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);g.lineCap='butt';g.lineJoin='round';return g}
// a line that swells: pts [x,y,width]
export function swell(g,pts){let run=[];const out=()=>{if(run.length>1){const L=[],R=[];for(let i=0;i<run.length;i++){const a=run[Math.max(0,i-1)],b=run[Math.min(run.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,h=run[i][2]/2,nx=-dy/l*h,ny=dx/l*h;L.push([run[i][0]+nx,run[i][1]+ny]);R.push([run[i][0]-nx,run[i][1]-ny])}g.beginPath();L.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));R.reverse().forEach(p=>g.lineTo(...p));g.closePath();g.fill()}run=[]};for(const p of pts){if(p[2]<.22)out();else run.push(p)}out()}
// a picture in parallel lines. tone(x,y): 0 paper to 1 solid, in its own box; at: canvas matrix already set
export function hatch(g,x0,y0,x1,y1,pitch,ang,tone,{wave=0,long=60,step=3,most=.86}={}){const cx=(x0+x1)/2,cy=(y0+y1)/2,R=Math.hypot(x1-x0,y1-y0)/2,c=Math.cos(ang),s=Math.sin(ang);for(let v=-R;v<=R;v+=pitch){const pts=[];for(let u=-R;u<=R;u+=step){const w=v+wave*Math.sin(u/long),x=cx+u*c-w*s,y=cy+u*s+w*c;pts.push([x,y,x<x0||x>x1||y<y0||y>y1?0:clamp(tone(x,y))*pitch*most])}swell(g,pts)}}
export async function picture(src,n){const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,n,n);const d=g.getImageData(0,0,n,n).data;return(u,v)=>{const x=Math.round(u*(n-1)),y=Math.round(v*(n-1));return x<0||y<0||x>=n||y>=n?1:d[(y*n+x)*4]/255}}
// the struck coin, in lines. drawn at radius r about 0,0
export function coin(g,lum,r,pitch){hatch(g,-r,-r,r,r,pitch,-.32,(x,y)=>Math.hypot(x,y)>r*.995?0:Math.pow(1-lum(.5+x/r/2,.5+y/r/2),1.05)*1.12-.03,{wave:pitch*.5,long:r*.22,step:Math.max(1.2,r/260)});hatch(g,-r,-r,r,r,pitch*1.1,1.15,(x,y)=>Math.hypot(x,y)>r*.995?0:Math.max(0,(1-lum(.5+x/r/2,.5+y/r/2))-.62)*1.5,{step:Math.max(1.2,r/260)});g.lineWidth=r*.008+.6;g.beginPath();g.arc(0,0,r*.997,0,7);g.stroke()}
// lathe work: many turns of one curve, each a little on from the last
// bands: [middle, reach, waves round, lines]; every line is the same curve, moved on by an equal share of a wave
export function rosette(g,x,y,bands,wid=1){g.lineWidth=wid;for(const[R,amp,p,n]of bands)for(let k=0;k<n;k++){g.beginPath();for(let i=0;i<=1440;i++){const a=i/1440*Math.PI*2,f=k/n*Math.PI*2,q=R+amp*(.78*Math.sin(p*a+f)+.22*Math.sin(p*2*a-f*2));i?g.lineTo(x+q*Math.cos(a),y+q*Math.sin(a)):g.moveTo(x+q*Math.cos(a),y+q*Math.sin(a))}g.stroke()}}
// woven border
export function weave(g,x,y,w,h,amp,wave,n=5){const per=2*(w+h),N=Math.round(per/wave),pt=(d)=>{d=(d+per)%per;if(d<w)return[x+d,y,0,1];d-=w;if(d<h)return[x+w,y+d,-1,0];d-=h;if(d<w)return[x+w-d,y+h,0,-1];d-=w;return[x,y+h-d,1,0]};for(let k=0;k<n;k++){g.beginPath();for(let i=0;i<=per;i+=2){const[a,b,nx,ny]=pt(i),o=amp*Math.sin(i/per*N*Math.PI*2+k/n*Math.PI*2);i?g.lineTo(a+nx*o,b+ny*o):g.moveTo(a+nx*o,b+ny*o)}g.stroke()}}
// the ribbon. E: its two edges; cuts: where its ridges are, 0..1; dark(ridge share p, along u, across a) 0..1
export function ribbon(g,E,cuts,{from=0,to=1,fine=4.6,rim=.055,ink='#a50d28',paper='#f6ecdb',per=1}={}){const n=E.length-1,i0=Math.round(from*n),i1=Math.round(to*n),at=(i,a)=>[mix(E[i][0],E[i][2],a),mix(E[i][1],E[i][3],a)];
 g.fillStyle=paper;g.beginPath();for(let i=i0;i<=i1;i++){const p=at(i,0);i===i0?g.moveTo(...p):g.lineTo(...p)}for(let i=i1;i>=i0;i--)g.lineTo(...at(i,1));g.fill();g.fillStyle=ink;
 const wide=(i)=>Math.hypot(E[i][2]-E[i][0],E[i][3]-E[i][1]);const maxW=Math.min(900,Math.max(...E.map((_,j)=>wide(j))));let line=0;
 for(let r=0;r<cuts.length-1;r++){const a0=rim+(1-2*rim)*cuts[r],a1=rim+(1-2*rim)*cuts[r+1],m=Math.max(1,Math.round((a1-a0)*Math.min(maxW,900)/fine));const broad=(a1-a0)*(cuts.length-1);
  for(let k=0;k<m;k++){const p=(k+.5)/m,a=mix(a0,a1,p),pts=[];for(let i=i0;i<=i1;i++){const u=i/n,gap=(a1-a0)*wide(i)/m;const bend=.5+.5*Math.sin(a*3.2+u*11.5-1.1),round=m>1?1-Math.sqrt(Math.max(0,1-(p*1.75-.62)**2)):.5;let d=(m>1?.10+.95*round:.55)+.36*(1-bend)-.12;if(broad<.75)d+=.18;
     // too close to print apart: every other line dies away, and its neighbour takes up its ink
     const lev=Math.max(0,Math.log2(3.1/gap)),lo=Math.floor(lev),f=lev-lo;let v=line%(1<<lo)?0:(line%(1<<(lo+1))?1-f:1+f);v*=1<<lo;const q=at(i,a);pts.push([q[0],q[1],v*gap*clamp(d*(1-.22*Math.min(1,lev/2)),.05,.84)])}swell(g,pts);line++}
  // the groove between two ridges
  const pts=[];for(let i=i0;i<=i1;i++){const q=at(i,a0),v=wide(i)/maxW;pts.push([q[0],q[1],2.3*clamp((v-.12)*1.6)])}swell(g,pts)}
 for(const a of[0,rim,1-rim,1]){const pts=[];for(let i=i0;i<=i1;i++){const q=at(i,a);pts.push([q[0],q[1],.8+2.4*wide(i)/maxW])}swell(g,pts)}
 // cross lines where it turns from the light
 for(let i=i0;i<=i1;i++){const u=i/n;const sub=3;for(let j=0;j<sub;j++){if(i===i1)break;const f=j/sub,p=[];for(let k=0;k<=80;k++){const a=k/80,A=at(i,a),B=at(i+1,a),bend=.5+.5*Math.sin(a*3.2+(u+f/n)*11.5-1.1);p.push([mix(A[0],B[0],f),mix(A[1],B[1],f),Math.max(0,.34-bend)*3.4*Math.min(1,wide(i)/220)])}swell(g,p)}}}
export function arcText(g,E,a,text,i0,size){g.font=`500 ${size}px GS`;let i=i0,k=0;const n=E.length-1,P=(i)=>[mix(E[i][0],E[i][2],a),mix(E[i][1],E[i][3],a)];let d=0,p=P(i);while(i<n-1){const ch=text[k++%text.length],w=g.measureText(ch).width+size*.04;let q=P(i+1),l=Math.hypot(q[0]-p[0],q[1]-p[1]);const ang=Math.atan2(q[1]-p[1],q[0]-p[0]);const x=p[0]+(q[0]-p[0])*(d/l),y=p[1]+(q[1]-p[1])*(d/l);g.save();g.translate(x,y);g.rotate(ang);g.fillText(ch,0,size*.35);g.restore();d+=w;while(i<n-1){q=P(i+1);l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<l)break;d-=l;i++;p=q}}}
