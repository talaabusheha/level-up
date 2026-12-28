// Regenerate the printable QR and embedded canvas logo without dependencies.
// Usage: node tools/generate-assets.js https://your-real-domain.example
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '..');
const url = process.argv[2] || 'https://your-invite-link.vercel.app';
const bytes = Buffer.from(url, 'utf8');
if (bytes.length > 53) throw new Error('Use a URL of at most 53 UTF-8 bytes for this QR version.');
const bits = [];
function push(value, count) { for (let i=count-1;i>=0;i--) bits.push((value>>>i)&1); }
push(4,4); push(bytes.length,8); for (const b of bytes) push(b,8);
push(0, Math.min(4,440-bits.length)); while(bits.length%8) bits.push(0);
const data=[];
for(let i=0;i<bits.length;i+=8) data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
for(let i=0;data.length<55;i++) data.push(i%2 ? 0x11 : 0xec);
function mul(x,y) {
  let z=0;
  for(let i=7;i>=0;i--) { z=(z<<1)^((z>>>7)*0x11d); z^=((y>>>i)&1)*x; }
  return z;
}
const divisor=Array(15).fill(0); divisor[14]=1;
let rootValue=1;
for(let i=0;i<15;i++) {
  for(let j=0;j<15;j++) {
    divisor[j]=mul(divisor[j],rootValue);
    if(j+1<15) divisor[j]^=divisor[j+1];
  }
  rootValue=mul(rootValue,2);
}
const ecc=Array(15).fill(0);
for(const b of data) {
  const factor=b^ecc.shift(); ecc.push(0);
  for(let i=0;i<15;i++) ecc[i]^=mul(divisor[i],factor);
}
const n=29, matrix=Array.from({length:n},()=>Array(n).fill(false));
const fixed=Array.from({length:n},()=>Array(n).fill(false));
function set(x,y,value) { if(x>=0&&y>=0&&x<n&&y<n) {matrix[y][x]=!!value;fixed[y][x]=true;} }
for(let i=0;i<n;i++) {set(6,i,i%2===0);set(i,6,i%2===0);}
function finder(cx,cy) {
  for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++) {
    const d=Math.max(Math.abs(dx),Math.abs(dy)); set(cx+dx,cy+dy,d!==2&&d!==4);
  }
}
finder(3,3);finder(n-4,3);finder(3,n-4);
for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++)
  set(22+dx,22+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
const format=0x77c4; // Low error correction, mask 0.
const bit=i=>((format>>>i)&1)!==0;
for(let i=0;i<=5;i++) set(8,i,bit(i));
set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
for(let i=9;i<15;i++) set(14-i,8,bit(i));
for(let i=0;i<8;i++) set(n-1-i,8,bit(i));
for(let i=8;i<15;i++) set(8,n-15+i,bit(i));
set(8,n-8,true);
const stream=[...data,...ecc];let k=0;
for(let right=n-1;right>=1;right-=2) {
  if(right===6) right=5;
  for(let vert=0;vert<n;vert++) {
    const y=((right+1)&2)===0?n-1-vert:vert;
    for(let j=0;j<2;j++) {
      const x=right-j;if(fixed[y][x])continue;
      const b=k<stream.length*8 ? ((stream[k>>>3]>>>(7-(k&7)))&1)!==0 : false;
      matrix[y][x]=b!==((x+y)%2===0);k++;
    }
  }
}
if(k<stream.length*8) throw new Error('QR placement failed');
const scale=10, margin=4, size=(n+margin*2)*scale;
const raw=Buffer.alloc((size+1)*size,255);
for(let y=0;y<size;y++) {
  raw[y*(size+1)]=0;
  for(let x=0;x<size;x++) {
    const mx=Math.floor(x/scale)-margin,my=Math.floor(y/scale)-margin;
    if(mx>=0&&my>=0&&mx<n&&my<n&&matrix[my][mx]) raw[y*(size+1)+1+x]=0;
  }
}
const crcTable=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++) n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,body) {
  const t=Buffer.from(type), both=Buffer.concat([t,body]);let crc=0xffffffff;
  for(const b of both)crc=crcTable[(crc^b)&255]^(crc>>>8);
  const len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(body.length);sum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([len,both,sum]);
}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=0;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync(path.join(root,'assets','qr.png'),png);
console.log('Generated QR for '+url+'. Run tools/trace-logo.cjs if the logo changed.');
