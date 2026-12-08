// Order Up! marketing site and pricing, in the school of the big delivery apps' partner pages
const FD=(n,sz,st='')=>`<img class="fd" src="img/${n}.png" alt="" style="width:${sz}px;height:${sz}px;${st}">`;
function siteNav(on){
  return `<header class="s-nav"><a href="#site" aria-label="Order Up! home">${WM(34)}</a><nav aria-label="Main"><a href="#site" class="${on==='site'?'on':''}">For restaurants</a><a href="#kitchen">Kitchen display</a><a href="#pricing" class="${on==='pricing'?'on':''}">Pricing</a><a href="#help" class="${on==='help'?'on':''}">Help</a></nav><span class="r"><a class="sgn" href="#signin">Sign in</a><a class="sbtn sm" href="#signup">Register your restaurant</a></span></header>`;
}
const ctaBand=()=>`<section class="s-in" style="padding-bottom:24px"><div class="cta-b"><div><h2 class="s-h2" style="color:#fff;font-size:52px">Ready to take orders under your own name?</h2><p style="margin:14px 0 0;color:#FFE5DE;font-size:18.5px">Sign up takes about five minutes. Your first 30 days are free.</p></div><a class="sbtn w" href="#signup">Register your restaurant</a></div></section>`;
function siteFoot(){
  return `<footer class="s-foot"><div class="s-in"><div class="s-fg">
  <div>${WM(40)}<p style="margin:16px 0 0;max-width:340px;color:var(--ink2)">Online ordering, a kitchen display and order-ready texts for independent restaurants.</p></div>
  <div><b>Product</b><a href="#site">For restaurants</a><a href="#kitchen">Kitchen display</a><a href="#store">Ordering page</a><a href="#pricing">Pricing</a><a href="#help">Help center</a></div>
  <div><b>Try the demo</b><a href="#signin">Restaurant sign in</a><a href="#orders">Restaurant panel</a><a href="#kitchen">Kitchen display</a><a href="#store">Order as a guest</a></div>
  <div><b>About this page</b><p style="margin:0;line-height:1.5;color:var(--ink2)">Order Up!, Lou &amp; Dot’s and Paloma are fictional, made for a portfolio case. Orders, prices and numbers are sample data. Food images: Microsoft Fluent Emoji, MIT license.</p></div>
  </div><div class="s-legal"><span>© 2026 Order Up! (fictional)</span><span>Terms</span><span>Privacy</span></div></div></footer>`;
}
const QR=(sz,col='#1F1F23')=>{let r='';const N=25,f=(x,y)=>(x<8&&y<8)||(x>N-9&&y<8)||(x<8&&y>N-9);for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(f(x,y))continue;const v=((x*7+y*13+x*y*3)%5)<2;if(v)r+=`<rect x="${x}" y="${y}" width="1" height="1"/>`;}const fin=(x,y)=>`<rect x="${x}" y="${y}" width="7" height="7" fill="none" stroke="${col}" stroke-width="1" transform="translate(.5 .5) scale(.857)" /><rect x="${x+.5}" y="${y+.5}" width="6" height="6" fill="none" stroke="${col}"/><rect x="${x+2}" y="${y+2}" width="3" height="3"/>`;return `<svg viewBox="0 0 ${N} ${N}" width="${sz}" height="${sz}" fill="${col}" shape-rendering="crispEdges" aria-hidden="true">${r}${fin(0,0)}${fin(N-7,0)}${fin(0,N-7)}</svg>`;};
const zoomIn=(inner,z,h)=>`<div style="height:${h}px;overflow:hidden;position:relative"><div style="width:${(100/z).toFixed(3)}%;transform:scale(${z});transform-origin:0 0;pointer-events:none" inert>${inner}</div></div>`;
const phoneF=(inner,w,h,st='')=>`<div style="width:${w}px;height:${h}px;border:10px solid #1F1F23;border-radius:44px;overflow:hidden;background:#fff;box-shadow:0 40px 60px -32px rgba(0,0,0,.35);flex:0 0 auto;${st}"><div style="height:100%;overflow:hidden" inert>${inner}</div></div>`;
function plans(){
  const P=[['Counter','$79','For one counter that wants its own online ordering.',['Ordering page on your domain','QR menus for tables','Order list and ticket printing','Card, Apple Pay and Google Pay'],0],
   ['Kitchen','$149','For kitchens that cook from a screen.',['Everything in Counter','Kitchen display, up to 4 screens','Order-ready texts, 500 a month','86 an item everywhere at once'],1],
   ['Group','$249','Per location, for owners with more than one place.',['Everything in Kitchen','One menu across locations','Reports by location','Roles for managers and cooks'],0]];
  return `<div class="plans">${P.map(([n,p,d,f,hi])=>`<div class="pl ${hi?'hi':''}"><span class="n">${n}${hi?' <span class="tag">Popular</span>':''}</span><span class="pr">${p}<small> /month</small></span><p class="d">${d}</p><a class="sbtn ${hi?'w':''}" href="#signup">Start free</a><ul>${f.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;
}
function faq(items){return `<div class="faq2">${items.map(([q,a],i)=>`<details ${i===0?'open':''}><summary>${q}<span class="chev">${I('chevron-down')}</span></summary><p>${a}</p></details>`).join('')}</div>`;}
const FAQ=[['Do you take a cut of each order?','No. You pay the monthly price and card processing at cost. A $49.23 order costs you the card fee and nothing else.'],['Can I keep my kitchen printer?','Yes. Orders print to the printer you already have. The kitchen display is optional.'],['Who delivers?','Your own drivers, or a courier you already work with. You set up to three delivery zones and their fees.'],['What do I need to sign up?','Your restaurant’s name and address, a phone number and your menu. Photos help, but you can add them later.'],['What happens after 30 days?','You pick a plan or stop. Your menu and your guest list stay yours, and you can export them.']];
function siteView(){
  const ben=[['store','Your own ordering page','Your logo, colors and menu at your own address.'],['qr-code','QR menus for tables','Guests scan, order and pay without waiting for a server.'],['receipt-text','Every order in one list','Website, tables and phone, sorted by where they are.'],['chef-hat','A kitchen display','Tickets in order, changes in red, late ones flagged.'],['message-square','Texts when it’s ready','Guests hear “your order is up” on their phone.'],['chart-column','Reports that make sense','Sales, best sellers and ticket times by day.']];
  const miniForm=`<div style="height:250px;background:var(--tint);display:flex;align-items:center;justify-content:center"><div style="width:78%;background:#fff;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:9px;box-shadow:0 16px 30px -18px rgba(80,10,0,.4)"><b style="font-size:16px">Register your restaurant</b>${['Lou & Dot’s','(415) 555-0199','94110'].map(v=>`<span style="height:34px;border:1.5px solid #DCDCE2;border-radius:10px;display:flex;align-items:center;padding:0 10px;font-size:13.5px">${v}</span>`).join('')}<span style="height:36px;border-radius:999px;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px">Get started</span></div></div>`;
  const miniMenu=`<div style="height:250px;background:var(--surf);padding:22px 22px 0;overflow:hidden"><div style="background:#fff;border-radius:16px;padding:6px 14px;box-shadow:0 16px 30px -18px rgba(0,0,0,.25)">${MENU.slice(0,4).map(m=>`<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid #F0F0F3">${fimg(m.n,40,'#FFF4D6')}<span style="flex:1;font-weight:600;font-size:14px">${m.n.replace(/&/g,'&amp;')}<br><span style="font-weight:400;color:#7A7A84;font-size:12.5px">${m.c}</span></span><span style="font-size:14px">${m.p}</span><span class="sw ${m.on?'':'off'}"></span></div>`).join('')}</div></div>`;
  const steps=[['Sign up','Tell us your restaurant’s name, address and phone. It takes about five minutes.',miniForm],['Add your menu','Items, prices, options and photos. Mark anything sold out with one tap.',miniMenu],['Share your link','Put it on Instagram and Google, and print the QR codes for your tables.',`<div style="height:250px;background:var(--tint);display:flex;align-items:center;justify-content:center;gap:18px"><div style="width:150px;background:#FFB81C;border-radius:18px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:8px;box-shadow:0 16px 30px -18px rgba(80,10,0,.45)">${ldLogo(15,'#1F1F23','#C2410C')}<span style="background:#fff;border-radius:10px;padding:8px;display:flex">${QR(96)}</span><b style="font-size:13px">Scan to order</b><span style="font-size:11px;opacity:.75">Table 4</span></div><div style="background:#fff;border-radius:999px;padding:10px 16px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;box-shadow:0 16px 30px -18px rgba(80,10,0,.35)">${I('link')}loudots.com/order</div></div>`]];
  return `<div class="site">${siteNav('site')}
  <section class="s-hero" aria-labelledby="h-hero"><div class="s-hbox">
   <div class="s-hcopy"><h1 id="h-hero" class="s-h1">Take orders under your own name.</h1>
    <p class="s-lead">Get an ordering page, QR menus, a kitchen display and order-ready texts for one monthly price. You keep every dollar of every order.</p>
    <ul class="hl"><li>No commission on orders</li><li>Free for 30 days</li><li>Cancel any month</li></ul></div>
   <div class="s-form-w"><form class="s-form" data-go="signup"><b class="ft">Register your restaurant</b><span class="fs">It takes about five minutes.</span>
    <label>Restaurant name<span class="fi">Lou &amp; Dot’s</span></label>
    <label>Mobile phone<span class="fi">(415) 555-0199</span></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label>ZIP code<span class="fi">94110</span></label><label>What do you serve?<span class="fi">Burgers ${I('chevron-down')}</span></label></div>
    <button class="sbtn" type="submit" style="width:100%;margin-top:6px">Get started</button>
    <span class="fs" style="text-align:center">Already with us? <a href="#signin" style="color:var(--brand);font-weight:600">Sign in</a></span></form></div>
  </div></section>
  <section class="s-sec" aria-labelledby="h-ben"><div class="s-in">
   <h2 id="h-ben" class="s-h2" style="margin-bottom:40px">Everything you need to sell online.</h2>
   <div class="bgrid">${ben.map(([i,t,d])=>`<div><span class="bi">${I(i)}</span><b>${t}</b><p>${d}</p></div>`).join('')}</div>
  </div></section>
  <section class="s-sec" style="padding-top:0" aria-labelledby="h-sf"><div class="s-in s-two">
   <div><h2 id="h-sf" class="s-h2">Your page looks like your restaurant.</h2><p class="s-p" style="margin-top:18px">Guests order on a page with your logo, your colors and your menu, with photos of every dish. Order Up! only signs a small line at the bottom.</p><p style="margin-top:28px"><a class="sbtn o" href="#store">See Lou &amp; Dot’s page</a></p></div>
   <div class="sfph">${phoneF(storeMenu(true).replace('height:600px','height:900px'),290,600)}${phoneF(storeMenu(true,PAL).replace('height:600px','height:900px'),290,600)}</div>
  </div></section>
  <section class="s-sec" style="padding-top:0" aria-labelledby="h-kd"><div class="s-in">
   <div class="s-head"><h2 id="h-kd" class="s-h2">The kitchen sees every order at once.</h2><p class="s-p">Tickets come in oldest first. They turn yellow at nine minutes and red when they’re late, and the cook bumps them with one tap.</p></div>
   <div class="kbig kemb"><div style="zoom:.76" inert>${kdsView().replace('min-height:100vh','min-height:0')}</div></div>
  </div></section>
  <section class="s-sec" style="padding-top:0" aria-labelledby="h-st"><div class="s-in">
   <h2 id="h-st" class="s-h2" style="margin-bottom:40px">Start selling in three steps.</h2>
   <ol class="steps">${steps.map(([t,d,p],i)=>`<li><div class="sp">${p}</div><span class="sn">${i+1}</span><b>${t}</b><p>${d}</p></li>`).join('')}</ol>
  </div></section>
  <section class="s-sec" style="padding-top:0" aria-labelledby="h-pl"><div class="s-in">
   <div class="s-head"><h2 id="h-pl" class="s-h2">Plans with no cut of your sales.</h2><p class="s-p">Try any plan free for 30 days. <a href="#pricing" style="color:var(--brand);font-weight:600">Compare every plan</a></p></div>
   ${plans()}</div></section>
  <section class="s-sec" style="padding-top:0" aria-labelledby="h-fq"><div class="s-in" style="max-width:980px"><h2 id="h-fq" class="s-h2" style="margin-bottom:28px">Questions owners ask</h2>${faq(FAQ)}</div></section>
  ${ctaBand()}${siteFoot()}</div>`;
}
function pricingView(){
  const rows=[['Commission on orders','None','None','None'],['Card processing','2.6% + 10¢','2.6% + 10¢','2.5% + 10¢'],['Ordering page and QR menus','Yes','Yes','Yes'],['Kitchen display screens','—','Up to 4','Up to 4 per location'],['Order-ready texts','—','500 a month','1,000 a month per location'],['Delivery zones','1','3','3 per location'],['Locations','1','1','2 or more'],['Support','Email','Email and phone','Phone, with a named contact']];
  return `<div class="site">${siteNav('pricing')}
  <section class="s-in" style="padding-top:48px"><h1 class="s-h1" style="color:var(--ink);font-size:76px;max-width:900px">Plans with no cut of your sales.</h1><p class="s-p" style="margin-top:18px">One monthly price per location, card processing at cost, and you can cancel any month. These plans and prices are fictional.</p></section>
  <section class="s-sec" style="padding-top:48px"><div class="s-in">${plans()}
   <div id="cmpw"><h2 class="s-h2" style="font-size:44px;margin:96px 0 24px">Compare plans</h2><div style="overflow-x:auto"><table class="cmp"><thead><tr><th style="width:34%"><span style="position:absolute;left:-9999px">Feature</span></th><th>Counter</th><th class="hi">Kitchen</th><th>Group</th></tr></thead><tbody>${rows.map(r=>`<tr><td style="font-weight:500">${r[0]}</td>${r.slice(1).map(v=>`<td style="${v==='—'?'color:var(--ink3)':''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
   <div style="max-width:980px"><h2 class="s-h2" style="font-size:44px;margin:96px 0 24px">Questions owners ask</h2>${faq(FAQ)}</div></div></section>
  ${ctaBand()}${siteFoot()}</div>`;
}
