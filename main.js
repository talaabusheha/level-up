/* Edit these values to customize the invitation. Dates include New York's
   UTC offset for this January event, so visitors in any time zone see the same instant. */
const EVENT_START = '2027-01-16T14:00:00-05:00';
const EVENT_END = '2027-01-16T18:00:00-05:00';
const ADDRESS = '311 3rd St N, Suite 106, Jacksonville Beach, FL 32250';
const MAPS_URL = 'https://maps.app.goo.gl/mcUVnGagWrHAFNqu8';
const BOOKSY_URL = 'https://levelupbarbershop87.booksy.com/a/';
const INSTAGRAM_URL = 'https://www.instagram.com/shoplevelupbarber/';
const SHOP_PHONE = '+19045686756';
const SITE_URL = 'https://your-invite-link.vercel.app';

(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const start = Date.parse(EVENT_START), end = Date.parse(EVENT_END);
  const placeholder = 'https://your-invite-link.vercel.app';
  const site = (SITE_URL === placeholder && /^https?:$/.test(location.protocol))
    ? location.origin + location.pathname : SITE_URL;
  const title = 'Level Up Barber Shop Grand Opening';
  const description = 'Live DJ & Music, Exclusive Hair Product Giveaways, Amazing Prizes, Exciting Surprises and Premium Barbering Experience. Everyone is invited!';
  const setLink = (id, url) => { $(id).href = url; };
  setLink('directions', MAPS_URL); setLink('address-link', MAPS_URL);
  setLink('booksy-primary', BOOKSY_URL); setLink('booksy-footer', BOOKSY_URL);
  setLink('instagram', INSTAGRAM_URL);
  setLink('sms', 'sms:' + SHOP_PHONE + '?body=' + encodeURIComponent("Hi! I'll be at the Level Up Grand Opening on Jan 16."));
  $('address').textContent = ADDRESS;

  const utc = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const calendarQuery = new URLSearchParams({
    action: 'TEMPLATE', text: title, dates: utc(start) + '/' + utc(end),
    details: description + '\n' + site, location: ADDRESS
  });
  setLink('google-calendar', 'https://calendar.google.com/calendar/render?' + calendarQuery.toString());
  const icsEscape = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  $('ics-download').addEventListener('click', () => {
    const lines = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Level Up Barber Shop//Grand Opening//EN','CALSCALE:GREGORIAN',
      'BEGIN:VEVENT','UID:level-up-grand-opening-20270116@levelupbarbershop',
      'DTSTAMP:' + utc(Date.now()),'DTSTART:' + utc(start),'DTEND:' + utc(end),
      'SUMMARY:' + icsEscape(title),'LOCATION:' + icsEscape(ADDRESS),
      'DESCRIPTION:' + icsEscape(description),'URL:' + site,
      'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Level Up Barber Shop Grand Opening',
      'END:VALARM','END:VEVENT','END:VCALENDAR',''
    ];
    // Fold long iCalendar lines at 75 octets. The supplied calendar text is ASCII.
    const folded = lines.map(line => line.match(/.{1,75}/g)?.join('\r\n ') || '').join('\r\n');
    download(new Blob([folded], {type:'text/calendar;charset=utf-8'}), 'Level-Up-Grand-Opening.ics');
    $('calendar-menu').open = false;
  });
  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  const preview = new URLSearchParams(location.search).get('preview');
  function state() {
    if (['before','live','after'].includes(preview)) return preview;
    const now = Date.now();
    return now < start ? 'before' : now < end ? 'live' : 'after';
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const emblem = document.querySelector('.countdown-emblem .cut-badge');
  let lastState = '', previous = null, lastAnnouncement = '';
  function snip() {
    if (reducedMotion) return;
    emblem.classList.remove('snipping');
    void emblem.offsetWidth;
    emblem.classList.add('snipping');
  }
  function updateNumber(id, value, old) {
    const el = $(id), text = String(value).padStart(2, '0');
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('long-number', text.length > 2);
    if (old !== undefined && old !== value && !reducedMotion) {
      const ring = el.parentElement;
      ring.classList.remove('number-updated');
      void ring.offsetWidth;
      ring.classList.add('number-updated');
    }
  }
  function updateTime() {
    const current = state();
    const changed = current !== lastState;
    if (changed) {
      lastState = current;
      $('calendar-menu').hidden = current === 'after';
      const actions = current === 'after' ? $('after-actions') : $('actions');
      $('after-booking').hidden = current !== 'after';
      $('footer-booking').hidden = current === 'after';
      $('countdown').hidden = current !== 'before';
      $('countdown-announcement').textContent = '';
      $('event-banner').hidden = current === 'before';
      $('directions').classList.remove('action-primary');
      if (current !== 'after') $('actions').prepend($('calendar-menu'));
      actions.append($('directions'), $('share'));
    }
    if (current === 'before') {
      const seconds = Math.max(0, Math.floor((start - Date.now()) / 1000));
      const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60, seconds % 60];
      ['days','hours','minutes','seconds'].forEach((id, i) => updateNumber(id, values[i], previous?.[i]));
      if (previous) {
        if (values[3] !== previous[3]) snip();
      }
      const announcement = values[0] + ' days ' + values[1] + ' hours ' + values[2] + ' minutes left';
      if (announcement !== lastAnnouncement) {
        $('countdown-announcement').textContent = announcement;
        lastAnnouncement = announcement;
      }
      previous = values;
    } else if (changed) {
      previous = null; lastAnnouncement = '';
      $('event-banner').classList.toggle('live', current === 'live');
      $('event-banner').textContent = current === 'live' ? "WE’RE LIVE NOW · COME THROUGH" : 'Thanks for leveling up with us!';
    }
  }
  updateTime(); setInterval(updateTime, 1000);

  const map = $('level-map');
  const levels = Array.from(map.querySelectorAll('.level'));
  levels.forEach(level => {
    const track = level.querySelector('.level-track');
    track.innerHTML = '<svg viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="track-base" d="M50 0 C24 25 76 55 50 80 L50 160"/>' +
      '<path class="track-fill" pathLength="1" d="M50 0 C24 25 76 55 50 80 L50 160"/></svg>';
  });
  function unlock(level) {
    level.classList.add('unlocked');
    if (levels.every(item => item.classList.contains('unlocked'))) map.classList.add('complete');
  }
  if (reducedMotion || !('IntersectionObserver' in window)) {
    levels.forEach(unlock);
  } else {
    map.classList.add('levels-enhanced');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { unlock(entry.target); observer.unobserve(entry.target); }
      });
    }, {threshold:0.28, rootMargin:'0px 0px -8% 0px'});
    levels.forEach(level => observer.observe(level));
  }
  $('share').addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({title, text: "You're invited to the Level Up Grand Opening!", url: site}); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(site);
      $('share-status').textContent = 'Link copied.';
    } catch (_) {
      $('share-status').textContent = 'Copy this link to share: ' + site;
    }
  });

  const canvas = $('pass-canvas'), ctx = canvas.getContext('2d');
  let passReady = false;
  const cleanName = value => Array.from((value.normalize('NFC').match(/[\p{L}\p{M} ]/gu) || []).join('').trim().replace(/ +/g,' ')).slice(0,32).join('');
  // All pass artwork is drawn as paths in a 24-unit coordinate system.
  function drawScissors(x,y,size,angle=0,mirror=false) {
    ctx.save(); ctx.translate(x,y);
    if (mirror) ctx.scale(-1,1);
    ctx.rotate(angle*Math.PI/180); ctx.scale(size/24,size/24); ctx.translate(-12,-12);
    ctx.strokeStyle='#e9eaed'; ctx.lineWidth=1.5; ctx.lineCap='round'; ctx.lineJoin='round';
    const handles=new Path2D();
    handles.arc(4.5,7.5,3.1,0,Math.PI*2); handles.moveTo(7.6,16.5);
    handles.arc(4.5,16.5,3.1,0,Math.PI*2);
    handles.moveTo(7,9.2); handles.lineTo(12,12); handles.lineTo(7,14.8);
    ctx.stroke(handles);
    ctx.fillStyle='#e9eaed'; ctx.strokeStyle='#e10600'; ctx.lineWidth=.75;
    for(const d of ['M11 11 22 3.5 Q20 8 12.5 12.8Z','M11 13 22 20.5 Q20 16 12.5 11.2Z']){
      const blade=new Path2D(d);ctx.fill(blade);ctx.stroke(blade);
    }
    const pivot=new Path2D();pivot.arc(12,12,1.45,0,Math.PI*2);
    ctx.fillStyle='#fff';ctx.fill(pivot);ctx.stroke(pivot);ctx.restore();
  }
  function drawPassLogo() {
    ctx.save();ctx.translate(390,270);ctx.scale(300/384,300/384);
    ctx.lineWidth=.35;ctx.lineJoin='round';
    for(const [color,d] of LOGO_PATHS) {
      const p=new Path2D(d);ctx.fillStyle=color;ctx.strokeStyle=color;
      ctx.fill(p,'evenodd');ctx.stroke(p);
    }
    ctx.restore();
  }
  function drawPass(name) {
    if (!ctx) return;
    const bg = ctx.createLinearGradient(0,0,1080,1920);
    bg.addColorStop(0,'#300a13'); bg.addColorStop(.5,'#0b0506'); bg.addColorStop(1,'#230911');
    ctx.fillStyle=bg; ctx.fillRect(0,0,1080,1920);
    ctx.strokeStyle='#e10600'; ctx.lineWidth=8; ctx.shadowColor='#ff233d'; ctx.shadowBlur=26;
    ctx.strokeRect(55,55,970,1810); ctx.shadowBlur=0;
    ctx.strokeStyle='#69313e'; ctx.lineWidth=2; ctx.strokeRect(72,72,936,1776);
    for(const [x,y,angle,mirror] of [[55,55,90,false],[55,1865,-90,false],[1025,55,90,true],[1025,1865,-90,true]]){
      ctx.save();ctx.beginPath();ctx.arc(x,y,42,0,Math.PI*2);
      ctx.fillStyle='#0b0506';ctx.shadowColor='#e10600';ctx.shadowBlur=14;ctx.fill();
      ctx.strokeStyle='#e10600';ctx.lineWidth=3;ctx.stroke();ctx.restore();
      drawScissors(x,y,40,angle,mirror);
    }
    drawPassLogo();
    ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    const rtl = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(name);
    const display = rtl ? name : name.toUpperCase();
    const face = rtl ? '"Tahoma", "Arial", sans-serif' : 'Impact, "Arial Narrow", "Arial Black", sans-serif';
    ctx.save();
    ctx.direction=rtl?'rtl':'ltr';
    let size=170;
    do { ctx.font='900 '+size+'px '+face; if (ctx.measureText(display).width<=850 || size<=90) break; size-=2; } while (true);
    const width=ctx.measureText(display).width;
    const chrome=ctx.createLinearGradient(0,800-size,0,815);
    chrome.addColorStop(0,'#fff'); chrome.addColorStop(.35,'#c9ccd1'); chrome.addColorStop(.55,'#fff'); chrome.addColorStop(1,'#9196a0');
    ctx.fillStyle=chrome; ctx.shadowColor='#e10600'; ctx.shadowBlur=18;
    ctx.translate(540,0); if (width>850) ctx.scale(850/width,1);
    ctx.fillText(display,0,800); ctx.restore();
    ctx.fillStyle='#ff3944'; ctx.font='bold 48px Arial';
    if ('letterSpacing' in ctx) ctx.letterSpacing='7px';
    ctx.fillText('IS LEVELING UP',540,885);
    if ('letterSpacing' in ctx) ctx.letterSpacing='0px';
    ctx.save();ctx.strokeStyle='rgba(233,234,237,.45)';ctx.lineWidth=3;ctx.setLineDash([14,10]);
    ctx.beginPath();ctx.moveTo(260,985);ctx.lineTo(510,985);ctx.moveTo(570,985);ctx.lineTo(820,985);ctx.stroke();ctx.restore();
    drawScissors(540,985,44);
    ctx.fillStyle='#e1e1e4'; ctx.font='900 78px Impact, "Arial Narrow", Arial, sans-serif'; ctx.fillText('GRAND OPENING',540,1100);
    ctx.font='bold 42px Arial'; ctx.fillText('SAT · JAN 16, 2027 · 2 PM',540,1190);
    ctx.fillStyle='#c9bec3'; ctx.font='34px Arial';
    ctx.fillText('311 3rd St N, Suite 106',540,1280);
    ctx.fillText('Jacksonville Beach, FL 32250',540,1330);
    const parking='Rooftop parking for all guests', iconSize=42, gap=16;
    ctx.font='34px Arial';const textWidth=ctx.measureText(parking).width;
    const left=(1080-iconSize-gap-textWidth)/2;
    ctx.strokeStyle='#ff3944';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(left,1435,iconSize,iconSize,5);ctx.stroke();
    ctx.fillStyle='#ff3944';ctx.font='bold 31px Arial';ctx.fillText('P',left+iconSize/2,1468);
    ctx.fillStyle='#c9bec3';ctx.font='34px Arial';ctx.textAlign='left';ctx.fillText(parking,left+iconSize+gap,1468);ctx.textAlign='center';
    ctx.fillStyle='#ff626c';ctx.font='bold 30px Arial';ctx.fillText('NEW ENERGY. NEW EXPERIENCE. NEW LEVEL.',540,1575);
    ctx.fillStyle='#fff';ctx.font='bold 43px Arial';ctx.fillText("IT'S TIME TO LEVEL UP!",540,1650);
  }
  $('make-pass').addEventListener('click', async () => {
    const name = cleanName($('first-name').value);
    if (!name) { $('pass-status').textContent='Please enter a first name using letters.'; $('first-name').focus(); return; }
    $('first-name').value = name;
    if (document.fonts) await document.fonts.ready;
    drawPass(name); passReady = true; $('pass-result').hidden=false;
    $('pass-status').textContent='Your VIP pass is ready.';
  });
  const passBlob = () => new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  $('save-pass').addEventListener('click', async () => {
    if (!passReady) return;
    const blob = await passBlob(); if (blob) download(blob,'Level-Up-VIP-Pass.png');
    else $('pass-status').textContent='Unable to create the image in this browser.';
  });
  $('share-pass').addEventListener('click', async () => {
    if (!passReady) return;
    const blob = await passBlob();
    if (!blob) { $('pass-status').textContent='Unable to create the image in this browser.'; return; }
    const file = new File([blob],'Level-Up-VIP-Pass.png',{type:'image/png'});
    if (navigator.canShare && navigator.canShare({files:[file]})) {
      try { await navigator.share({files:[file],title:'Level Up VIP Pass'}); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    download(blob,'Level-Up-VIP-Pass.png'); $('pass-status').textContent='Image saved for sharing.';
  });

  // The overlay is an optional enhancement; without JS the invitation remains readable.
  const door = $('door-screen'), main = $('invitation');
  const video = $('entry-video');
  let opened = false, fallback = false, revealing = false, completed = false, playbackTimeout;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function finish() {
    if (completed) return;
    completed = true;
    clearTimeout(playbackTimeout);
    if (typeof video.pause === 'function') video.pause();
    door.hidden=true; main.inert=false; document.body.classList.remove('gated');
    $('hero-title').tabIndex=-1; $('hero-title').focus({preventScroll:true});
  }
  function revealInvitation() {
    if (completed || revealing) return;
    revealing = true;
    door.classList.add('reveal');
    setTimeout(finish, 550);
  }
  function playDoorAnimation() {
    if (fallback || completed) return;
    fallback = true;
    clearTimeout(playbackTimeout);
    if (typeof video.pause === 'function') video.pause();
    door.classList.remove('video-playing');
    door.classList.add('fading');
    setTimeout(() => door.classList.add('open'), 300);
    setTimeout(() => door.classList.add('entering'), 1250);
    setTimeout(revealInvitation, 3050);
  }
  function openDoor() {
    if (opened) return;
    opened = true; $('open-door').disabled = true;
    if (reduced) { finish(); return; }
    door.classList.add('fading');
    if (typeof video.play !== 'function') { playDoorAnimation(); return; }
    video.addEventListener('playing', () => {
      if (fallback || completed) { video.pause(); return; }
      clearTimeout(playbackTimeout);
      door.classList.add('video-playing');
      setTimeout(() => door.classList.add('open'), 300);
      setTimeout(() => door.classList.add('entering'), 1250);
    }, {once:true});
    video.addEventListener('ended', revealInvitation, {once:true});
    video.addEventListener('error', playDoorAnimation, {once:true});
    playbackTimeout=setTimeout(playDoorAnimation, 1800);
    try {
      video.muted=true;
      const playing=video.play();
      if (playing && typeof playing.catch === 'function') playing.catch(playDoorAnimation);
    } catch (_) { playDoorAnimation(); }
  }
  if (location.hash && location.hash !== '#home') return;
  document.body.classList.add('gated'); main.inert=true;
  $('open-door').addEventListener('click', openDoor);
  door.hidden=false;
})();
