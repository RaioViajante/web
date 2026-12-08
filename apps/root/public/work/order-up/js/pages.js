// Extra pages: sign in, sign up, help, customers, promotions, reports, settings
S.su=1;
function authShell(inner,side){
  return `<div class="auth"><aside class="auth-side">${side}</aside><main class="auth-main"><a href="#site" class="auth-logo" aria-label="Order Up! home">${WM(30)}</a>${inner}</main></div>`;
}
function foodSide(title,sub){
  const t=['hamburger','french_fries','pizza','taco','soft_ice_cream','cup_with_straw','doughnut','bento_box','poultry_leg'];
  return `<div class="as-in"><a href="#site" aria-label="Order Up! home">${WM(40,'#fff')}</a><h2>${title}</h2><p>${sub}</p></div><div class="as-grid" aria-hidden="true">${t.map(n=>`<span>${FD(n,96)}</span>`).join('')}</div>`;
}
function signinView(){
  return authShell(`<form class="auth-f" data-go="orders">
   <h1>Sign in to your restaurant</h1><p class="mu">Use the email or phone you signed up with.</p>
   <label class="af">Email or phone<span class="fi">dot@loudots.com</span></label>
   <label class="af"><span style="display:flex;justify-content:space-between">Password<a href="#forgot" class="lnk">Forgot password?</a></span><span class="fi">••••••••••${I('eye')}</span></label>
   <label class="ck"><span class="cb on">${I('check')}</span>Keep me signed in on this device</label>
   <button class="sbtn" type="submit" style="width:100%">Sign in</button>
   <div class="or"><span>or</span></div>
   <a class="sbtn o" href="#orders" style="width:100%">${I('smartphone')}Get a sign-in code by text</a>
   <p class="mu" style="text-align:center;margin:8px 0 0">New to Order Up? <a href="#signup" class="lnk">Register your restaurant</a></p>
   <p class="demo-n">Demo only: any button signs you in as Dot from Lou &amp; Dot’s. Nothing you type is sent.</p></form>`,
   foodSide('Good to see you again.','Orders, the kitchen and your menu are right where you left them.'));
}
function forgotView(){
  return authShell(`<form class="auth-f" data-go="signin">
   <a href="#signin" class="back">${I('arrow-left')}Back to sign in</a>
   <h1>Reset your password</h1><p class="mu">We’ll text a link to the phone on your account. It works for 15 minutes.</p>
   <label class="af">Email or phone<span class="fi">dot@loudots.com</span></label>
   <button class="sbtn" type="submit" style="width:100%">Send reset link</button>
   <p class="demo-n">Demo only: no message is sent.</p></form>`,
   foodSide('It happens to everyone.','You’ll be back in the kitchen in a minute.'));
}
function signupView(){
  const st=S.su, steps=['Restaurant','Menu','Payouts','Go live'];
  const bar=`<ol class="su-bar">${steps.map((t,i)=>`<li class="${i+1<st?'done':i+1===st?'on':''}"><span>${i+1<st?I('check'):i+1}</span>${t}</li>`).join('')}</ol>`;
  const opt=(ic,t,d,on)=>`<label class="ropt ${on?'on':''}"><span class="ri">${I(ic)}</span><span><b>${t}</b><br>${d}</span><span class="rr"></span></label>`;
  const body={
   1:`<h1>Tell us about your restaurant</h1><p class="mu">This is what guests see at the top of your ordering page.</p>
     <label class="af">Restaurant name<span class="fi">Lou &amp; Dot’s</span></label>
     <div class="g2"><label class="af">What do you serve?<span class="fi">Burgers and shakes ${I('chevron-down')}</span></label><label class="af">Mobile phone<span class="fi">(415) 555-0199</span></label></div>
     <label class="af">Street address<span class="fi">2190 Mission St, San Francisco, CA 94110</span></label>
     <div class="g2">${opt('shopping-bag','Pickup','Guests come to the counter',1)}${opt('bike','Delivery','With your own drivers',1)}</div>`,
   2:`<h1>Add your menu</h1><p class="mu">Start however is easiest. You can change everything later.</p>
     ${opt('upload','Upload a photo of your menu','We turn it into items and prices for you to check',1)}
     ${opt('globe','Copy it from your website','Paste a link to the page with your menu',0)}
     ${opt('plus','Start from scratch','Add categories and items one by one',0)}`,
   3:`<h1>Where should we send your money?</h1><p class="mu">Card payments arrive in your bank account two business days after each order.</p>
     <div class="pay-c"><span class="ri">${I('banknote')}</span><span style="flex:1"><b>Checking account ending in 4821</b><br><span class="mu">Mission Federal · connected</span></span><span class="pill" style="background:var(--okl);color:var(--ok)">${I('circle-check')}Verified</span></div>
     <div class="g2">${opt('calendar','Every business day','Payouts start after your first order',1)}${opt('calendar','Once a week','Every Monday',0)}</div>
     <p class="demo-n" style="text-align:left">Demo only: the account shown is made up and nothing is connected.</p>`,
   4:`<div class="live"><span class="live-i">${FD('hamburger',84)}</span><h1>Lou &amp; Dot’s is ready to take orders</h1><p class="mu">Share your link, print the table QR codes and keep the restaurant panel open during service.</p>
     <div class="live-l">${I('link')}<b>loudots.com/order</b><a class="btn sm" href="#store">Open</a></div>
     <div class="g2" style="width:100%"><a class="sbtn o" href="#storefront">${I('qr-code')}Print table QR codes</a><a class="sbtn" href="#today">Open the restaurant panel</a></div></div>`};
  const nav=st<4?`<div class="su-ft">${st>1?`<button class="sbtn o" data-act="su-back" type="button">Back</button>`:`<a class="sbtn o" href="#site">Cancel</a>`}<button class="sbtn" data-act="su-next" type="button">${st===3?'Finish':'Continue'}</button></div>`:'';
  return `<div class="su"><header class="su-h"><a href="#site" aria-label="Order Up! home">${WM(30)}</a><span class="mu">Step ${st} of 4</span><a href="#signin" class="lnk">Sign in instead</a></header>
   ${bar}<div class="su-card">${body[st]}${nav}</div><p class="demo-n">Demo only: nothing you see here is saved or sent.</p></div>`;
}
function helpView(){
  const cats=[['rocket','Getting started','Sign up, your first menu, going live',6],['utensils','Menu and items','Options, photos, 86’ing, schedules',9],['receipt-text','Orders and kitchen','The board, tickets, printers, bump',11],['banknote','Payments and payouts','Fees, refunds, when money arrives',7],['store','Your ordering page','Colors, logo, QR codes, your domain',5],['users','Team and account','Roles, passwords, locations',6]];
  const arts=['How to 86 an item for the rest of the day','Printing tickets on the kitchen printer you already have','Setting up delivery zones and fees','Refunding all or part of an order','Adding a second screen to the kitchen display','Changing the time guests see for pickup'];
  return `<div class="site">${siteNav('help')}
  <section class="s-hero"><div class="s-hbox help-h"><div class="s-hcopy help-c"><h1 class="s-h1 help-t">How can we help?</h1>
   <label class="h-search">${I('search')}<span>Search for “printer”, “refund”, “QR code”…</span></label>
   <p class="s-lead" style="margin:0">Popular: <a href="#help" style="color:#fff;text-decoration:underline">86 an item</a> · <a href="#help" style="color:#fff;text-decoration:underline">Payout dates</a> · <a href="#help" style="color:#fff;text-decoration:underline">Table QR codes</a></p></div></div></section>
  <section class="s-sec" style="padding-top:72px"><div class="s-in"><h2 class="s-h2" style="font-size:40px;margin-bottom:28px">Browse by topic</h2>
   <div class="hcats">${cats.map(([i,t,d,n])=>`<a href="#help" class="hc"><span class="bi">${I(i==='rocket'?'sparkles':i)}</span><b>${t}</b><span>${d}</span><small>${n} articles</small></a>`).join('')}</div>
   <div class="help2"><div><h2 class="s-h2" style="font-size:40px;margin:80px 0 12px">Most read this week</h2><ul class="arts">${arts.map(a=>`<li><a href="#help">${a}<span>${I('chevron-right')}</span></a></li>`).join('')}</ul></div>
   <aside class="hcontact"><b>Still stuck?</b><p>Our team answers in English and Spanish, every day from 8 AM to midnight.</p><a class="sbtn" href="#help">${I('message-square')}Chat with us</a><a class="sbtn o" href="#help">${I('phone')}(415) 555-0100</a><p class="demo-n" style="text-align:left;margin:0">Demo only: the number and chat are fictional.</p></aside></div>
  </div></section>${siteFoot()}</div>`;
}
const GUESTS=[
 ['Dana R.','(415) 555-0142',6,'$218.40','Today, 12:41 PM','Double Smash, extra pickles','Pickup',1],
 ['Marcus T.','(415) 555-0177',14,'$302.15','Today, 12:46 PM','Patty Melt, no onion','Phone',0],
 ['Lena W.','(628) 555-0110',3,'$84.90','Today, 12:53 PM','Double Smash','Pickup',0],
 ['Ana P.','(415) 555-0123',9,'$441.30','Today, 12:33 PM','Double Smash, bacon','Delivery',0],
 ['Sam K.','(415) 555-0156',21,'$268.80','Today, 12:44 PM','The Walter, no cheese','Pickup',0],
 ['Rosa M.','(628) 555-0181',2,'$37.25','Today, 12:30 PM','Fries, large','Pickup',0],
 ['Theo B.','(415) 555-0134',5,'$171.60','Today, 12:55 PM','The Walter, fried egg','Delivery',0],
 ['Priya S.','(415) 555-0199',11,'$356.75','Yesterday','Black Bean Smash','Pickup',0]];
function customersView(){
  const rows=GUESTS.map(([n,ph,o,sp,l,u,c,sel])=>`<tr class="${sel?'sel':''}"><td><div style="display:flex;align-items:center;gap:12px"><span class="av3">${n.split(' ').map(x=>x[0]).join('')}</span><span><b style="font-weight:600">${n}</b><br><span style="color:var(--mu);font-size:12.5px">${ph}</span></span></div></td><td class="num">${o}</td><td class="num">${sp}</td><td>${l}</td><td style="color:var(--mu)">${u}</td><td>${c}</td></tr>`).join('');
  const body=`<div class="pg"><div class="ph"><div><h1>Customers</h1><p>1,284 guests have ordered from Lou &amp; Dot’s. They’re yours: export them any time.</p></div><div style="display:flex;gap:8px"><button class="btn">${I('upload')}Export</button><button class="btn p">${I('message-square')}Send a text</button></div></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap">${['All guests','Regulars (5+ orders)','New this month','Haven’t ordered in 30 days'].map((t,i)=>`<span class="chip ${i===0?'on':''}">${t}</span>`).join('')}</div>
  <div class="card" style="overflow:hidden"><table class="mt ctab"><thead><tr><th>Guest</th><th>Orders</th><th>Spent</th><th>Last order</th><th>Usually gets</th><th>Channel</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  const panel=`<aside class="dp"><div class="hd"><div style="display:flex;align-items:center;gap:14px"><span class="av3" style="width:52px;height:52px;font-size:18px">DR</span><div><div style="font-size:20px;font-weight:700">Dana R.</div><div style="color:var(--mu)">Guest since March · 6 orders</div></div></div></div>
  <div class="bd"><dl class="kv" style="margin:0"><dt>Phone</dt><dd>(415) 555-0142</dd><dt>Texts</dt><dd>Order updates on, promotions off</dd><dt>Spent</dt><dd>$218.40 · $36.40 per order</dd></dl>
  <div><b style="font-weight:600">Usually gets</b><div style="display:flex;gap:10px;margin-top:10px">${['Double Smash','Fries, large','Black & White shake'].map(n=>`<span style="display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;text-align:center;width:84px">${fimg(n,64,'#FFF4D6')}${n.replace(/&/g,'&amp;')}</span>`).join('')}</div></div>
  <div><b style="font-weight:600">Recent orders</b>${[['#0427','Today, 12:41 PM','$49.23'],['#0381','Dec 1','$33.80'],['#0312','Nov 24','$41.10'],['#0255','Nov 15','$29.00']].map(([a,b,c])=>`<div class="li"><span><b style="font-weight:600">${a}</b> <span style="color:var(--mu)">${b}</span></span><span class="num">${c}</span></div>`).join('')}</div>
  <label class="fld">Note for the kitchen<span class="inp" style="height:auto;padding:9px 11px">Always asks for extra pickles. Allergic to sesame: use the plain bun.</span></label></div>
  <div class="ft"><button class="btn p" style="flex:1">${I('message-square')}Text Dana</button><button class="btn">${I('ticket-percent')}Send a coupon</button></div></aside>`;
  return shell('customers',body,{panel});
}
function promosView(){
  const P=[['french_fries','Free fries on orders over $30','Automatic at checkout · all channels','Active','84 used this month','$336 in fries given',1],['soft_ice_cream','Shake happy hour: $5 shakes, 3–5 PM','Weekdays · pickup and tables','Active','41 used this month','+18% shakes after 3 PM',1],['hamburger','10% off a guest’s first order','Code HELLO10 · ordering page only','Active','27 used this month','27 new guests',1],['taco','Kids eat free on Sundays','One kids meal per adult entrée','Paused','Paused Nov 30','',0]];
  const body=`<div class="pg"><div class="ph"><div><h1>Promotions</h1><p>Deals your guests see on your ordering page and at the tables.</p></div><button class="btn p">${I('plus')}New promotion</button></div>
  <div class="tabs" style="border:0">${[['Active',3],['Scheduled',1],['Paused',1],['Ended',6]].map(([t,n],i)=>`<span class="tab ${i===0?'on':''}">${t}<span class="n">${n}</span></span>`).join('')}</div>
  <div class="promos">${P.map(([img,t,d,st,u,r,on])=>`<div class="card pr-c"><span class="ftile" style="width:72px;height:72px;background:#FFEDE7">${FD(img,52)}</span><div style="flex:1;min-width:0"><b style="font-size:16px;font-weight:600">${t}</b><div style="color:var(--mu);font-size:13px;margin-top:2px">${d}</div><div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:13px"><span class="pill" style="${on?'background:var(--okl);color:var(--ok)':'background:#F1F1F4;color:var(--mu)'}">${st}</span><span>${u}</span>${r?`<span style="color:var(--mu)">${r}</span>`:''}</div></div><span class="sw ${on?'':'off'}"></span></div>`).join('')}</div>
  <div class="card" style="padding:22px;display:flex;align-items:center;gap:18px;background:var(--tint)"><span class="bi" style="width:48px;height:48px;border-radius:14px;background:#fff;color:var(--brand);display:flex;align-items:center;justify-content:center">${I('sparkles')}</span><div style="flex:1"><b style="font-weight:600">Try a slow-hour deal</b><div style="color:var(--mu);font-size:13.5px">Tuesdays 2–4 PM are your quietest hours. A small deal then can fill the grill without touching lunch.</div></div><button class="btn">Set it up</button></div></div>`;
  return shell('promos',body);
}
function reportsView(){
  const days=[['Mon',1840],['Tue',2184],['Wed',1960],['Thu',2410],['Fri',3120],['Sat',3380],['Sun',2210]],mx=3600;
  const top=[['Double Smash',412,'$5,768'],['Fries',530,'$2,385'],['The Walter',268,'$2,948'],['Black & White shake',201,'$1,407'],['Patty Melt',190,'$2,565']];
  const body=`<div class="pg"><div class="ph"><div><h1>Reports</h1><p>Dec 1–7 · all channels · compared with the week before</p></div><div style="display:flex;gap:8px"><span class="chip">Today</span><span class="chip on">This week</span><span class="chip">This month</span><button class="btn">${I('upload')}Download CSV</button></div></div>
  <div class="kpis"><div class="card kpi"><span class="l">Net sales</span><span class="v num">$17,104</span><span class="d up">↑ 8% vs. last week</span></div><div class="card kpi"><span class="l">Orders</span><span class="v num">561</span><span class="d up">↑ 34 vs. last week</span></div><div class="card kpi"><span class="l">Average order</span><span class="v num">$30.49</span><span class="d up">↑ $0.80</span></div><div class="card kpi"><span class="l">Average ticket time</span><span class="v num">11:52</span><span class="d dn">12 sec slower</span></div></div>
  <div class="g-today" style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start">
  <div class="card" style="padding:18px 20px"><b style="font-weight:600">Net sales by day</b><div class="bars">${days.map(([d,v])=>`<div class="bc"><span class="bv num">$${(v/1000).toFixed(1)}k</span><span class="bb" style="height:${v/mx*100}%;${d==='Sat'?'background:var(--brand)':''}"></span><span class="bl">${d}</span></div>`).join('')}</div></div>
  <div class="card" style="padding:18px 20px"><b style="font-weight:600">Best sellers</b>${top.map(([n,q,s],i)=>`<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:${i<4?'1px solid var(--line)':'0'}">${fimg(n,40,'#FFF4D6')}<span style="flex:1;font-weight:500">${n.replace(/&/g,'&amp;')}<br><span style="color:var(--mu);font-size:12.5px">${q} sold</span></span><span class="num" style="font-weight:600">${s}</span></div>`).join('')}</div></div>
  <div class="card" style="padding:18px 20px"><b style="font-weight:600">Where orders came from</b><div class="split">${[['Ordering page, pickup',268,'#F5361B'],['Ordering page, delivery',151,'#1F1F23'],['QR at the table',104,'#FFB81C'],['Phone',38,'#C9C9D0']].map(([l,v,c])=>`<span style="flex:${v};background:${c}"></span>`).join('')}</div><div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:12px;font-size:13px">${[['Ordering page, pickup',268,'#F5361B'],['Ordering page, delivery',151,'#1F1F23'],['QR at the table',104,'#FFB81C'],['Phone',38,'#C9C9D0']].map(([l,v,c])=>`<span style="display:flex;align-items:center;gap:7px"><i style="width:10px;height:10px;border-radius:3px;background:${c}"></i>${l} <b class="num">${v}</b></span>`).join('')}</div></div></div>`;
  return shell('reports',body);
}
function settingsView(){
  const sub=['Restaurant','Hours','Team','Printers and screens','Payouts','Notifications'];
  const hrs=[['Monday','11:00 AM – 10:00 PM'],['Tuesday','11:00 AM – 10:00 PM'],['Wednesday','11:00 AM – 10:00 PM'],['Thursday','11:00 AM – 10:00 PM'],['Friday','11:00 AM – 11:30 PM'],['Saturday','10:00 AM – 11:30 PM'],['Sunday','10:00 AM – 9:00 PM']];
  const team=[['DL','Dot L.','dot@loudots.com','Owner'],['LM','Lou M.','lou@loudots.com','Manager'],['RK','Ray K.','Grill','Cook'],['JT','Jess T.','Counter','Cashier']];
  const body=`<div class="pg"><div class="ph"><div><h1>Settings</h1><p>Lou &amp; Dot’s · 2190 Mission St</p></div><button class="btn p">Save changes</button></div>
  <div class="g-menu" style="display:grid;grid-template-columns:220px minmax(0,1fr);gap:16px;align-items:start">
  <div class="card" style="padding:6px">${sub.map((t,i)=>`<a class="nv ${i===1?'on':''}">${t}</a>`).join('')}</div>
  <div style="display:flex;flex-direction:column;gap:14px">
   <div class="card" style="padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-weight:600;font-size:16px">Opening hours</b><span style="display:flex;align-items:center;gap:8px;font-size:13.5px"><span class="sw"></span>Stop taking orders 15 min before closing</span></div>
   ${hrs.map(([d,h])=>`<div class="hr-r"><span style="width:120px;font-weight:500">${d}</span><span class="inp hinp" style="flex:1;max-width:260px;white-space:nowrap">${h}</span><span style="color:var(--mu);font-size:13px">${d==='Friday'||d==='Saturday'?'Late night':''}</span><span class="sw" style="margin-left:auto"></span></div>`).join('')}
   <div class="hr-r" style="border:0"><span style="width:120px;font-weight:500">Dec 24–25</span><span class="pill" style="background:#F1F1F4;color:var(--mu)">Closed for the holidays</span><a class="btn sm" style="margin-left:auto">Add a special day</a></div></div>
   <div class="card" style="padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-weight:600;font-size:16px">Team</b><button class="btn sm">${I('plus')}Invite someone</button></div>
   ${team.map(([a,n,e,r])=>`<div class="hr-r"><span class="av3">${a}</span><span style="flex:1"><b style="font-weight:600">${n}</b><br><span style="color:var(--mu);font-size:12.5px">${e}</span></span><span class="inp" style="height:34px;width:150px;justify-content:space-between">${r}${I('chevron-down')}</span></div>`).join('')}
   <p style="margin:12px 0 0;color:var(--mu);font-size:13px">Cooks see only the kitchen display. Cashiers see orders and the menu, not reports or payouts.</p></div></div></div></div>`;
  return shell('settings',body);
}
