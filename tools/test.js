// Logic and asset checks. Run under several TZ values to verify instant-based dates.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=fs.readFileSync(path.join(root,'main.js'),'utf8');
for(const file of ['styles.css','experience.css','main.js','logo-paths.js','assets/logo.png','assets/door.webp','assets/door-wide.webp','assets/qr.png','assets/og-image.png'])
  assert(fs.existsSync(path.join(root,file)),file);
for(const match of js.matchAll(/\$\('([^']+)'\)/g))
  assert(html.includes('id="'+match[1]+'"'),'Missing element '+match[1]);
assert(html.includes('width="1080" height="1920"'));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'Duplicate HTML/SVG IDs');
assert.equal((html.match(/class="neon-ring"/g)||[]).length,4);
assert(!html.includes('id="whatsapp"'));
for(const ref of html.matchAll(/url\(#([^)]*)\)/g)) assert(ids.includes(ref[1]),'Missing SVG reference '+ref[1]);
assert(!/<script[^>]+https?:/i.test(html));
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
assert(css.includes('prefers-reduced-motion')&&css.includes('--card-width:430px'));

function run(search, initial) {
  let now=initial,intervals=[],timeouts=[],blob,downloadName;
  const elements=new Map();
  class Element {
    constructor(id) {
      this.id=id;this.events={};this.style={};this.attrs={};this.children={};this.hidden=false;
      const classes=new Set();
      this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),
        contains:x=>classes.has(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)};
    }
    addEventListener(name,fn){this.events[name]=fn;}
    setAttribute(name,value){this.attrs[name]=value;}
    getAttribute(name){return this.attrs[name]||'false';}
    querySelector(s){return this.children[s]??=(s==='.clock'||s==='.state-banner'?null:new Element(s));}
    querySelectorAll(){return this.strong??=Array.from({length:5},(_,i)=>new Element(i));}
    prepend(){} focus(){} appendChild(){} remove(){}
    click(){if(this.id==='a')downloadName=this.download;else this.events.click?.();}
    set innerHTML(value){
      this._html=value;this.children['.clock']=value.includes('class="clock"')?{}:null;
      this.children['.state-banner']=value.includes('class="state-banner')?{}:null;
    }
    get innerHTML(){return this._html||'';}
  }
  const get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
  get('pass-canvas').getContext=()=>null;
  const body=new Element('body');
  const document={getElementById:get,body,querySelector:()=>new Element('emblem'),querySelectorAll:()=>[],createElement:()=>new Element('a')};
  for(const id of ['days','hours','minutes','seconds'])get(id).parentElement=new Element('ring');
  Element.prototype.offsetWidth=100;
  Element.prototype.prepend=function(){};
  Element.prototype.append=function(){};
  class FakeDate extends Date {static now(){return now;}}
  class Image {constructor(){this.complete=true;this.naturalWidth=512;}}
  const location={protocol:'https:',origin:'https://example.test',pathname:'/',search,hash:''};
  const window={location,matchMedia:()=>({matches:false})};
  const context={document,window,location,Date:FakeDate,Image,URLSearchParams,Blob,
    URL:{createObjectURL:b=>{blob=b;return 'blob:test';},revokeObjectURL(){}},
    localStorage:{getItem:()=>null,setItem(){}},navigator:{},
    performance:{now:()=>0},setInterval:fn=>{intervals.push(fn);return intervals.length;},
    clearInterval(){},clearTimeout(){},setTimeout:fn=>{timeouts.push(fn);},ImageData:undefined};
  vm.runInNewContext(js,context);
  return {get,body,intervals,timeouts,setNow:v=>now=v,blob:()=>blob,downloadName:()=>downloadName};
}
const start=Date.parse('2027-01-16T19:00:00Z'),end=Date.parse('2027-01-16T23:00:00Z');
let t=run('',start-1000);
assert.equal(t.get('countdown').hidden,false);
assert.equal(t.get('seconds').textContent,'01');
assert(t.get('google-calendar').href.includes('20270116T190000Z'));
assert(t.get('google-calendar').href.includes('20270116T230000Z'));
assert.equal(t.get('instagram').href,'https://www.instagram.com/shoplevelupbarber/');
t.setNow(start);t.intervals[0]();assert(t.get('event-banner').textContent.includes('LIVE NOW'));
t.setNow(end);t.intervals[0]();assert(t.get('event-banner').textContent.includes('Thanks for leveling up'));
assert(t.get('calendar-menu').hidden);
assert.equal(t.get('after-booking').hidden,false);
assert.equal(t.get('footer-booking').hidden,true);
for(const state of ['before','live','after']){
  const p=run('?preview='+state,start-1000);
  assert.equal(p.get('countdown').hidden,state!=='before');
  assert.equal(p.get('after-booking').hidden,state!=='after');
}
t=run('',start-1000);
assert.equal(t.get('door-screen').hidden,false);
t.get('open-door').click();while(t.timeouts.length)t.timeouts.shift()();assert.equal(t.get('door-screen').hidden,true);
t.get('ics-download').click();assert.equal(t.downloadName(),'Level-Up-Grand-Opening.ics');
t.blob().text().then(ics=>{
  assert(ics.includes('DTSTART:20270116T190000Z'));
  assert(ics.includes('DTEND:20270116T230000Z'));
  assert(ics.includes('TRIGGER:-P1D'));
  console.log('PASS: assets, time zones, three states, intro, door and calendar');
});
