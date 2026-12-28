// Convert the supplied logo to colored vector contours for the canvas pass.
// Requires ffmpeg. The generated file is included in the project.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'), N=384, stride=N+1;
const rgba=execFileSync('ffmpeg',['-v','error','-i',path.join(root,'assets/logo.png'),'-vf','scale='+N+':'+N+':flags=lanczos','-f','rawvideo','-pix_fmt','rgba','pipe:1'],{maxBuffer:8e6});
const hist=new Map();
for(let i=0;i<rgba.length;i+=4){
 if(rgba[i+3]<40)continue;
 const k=(rgba[i]>>3)*1024+(rgba[i+1]>>3)*32+(rgba[i+2]>>3);
 hist.set(k,(hist.get(k)||0)+1);
}
const points=[...hist].map(([k,w])=>({rgb:[((k>>10)&31)*8+4,((k>>5)&31)*8+4,(k&31)*8+4],w}));
let boxes=[points];
function spread(b){return [0,1,2].map(c=>Math.max(...b.map(p=>p.rgb[c]))-Math.min(...b.map(p=>p.rgb[c])));}
while(boxes.length<80){
 let bi=-1,score=-1,axis=0;
 boxes.forEach((b,i)=>{if(b.length<2)return;const s=spread(b),m=Math.max(...s),v=m*Math.sqrt(b.reduce((a,p)=>a+p.w,0));if(v>score){score=v;bi=i;axis=s.indexOf(m);}});
 if(bi<0)break;
 const b=boxes.splice(bi,1)[0].sort((a,c)=>a.rgb[axis]-c.rgb[axis]);
 const half=b.reduce((a,p)=>a+p.w,0)/2;let sum=0,j=0;
 while(j<b.length-1&&sum<half){sum+=b[j].w;j++;}
 boxes.push(b.slice(0,j),b.slice(j));
}
const palette=boxes.map(b=>{const w=b.reduce((a,p)=>a+p.w,0);return [0,1,2].map(c=>Math.round(b.reduce((a,p)=>a+p.rgb[c]*p.w,0)/w));});
const cache=new Map(),grid=new Int16Array(N*N);grid.fill(-1);
for(let i=0;i<grid.length;i++){
 const p=i*4,a=rgba[p+3];if(a<40)continue;
 const k=(rgba[p]>>3)*1024+(rgba[p+1]>>3)*32+(rgba[p+2]>>3);
 if(!cache.has(k)){
  const rgb=[((k>>10)&31)*8+4,((k>>5)&31)*8+4,(k&31)*8+4];let best=0,d=Infinity;
  palette.forEach((c,j)=>{const v=c.reduce((s,x,t)=>s+(x-rgb[t])**2,0);if(v<d){d=v;best=j;}});cache.set(k,best);
 }
 grid[i]=cache.get(k)*3+(a<115?0:a<210?1:2);
}
const edges=Array.from({length:palette.length*3},()=>new Map());
function edge(c,x,y,xx,yy){const m=edges[c],a=y*stride+x,b=yy*stride+xx;if(!m.has(a))m.set(a,[]);m.get(a).push(b);}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const i=y*N+x,c=grid[i];if(c<0)continue;
 if(y===0||grid[i-N]!==c)edge(c,x,y,x+1,y);
 if(x===N-1||grid[i+1]!==c)edge(c,x+1,y,x+1,y+1);
 if(y===N-1||grid[i+N]!==c)edge(c,x+1,y+1,x,y+1);
 if(x===0||grid[i-1]!==c)edge(c,x,y+1,x,y);
}
const xy=v=>[v%stride,Math.floor(v/stride)];
function dir(a,b){return b-a===1?0:b-a===stride?1:b-a===-1?2:3;}
function simplify(p,eps){
 if(p.length<3)return p;
 const a=p[0],b=p[p.length-1],dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
 let max=0,idx=0;
 for(let i=1;i<p.length-1;i++){const t=den?Math.max(0,Math.min(1,((p[i][0]-a[0])*dx+(p[i][1]-a[1])*dy)/den)):0;
  const d=Math.hypot(p[i][0]-a[0]-t*dx,p[i][1]-a[1]-t*dy);if(d>max){max=d;idx=i;}}
 if(max<=eps)return [a,b];
 return [...simplify(p.slice(0,idx+1),eps).slice(0,-1),...simplify(p.slice(idx),eps)];
}
const result=[];
edges.forEach((m,c)=>{
 let d='';
 while(m.size){
  const first=m.keys().next().value;let cur=first,prev=-1;const loop=[xy(first)];
  do{
   const choices=m.get(cur);if(!choices?.length)break;
   let j=0;if(prev>=0){const old=dir(prev,cur),order=[(old+1)%4,old,(old+3)%4,(old+2)%4];j=choices.reduce((best,v,k)=>order.indexOf(dir(cur,v))<order.indexOf(dir(cur,choices[best]))?k:best,0);}
   const next=choices.splice(j,1)[0];if(!choices.length)m.delete(cur);
   prev=cur;cur=next;loop.push(xy(cur));
  }while(cur!==first);
  if(loop.length<5||cur!==first)continue;
  let far=1;for(let i=2;i<loop.length-1;i++)if(Math.hypot(loop[i][0]-loop[0][0],loop[i][1]-loop[0][1])>Math.hypot(loop[far][0]-loop[0][0],loop[far][1]-loop[0][1]))far=i;
  const q=[...simplify(loop.slice(0,far+1),.65).slice(0,-1),...simplify(loop.slice(far),.65)];
  if(q.length>=4)d+='M'+q.slice(0,-1).map(p=>p.join(',')).join('L')+'Z';
 }
 if(d){const rgb=palette[Math.floor(c/3)],alpha=[.33,.67,1][c%3];result.push(['rgba('+rgb.join(',')+','+alpha+')',d]);}
});
fs.writeFileSync(path.join(root,'logo-paths.js'),'// Generated from assets/logo.png by tools/trace-logo.cjs\nconst LOGO_PATHS = '+JSON.stringify(result)+';\n');
console.log('Wrote '+result.length+' vector layers');
