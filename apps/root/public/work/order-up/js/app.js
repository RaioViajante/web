const I=(n,cls='')=>`<span class="ic ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]||''}</svg></span>`;
const WM=(size=20,c='#F5361B',up)=>`<span role="img" aria-label="Order Up!" class="wm" style="font-size:${size}px;color:${c}">order up<i style="color:${up||c}">!</i></span>`;
const CH={pickup:{l:'Pickup',i:'shopping-bag'},delivery:{l:'Delivery',i:'bike'},dine:{l:'Dine-in',i:'utensils-crossed'},phone:{l:'Phone',i:'phone'}};
const S={
  sel:'0427', bumped:[], done:{'0427-2':true}, tab:'active', fil:'all', mid:'double', accepting:true,
  orders:[
    {no:'0433',ch:'dine',who:'Table 4',src:'QR at the table',st:'new',age:40,prom:'1:06 PM',items:[['3','Classic Smash',['1 no pickles']],['3','Fountain soda',[]]],tot:'$42.31',pay:'Card'},
    {no:'0434',ch:'pickup',who:'Lena W.',src:'Storefront',st:'new',age:12,prom:'1:05 PM',items:[['2','Double Smash',[]]],tot:'$30.39',pay:'Apple Pay'},
    {no:'0426',ch:'delivery',who:'Ana P.',src:'Storefront',st:'prep',age:970,prom:'12:59 PM',late:4,items:[['2','Double Smash',['Bacon','Well done']],['1','Patty Melt',[]],['1','Fries, large',[]]],tot:'$58.12',pay:'Card'},
    {no:'0428',ch:'pickup',who:'Marcus T.',src:'Phone',st:'prep',age:465,prom:'1:02 PM',items:[['1','Patty Melt',['No onion']],['1','Onion rings',['Sub fries · 86’d']]],tot:'$21.76',pay:'Pay at counter'},
    {no:'0429',ch:'pickup',who:'Sam K.',src:'Storefront',st:'prep',age:182,prom:'1:00 PM',items:[['1','The Walter',['No cheese']]],tot:'$12.30',pay:'Card'},
    {no:'0427',ch:'pickup',who:'Dana R.',src:'Storefront',st:'ready',age:658,prom:'12:55 PM',readyAt:'12:52 PM',phone:'(415) 555-0142',visits:6,items:[['2','Double Smash',['Extra pickles']],['1','Fries, large',[]],['1','Black & White shake',[]]],sub:'$41.50',tax:'$3.58',tip:'$4.15',tot:'$49.23',pay:'Apple Pay'},
    {no:'0425',ch:'dine',who:'Table 6',src:'QR at the table',st:'ready',age:750,prom:'12:50 PM',items:[['2','Classic Smash',[]],['1','Fries, small',[]]],tot:'$29.84',pay:'Card'},
    {no:'0423',ch:'delivery',who:'Jay (courier)',src:'Storefront',st:'out',age:1320,prom:'12:58 PM',items:[['2','Double Smash',[]],['2','Fries, large',[]],['1','Shake',[]]],tot:'$61.02',pay:'Card'},
  ]
};
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function shell(active,body,{panel=''}={}){
  const nav=[['today','layout-dashboard','Today'],['orders','receipt-text','Orders',S.orders.filter(o=>o.st!=='out').length],['kitchen','chef-hat','Kitchen display'],['menu','utensils','Menu'],['customers','users','Customers'],['promos','ticket-percent','Promotions'],['reports','chart-column','Reports']];
  const nav2=[['storefront','store','Storefront'],['settings','settings','Settings']];
  const n=a=>a.map(([k,i,l,c])=>`<a class="nv ${k===active?'on':''}" href="#${k}">${I(i)}${l}${c?`<span class="ct">${c}</span>`:''}</a>`).join('');
  return `<div class="shell"><nav class="sb" aria-label="Order Up!">
  <div style="padding:2px 8px">${WM(22)}</div>
  <button class="loc"><span class="av">L&amp;D</span><span style="display:flex;flex-direction:column;line-height:1.25"><b style="font-weight:600">Lou &amp; Dot’s</b><span style="font-size:12px;color:var(--mu)">2190 Mission St</span></span>${I('chevron-down','')}</button>
  ${n(nav)}<div class="sbh">Your restaurant</div>${n(nav2)}
  <a href="#signin" title="Sign out" style="margin-top:auto;display:flex;align-items:center;gap:10px;padding:10px 8px;border-top:1px solid var(--ln)"><span class="av2">DL</span><span style="display:flex;flex-direction:column;line-height:1.25;font-size:13px"><b style="font-weight:600">Dot L.</b><span style="color:var(--mu);font-size:12px">Owner · Kitchen plan</span></span><span style="margin-left:auto;color:var(--mu2)">${I('log-out')}</span></a></nav><div class="main"><div class="tb"><div class="srch">${I('search')}Search orders, guests, items<span class="kbd">⌘K</span></div>
  <span style="margin-left:auto;display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:500"><span class="sw"></span>Accepting orders</span>
  <span class="pill" style="background:var(--grl);color:var(--gr)">${I('wifi','')} Printer online</span>
  <button class="ib" aria-label="Notifications">${I('bell')}</button></div>
  <div class="mbody" style="flex:1;display:flex;min-height:0">${body}${panel}</div></div></div>`;
}
function stateOf(o){return {new:['New','var(--or)'],prep:['Preparing','var(--bl)'],ready:['Ready','var(--gr)'],out:['Out for delivery','#8F8E89']}[o.st]}
function ocard(o){
  const late=o.late, warn=o.age>540&&!late&&o.st==='prep';
  const nItems=o.items.reduce((a,b)=>a+ +b[0],0);
  return `<button class="oc ${S.sel===o.no?'sel':''}" data-o="${o.no}">
  <span class="r1"><span class="no dot">${o.no}</span><span class="tm ${late?'late':warn?'warn':''} num">${I('timer')}${late?`${late} min late`:mmss(o.age)}</span></span>
  <span><span class="who" style="display:block">${o.who}</span><span class="meta">${I(CH[o.ch].i)}${CH[o.ch].l} · ${o.src}</span></span>
  <span class="its">${o.items.slice(0,2).map(([q,n,m])=>`<span>${q} ${n}${m.length?`<em>${m[0]}</em>`:''}</span>`).join('')}${o.items.length>2?`<span class="more">and ${o.items.length-2} more</span>`:''}</span>
  <span class="ft"><span>${nItems} item${nItems>1?'s':''}, ${o.tot}</span><span>Due ${o.prom.replace(' PM','')}</span></span></button>`;
}
function ordersView(){
  const cols=[['new','New','var(--or)'],['prep','Preparing','var(--bl)'],['ready','Ready','var(--gr)'],['out','Out for delivery','#8F8E89']];
  const board=cols.map(([k,l,c])=>{const os=S.orders.filter(o=>o.st===k);return `<section aria-label="${l}"><div class="colh"><span class="dot" style="background:${c}"></span>${l}<span class="n">${os.length}</span>${k==='new'?`<button class="btn sm" style="margin-left:auto" data-act="accept">Accept all</button>`:''}</div>${os.map(ocard).join('')}</section>`}).join('');
  const body=`<div class="pg"><div class="ph"><div><h1>Orders</h1><p>Tuesday, Dec 8 · lunch · 64 orders so far</p></div><div style="display:flex;gap:8px"><button class="btn">${I('pause')}Pause new orders</button><button class="btn p">${I('plus')}New order</button></div></div>
  <div class="fbar" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div class="tabs" style="border:0">${[['active','Active',7],['sched','Scheduled',2],['done','Completed',57]].map(([k,l,n])=>`<span class="tab ${S.tab===k?'on':''}">${l}<span class="n">${n}</span></span>`).join('')}</div>
  <div style="display:flex;gap:6px">${[['all','All channels'],['pickup','Pickup'],['delivery','Delivery'],['dine','Dine-in']].map(([k,l])=>`<span class="chip ${S.fil===k?'on':''}">${l}</span>`).join('')}</div></div>
  <div class="board">${board}</div></div>`;
  return shell('orders',body,{panel:detail(S.orders.find(o=>o.no===S.sel))});
}
function detail(o){
  if(!o) return '';
  const [sl,sc]=stateOf(o);
  return `<aside class="dp" aria-label="Order #${o.no}"><div class="hd"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="display:flex;align-items:center;gap:10px"><span style="font-size:22px;font-weight:650">#${o.no}</span><span class="pill" style="background:color-mix(in srgb,${sc} 13%,#fff);color:${sc}">${I(o.st==='ready'?'circle-check':'timer')}${sl}${o.readyAt?' · '+o.readyAt:''}</span></div><div style="color:var(--mu);margin-top:4px">${CH[o.ch].l} · ${o.src}${o.no==='0427'?' · placed 12:41 PM':''}</div></div><div style="display:flex;gap:6px"><button class="ib" aria-label="Print ticket">${I('printer')}</button><button class="ib" aria-label="More">${I('ellipsis')}</button></div></div></div>
  <div class="bd"><dl class="kv" style="margin:0"><dt>Guest</dt><dd><b style="font-weight:600">${o.who}</b>${o.visits?` · ${o.visits}th order`:''}</dd>${o.phone?`<dt>Phone</dt><dd>${o.phone}</dd>`:''}<dt>Promised</dt><dd>${o.prom} · ${o.late?o.late+' min late':'on time'}</dd><dt>Payment</dt><dd>${o.pay}${o.pay==='Pay at counter'?'':' · paid'}</dd><dt>Updates</dt><dd>Text messages on</dd></dl>
  <div><div style="font-weight:600;margin-bottom:4px">Items</div>${o.items.map(([q,n,m])=>`<div class="li"><span style="display:flex;gap:10px"><span class="q">${q}×</span><span>${n}${m.map(x=>`<br><span class="mod">${x}</span>`).join('')}</span></span><span class="num">${{'Double Smash':'$29.00','Fries, large':'$5.50','Black & White shake':'$7.00'}[n]||''}</span></div>`).join('')}
  ${o.sub?`<div class="li" style="color:var(--mu)"><span>Subtotal · tax · tip</span><span class="num">${o.sub} · ${o.tax} · ${o.tip}</span></div><div class="li" style="font-weight:650"><span>Total</span><span class="num">${o.tot}</span></div>`:`<div class="li" style="font-weight:650"><span>Total</span><span class="num">${o.tot}</span></div>`}</div>
  <div><div style="font-weight:600;margin-bottom:10px">Activity</div><ul class="tl">
${o.no==='0427'?`   <li><span class="b">${I('check')}</span><span><b style="font-weight:600">Placed</b> on the storefront<br><span style="color:var(--mu)">12:41 PM</span></span></li>
   <li><span class="b">${I('check')}</span><span><b style="font-weight:600">Accepted automatically</b>, printed on Grill<br><span style="color:var(--mu)">12:41 PM</span></span></li>
   <li><span class="b">${I('check')}</span><span><b style="font-weight:600">Bumped</b> on the kitchen display<br><span style="color:var(--mu)">12:52 PM · 11 min on the line</span></span></li>
   <li><span class="b">${I('message-square')}</span><span><b style="font-weight:600">Text sent</b>: “Your order #${o.no} is up! Come to the counter.”<br><span style="color:var(--mu)">12:52 PM · delivered</span></span></li>`:`   <li><span class="b">${I('check')}</span><span><b style="font-weight:600">Placed</b> ${o.src==='Phone'?'by phone':o.src==='QR at the table'?'from the table QR':'on the storefront'}<br><span style="color:var(--mu)">${mmss(o.age)} ago</span></span></li>
   <li><span class="b">${I(o.st==='new'?'clock':'check')}</span><span><b style="font-weight:600">${o.st==='new'?'Waiting to be accepted':'Accepted, printed on Grill'}</b><br><span style="color:var(--mu)">Due ${o.prom}</span></span></li>`}</ul></div></div>
  <div class="ft"><button class="btn d" style="flex:1" data-act="picked">${o.st==='ready'?(o.ch==='dine'?'Mark as served':'Mark as picked up'):o.st==='new'?'Accept order':o.st==='out'?'Mark as delivered':'Mark as ready'}</button><button class="btn">Refund</button></div></aside>`;
}
const KT=[
 {n:'0426',ch:'Delivery',w:'Ana P.',x:'Courier at 12:58',t:'16:10',cls:'late',items:[['2','Double Smash',['Bacon','Well done']],['1','Patty Melt',[]],['1','Fries, large',[]]],note:'4 min late'},
 {n:'0427',ch:'Pickup',w:'Dana R.',x:'Due 12:55',t:'10:58',cls:'warn',items:[['2','Double Smash',['Extra pickles']],['1','Fries, large',[]],['1','B&amp;W shake',['Shake station']]]},
 {n:'0428',ch:'Phone',w:'Marcus T.',x:'Due 1:02',t:'7:45',cls:'',items:[['1','Patty Melt',['No onion']],['1','Onion rings',['86’d, sub fries']]]},
 {n:'0429',ch:'Pickup',w:'Sam K.',x:'Due 1:00',t:'3:02',cls:'',items:[['1','The Walter',['No cheese']]]},
 {n:'0433',ch:'Table 4',w:'QR order',x:'Due 1:06',t:'0:40',cls:'',items:[['3','Classic Smash',['1 no pickles']],['3','Fountain soda',[]]]},
 {n:'0434',ch:'Pickup',w:'Lena W.',x:'Due 1:05',t:'0:12',cls:'',items:[['2','Double Smash',[]]]},
 {n:'0435',ch:'Delivery',w:'Theo B.',x:'Courier at 1:15',t:'0:05',cls:'',items:[['1','The Walter',['Fried egg']],['2','Fries, small',[]]]},
];
function kTicket(k,{bumpOn=false}={}){
  const n=k.items.reduce((a,b)=>a+ +b[0],0);
  return `<article class="kt2 ${k.cls}" aria-label="Ticket ${k.n}, ${k.ch}, ${k.w}"><span class="mb" aria-hidden="true"></span>
   <header><span class="n dot">${k.n}</span><span class="t dot num">${k.t}</span></header>
   <div class="sub"><b>${k.ch}</b><span>${k.w}</span></div>
   <div class="sub2"><span>${k.note||k.x}</span><span>${n} ${n>1?'items':'item'}</span></div>
   ${k.items.map(([q,nm,m],i)=>`<div class="it ${S.done[k.n+'-'+i]?'done':''}" role="button" tabindex="0" aria-pressed="${!!S.done[k.n+'-'+i]}" data-done="${k.n}-${i}"><span class="q">${q}</span><span>${nm}${m.map(x=>`<span class="m">${x}</span>`).join('')}</span></div>`).join('')}
   <button class="bump ${bumpOn?'on':''}" data-bump="${k.n}">Bump</button></article>`;
}
function kdsView(){
  const live=KT.filter(k=>!S.bumped.includes(k.n));
  const up=[['0427','Dana R.','Pickup','12:52'],['0425','Table 6','Dine-in','12:50'],['0421','Rosa M.','Pickup','12:44']].filter(u=>u[0]!=='0427'||true);
  const bumped=S.bumped.map(n=>KT.find(k=>k.n===n)).filter(Boolean).map(k=>[k.n,k.w,k.ch,'12:47']);
  return `<div class="kds"><div class="kh">${WM(26,'#FFFFFF','#F5361B')}<span class="kst">Grill</span>
  <div class="kseg" role="group" aria-label="Stations"><span class="on">All ${live.length}</span><span>Grill ${Math.max(0,live.length-1)}</span><span>Fry 4</span><span>Shakes 1</span></div>
  <div class="kr"><span>Average ticket <b class="num">11:40</b></span><span class="lt">1 late</span><span class="clk dot">12:47</span></div></div>
  <div class="krail"><div class="rail" aria-hidden="true"></div><div class="krow">${live.map(k=>kTicket(k)).join('')||'<p class="kempty">All caught up. New tickets hang here.</p>'}</div></div>
  <div class="kpass"><div class="kph"><b>Up at the pass</b><span>Bumped and waiting for the guest</span></div><div class="kpl">${[...bumped,...up].map(([n,w,c,t])=>`<div class="kpc"><span class="dot">${n}</span><span><b>${w}</b><br>${c}, up at ${t}</span></div>`).join('')}</div>
  <div class="kph" style="margin-top:22px"><b>Coming up</b><span>Scheduled orders print 20 minutes before they’re due</span></div><div class="kpl">${[['0439','Office lunch, 14 items','1:30'],['0441','Priya S., pickup','1:45']].map(([n,w,t])=>`<div class="kpc dim"><span class="dot">${n}</span><span><b>${w}</b><br>Prints at ${t}</span></div>`).join('')}</div></div>
  <div class="kf"><span>Oldest on the left. Tap an item when it’s done. ${S.bumped.length?`<button data-act="recall" class="rec">Recall #${S.bumped[S.bumped.length-1]}</button>`:''}</span><span>${I('wifi')} Online, printing to Grill</span></div></div>`;
}
const MENU=[
 {k:'double',n:'Double Smash',c:'Burgers',p:'$14.00',on:true,sold:'412 this month'},
 {k:'walter',n:'The Walter',c:'Burgers',p:'$11.00',on:true,sold:'268 this month'},
 {k:'melt',n:'Patty Melt',c:'Burgers',p:'$13.50',on:true,sold:'190 this month'},
 {k:'veg',n:'Black Bean Smash',c:'Burgers',p:'$12.50',on:true,sold:'74 this month'},
 {k:'fries',n:'Fries',c:'Sides',p:'$4.00 – $5.50',on:true,sold:'530 this month'},
 {k:'rings',n:'Onion rings',c:'Sides',p:'$6.00',on:false,sold:'86’d until tomorrow'},
 {k:'shake',n:'Black & White shake',c:'Shakes',p:'$7.00',on:true,sold:'201 this month'},
];
function menuView(){
  const rows=MENU.map(m=>`<tr class="${m.k===S.mid?'sel':''}"><td style="width:36px;color:#B5B4AF">${I('grip-vertical')}</td><td><div style="display:flex;align-items:center;gap:12px">${fimg(m.n,44,'#FFEDE7')}<span><b style="font-weight:600">${m.n}</b><br><span style="color:var(--mu);font-size:12.5px">${m.sold}</span></span></div></td><td style="color:var(--mu)">${m.c}</td><td class="num">${m.p}</td><td><span style="display:inline-flex;align-items:center;gap:8px"><button class="sw ${m.on?'':'off'}" data-av="${m.k}" aria-pressed="${m.on}" aria-label="${m.n} available" style="border:0;cursor:pointer"></button><span style="font-size:13px;color:${m.on?'var(--tx)':'var(--rd)'}">${m.on?'Available':'86’d'}</span></span></td></tr>`).join('');
  const mo=(n,p,on=true,x='')=>`<div class="mo"><span style="color:#B5B4AF">${I('grip-vertical')}</span><span style="flex:1">${n}${x}</span><span class="num" style="color:var(--mu)">${p}</span><span class="sw ${on?'':'off'}"></span></div>`;
  const body=`<div class="pg"><div class="ph"><div><h1>Menu</h1><p>All-day menu · 24 items · shown on your storefront, QR menu and kitchen display</p></div><div style="display:flex;gap:8px"><button class="btn">${I('calendar')}Schedules</button><button class="btn">${I('eye')}Preview storefront</button><button class="btn p">${I('plus')}Add item</button></div></div>
  <div class="g-menu" style="display:grid;grid-template-columns:200px minmax(0,1fr);gap:16px;align-items:start">
  <div class="card" style="padding:6px">${[['Burgers',6],['Sides',5],['Shakes',4],['Drinks',6],['Kids',3]].map(([n,k],i)=>`<a class="nv ${i===0?'on':''}">${n}<span style="margin-left:auto;color:var(--mu2);font-size:12.5px">${k}</span></a>`).join('')}<a class="nv" style="color:var(--mu)">${I('plus')}Add category</a></div>
  <div class="card" style="overflow:hidden"><table class="mt"><thead><tr><th></th><th>Item</th><th>Category</th><th>Price</th><th>Availability</th></tr></thead><tbody>${rows}</tbody></table></div></div></div>`;
  const panel=`<aside class="dp" style="width:420px;flex-basis:420px" aria-label="Edit Double Smash"><div class="hd" style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:17px;font-weight:650">Double Smash</span><button class="ib" aria-label="Close">${I('x')}</button></div>
  <div class="bd">
   <button style="all:unset;cursor:pointer;height:120px;border:1.5px dashed var(--ln2);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--mu)">${I('upload')}<span style="font-size:13px">Add a photo · items with photos sell more on the storefront</span></button>
   <div style="display:grid;grid-template-columns:1fr 110px;gap:10px"><label class="fld">Name<span class="inp">Double Smash</span></label><label class="fld">Price<span class="inp num">$14.00</span></label></div>
   <label class="fld">Description<span class="inp" style="height:auto;padding:9px 11px;line-height:1.45">Two smashed patties, American cheese, pickles and Dot’s sauce on a toasted potato bun.</span></label>
   <div class="mg"><div class="mh"><b style="font-weight:600;flex:1">Cheese</b><span class="rule">Required · pick 1</span></div>${mo('American','Included')}${mo('Sharp cheddar','+$1.00')}${mo('No cheese','$0.00')}</div>
   <div class="mg"><div class="mh"><b style="font-weight:600;flex:1">Extras</b><span class="rule">Optional · up to 4</span></div>${mo('Bacon','+$2.50')}${mo('Extra pickles','+$0.50')}${mo('Grilled onions','+$1.00',false,` <span style="color:var(--rd);font-size:12.5px">· 86’d until 3:00 PM</span>`)}${mo('Fried egg','+$2.00')}</div>
   <button class="btn" style="align-self:flex-start">${I('plus')}Add an option group</button>
   <div style="display:flex;gap:16px;font-size:13px;color:var(--mu)"><span>Kitchen station: <b style="color:var(--tx);font-weight:600">Grill</b></span><span>Tax: <b style="color:var(--tx);font-weight:600">Prepared food 8.625%</b></span></div></div>
  <div class="ft"><button class="btn p" style="flex:1">Save changes</button><button class="btn">${I('circle-alert')}86 this item</button></div></aside>`;
  return shell('menu',body,{panel});
}
function todayView(){
  const bars=[3,4,6,9,14,18,17,12,8,5];
  const max=20, W=640, H=200, bw=44;
  const chart=`<svg viewBox="0 0 ${W} ${H+28}" style="width:100%;height:auto" role="img" aria-label="Orders per 15 minutes, 11:00 AM to 1:30 PM. Peak of 18 at 12:15. The current slot, 12:45, has 5 so far."><g>${[0,5,10,15,20].map(v=>`<line x1="0" x2="${W}" y1="${H-v/max*H}" y2="${H-v/max*H}" stroke="#EEEDE9"/><text x="0" y="${H-v/max*H-4}" font-size="10" fill="#8F8E89" font-family="Rubik">${v||''}</text>`).join('')}</g>${bars.map((v,i)=>`<rect x="${30+i*61}" y="${H-v/max*H}" width="${bw}" height="${v/max*H}" rx="4" fill="${i===9?'#FF5A1F':'#18181A'}" opacity="${i===9?1:.85}"/><text x="${30+i*61+bw/2}" y="${H+18}" text-anchor="middle" font-size="11" fill="#6B6A66" font-family="Funnel Sans">${['11:00','','11:30','','12:00','','12:30','','1:00',''][i]}</text>`).join('')}<line x1="0" x2="${W}" y1="${H}" y2="${H}" stroke="#18181A"/></svg>`;
  const kpi=(l,v,d,c='up')=>`<div class="card kpi"><span class="l">${l}</span><span class="v num">${v}</span><span class="d ${c}">${d}</span></div>`;
  const body=`<div class="pg"><div class="ph"><div><h1>Today</h1><p>Tuesday, Dec 8 · lunch is on · 12:47 PM</p></div><div style="display:flex;gap:8px"><button class="btn">${I('calendar')}Today</button><button class="btn">${I('external-link')}Open storefront</button></div></div>
  <div class="kpis">${kpi('Net sales','$2,184.50','↑ 12% vs. last Tuesday')}${kpi('Orders','64','↑ 10 vs. last Tuesday')}${kpi('Avg. ticket time','11:40','On target (12:00)','')}${kpi('Late right now','1','#0426 · 4 min over','dn')}</div>
  <div class="g-today" style="display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:14px;align-items:start">
  <div class="card" style="padding:18px 18px 10px"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px"><b style="font-weight:600">Orders every 15 minutes</b><span style="color:var(--mu);font-size:12.5px">Kitchen capacity: 16 per slot</span></div>${chart}</div>
  <div style="display:flex;flex-direction:column;gap:14px">
   <div class="card" style="padding:16px 18px"><b style="font-weight:600">Where orders came from</b>${[['Storefront pickup',31,'#18181A'],['Storefront delivery',20,'#2F5BD3'],['QR at the table',13,'#FF5A1F']].map(([l,v,c])=>`<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>${l}</span><span class="num" style="color:var(--mu)">${v}</span></div><div style="height:6px;background:#F2F1EE;border-radius:3px;margin-top:6px"><div style="width:${v/31*100}%;height:100%;background:${c};border-radius:3px"></div></div></div>`).join('')}</div>
   <div class="card" style="padding:16px 18px"><div style="display:flex;justify-content:space-between"><b style="font-weight:600">86’d right now</b><a href="#menu" style="color:var(--ord);font-weight:600;font-size:13px">Menu</a></div>
   ${[['Onion rings','Since 12:20 PM · hidden on the storefront'],['Grilled onions (option)','Until 3:00 PM']].map(([a,b])=>`<div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px"><span><b style="font-weight:500">${a}</b><br><span style="color:var(--mu);font-size:12.5px">${b}</span></span><button class="btn sm">Back on</button></div>`).join('')}</div>
  </div></div>
  <div class="card" style="padding:18px 18px 0;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-weight:600">On the line right now</b><a href="#kitchen" style="color:var(--ink);font-weight:600;font-size:13px;text-decoration:underline;text-underline-offset:3px">Open the kitchen display</a></div>
  <div class="mrail"><div class="rail" aria-hidden="true"></div><div class="mrow">${KT.map(k=>`<div class="mst ${k.cls}"><span class="mb" aria-hidden="true"></span><span class="n dot">${k.n}</span><span class="t">${k.ch}, ${k.w}</span><span class="mt2 dot">${k.t}</span></div>`).join('')}</div></div></div>
  </div>`;
  return shell('today',body);
}
// storefront settings (white-label)
function sfPhone(){
  return `<div style="width:300px;border:10px solid #18181A;border-radius:40px;overflow:hidden;background:#FBF8F1;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)">${storeMenu(true)}</div>`;
}
function storefrontView(){
  const sw=(c,on)=>`<span style="width:34px;height:34px;border-radius:8px;background:${c};${on?'box-shadow:0 0 0 2px #fff,0 0 0 4px #18181A':''}"></span>`;
  const body=`<div class="pg"><div class="ph"><div><h1>Storefront</h1><p>loudots.com/order · your name, your colors, your menu</p></div><div style="display:flex;gap:8px"><button class="btn">${I('qr-code')}Table QR codes</button><button class="btn p">Publish changes</button></div></div>
  <div class="g-sf" style="display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;align-items:start">
  <div class="card" style="padding:20px;display:flex;flex-direction:column;gap:20px">
   <div style="display:flex;gap:16px;align-items:center"><span style="width:64px;height:64px;border-radius:14px;background:#FFB81C;color:#1F1F23;display:flex;align-items:center;justify-content:center;font-family:Shrikhand,Georgia,serif;font-weight:400;font-size:22px">L&amp;D</span><div><b style="font-weight:600">Logo</b><div style="color:var(--mu);font-size:13px">SVG or PNG, at least 512 px</div></div><button class="btn sm" style="margin-left:auto">${I('upload')}Replace</button></div>
   <div><b style="font-weight:600">Brand color</b><div style="display:flex;gap:10px;margin-top:10px">${sw('#FFB81C',1)}${sw('#1F1F23')}${sw('#E0453A')}${sw('#2E7D4F')}${sw('#3B5BDB')}<span class="inp mono" style="height:34px;margin-left:8px">#FFB81C</span></div></div>
   <div><b style="font-weight:600">Headline font</b><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px">${[['Shrikhand','Shrikhand,Georgia,serif',1],['Grotesk','Rubik,sans-serif',0],['Slab','Alfa Slab One,Georgia,serif',0]].map(([n,f,on])=>`<span style="border:${on?'2px solid #18181A':'1px solid var(--ln2)'};border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:2px"><span style="font-family:${f};font-weight:${on?900:700};font-size:24px">Aa</span><span style="font-size:12.5px;color:var(--mu)">${n}</span></span>`).join('')}</div></div>
   <label class="fld">Welcome line<span class="inp">Burgers, shakes &amp; the late lunch crowd.</span></label>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><label class="fld">Pickup time shown<span class="inp">15–20 min</span></label><label class="fld">Delivery radius<span class="inp">3 miles · $3.99 fee</span></label></div>
   <div style="display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mu);border-top:1px solid var(--ln);padding-top:14px">${I('info')}The storefront shows your brand. Order Up! appears only as a small “Powered by” line at the bottom.</div>
  </div>
  <div style="display:flex;flex-direction:column;align-items:center;gap:10px"><span style="font-size:12.5px;color:var(--mu)">Live preview</span>${sfPhone()}</div></div></div>`;
  return shell('storefront',body);
}
// customer storefront (Lou & Dot's)
const LD={cx:'#8A5E00',c:'#FFB81C',on:'#1F1F23',d:'#1F1F23',b:'#FFFFFF',m:'#FFFFFF',r:'#E0453A',t:'#FFF4D6'};
const ldLogo=(s=28,c='#FFFFFF',a='#F6DE7A')=>`<span role="img" aria-label="Lou &amp; Dot’s" style="font-family:Shrikhand,Georgia,serif;font-weight:400;font-size:${s}px;letter-spacing:-.01em;color:${c};line-height:1;white-space:nowrap">Lou <span style="color:${a}">&amp;</span> Dot’s</span>`;
const IMG={'Double Smash':'hamburger','The Walter':'hamburger','Patty Melt':'sandwich','Black Bean Smash':'hamburger','Fries':'french_fries','Fries, large':'french_fries','Onion rings':'onion','Black & White shake':'soft_ice_cream','Black &amp; White shake':'soft_ice_cream','Fountain soda':'cup_with_straw','Al pastor':'taco','Carnitas':'taco','Rajas con queso':'taco','Pescado':'fried_shrimp','Plato de carnitas':'burrito','Elote':'green_salad','Kids burger':'hamburger'};
const fimg=(n,sz,bg)=>`<span class="ftile" style="width:${sz}px;height:${sz}px;background:${bg}"><img class="fd" src="img/${IMG[n]||'cooking'}.png" alt="" style="width:74%;height:74%"></span>`;
const SM=[
 ['Burgers',[['Double Smash','Two smashed patties, American, pickles, Dot’s sauce.','$14.00','Most ordered'],['The Walter','Single smash, tomato, lettuce. Walt orders it every Friday.','$11.00'],['Patty Melt','Rye, Swiss, grilled onions, a lot of butter.','$13.50'],['Black Bean Smash','House bean patty, cheddar, pickled jalapeños.','$12.50']]],
 ['Sides',[['Fries','Skin-on, salted twice. Small or large.','$4.00'],['Onion rings','Beer-battered, Dot’s sauce on the side.','$6.00','Back tomorrow']]],
];
const LDT={...LD,logo:s=>ldLogo(s,'#1F1F23','#C2410C'),name:'Lou &amp; Dot’s',ini:'L&amp;D',hf:'Shrikhand,Georgia,serif',kind:'Burgers and shakes',addr:'2190 Mission St',open:'Open until 10 PM',cats:['Burgers','Sides','Shakes','Drinks'],hero:'hamburger',menu:SM,pop:[['Double Smash','$14.00'],['Fries','$4.00'],['Patty Melt','$13.50']]};
const PAL={cx:'#C21F63',c:'#E2347A',on:'#FFFFFF',d:'#5A0F2E',b:'#FFD1E2',m:'#FFFFFF',r:'#D2456F',t:'#FDE8F0',logo:s=>`<span style="font-family:'Bagel Fat One',sans-serif;font-size:${s*1.1}px;color:#fff;line-height:1">paloma<span style="color:#FFD1E2">.</span></span>`,name:'Paloma',ini:'p.',hf:"'Bagel Fat One',sans-serif",kind:'Tacos and aguas',addr:'3071 24th St',open:'Open until 11 PM',cats:['Tacos','Plates','Aguas','Sides'],hero:'taco',
 menu:[['Tacos',[['Al pastor','Pork, pineapple, onion and cilantro on corn.','$4.50','Most ordered'],['Carnitas','Slow-cooked pork, salsa verde.','$4.50'],['Rajas con queso','Roasted poblano, crema, Oaxaca cheese.','$4.25'],['Pescado','Beer-battered rockfish, cabbage, chipotle mayo.','$5.25']]],['Plates',[['Plato de carnitas','Rice, beans, tortillas, pickled onion.','$15.00'],['Elote','Grilled corn, cotija, chile.','$5.00','Back tomorrow']]]],pop:[['Al pastor','$4.50'],['Carnitas','$4.50'],['Pescado','$5.25']]};
const pw=()=>`<div style="display:flex;justify-content:center;align-items:center;gap:6px;color:#93939C;font-size:12px;padding:18px 0 6px">Powered by ${WM(13,'#93939C','#93939C')}</div>`;
function storeMenu(mini=false,T=LDT){
  const z=mini?.8:1, P=n=>n*z+'px';
  return `<div class="st" style="font-size:${P(14)};${mini?'height:600px;overflow:hidden;':'min-height:100vh;'}">
  <div style="height:${P(132)};background:${T.c};position:relative;overflow:hidden"><img class="fd" src="img/${T.hero}.png" alt="" style="position:absolute;right:${P(-18)};top:${P(-10)};width:${P(170)};height:${P(170)};transform:rotate(-12deg)"><span style="position:absolute;left:${P(16)};top:${P(14)};width:${P(36)};height:${P(36)};border-radius:50%;background:rgba(255,255,255,.92);display:flex;align-items:center;justify-content:center;color:#1F1F23">${I('arrow-left')}</span></div>
  <div style="padding:0 ${P(18)}"><div style="display:flex;align-items:flex-end;gap:${P(12)};margin-top:${P(-34)};position:relative"><span style="width:${P(72)};height:${P(72)};border-radius:${P(20)};background:${T.c};border:${P(4)} solid #fff;display:flex;align-items:center;justify-content:center;color:${T.on};font-family:${T.hf};font-size:${P(20)};box-shadow:0 6px 14px -6px rgba(0,0,0,.3)">${T.ini}</span></div>
   <h1 style="margin:${P(10)} 0 0;font-family:${T.hf};font-weight:400;font-size:${P(28)};line-height:1.05;color:#1F1F23">${T.name}</h1>
   <div style="color:#6E6E78;margin-top:${P(4)}">${T.kind} · ${T.addr}</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:${P(8)};margin-top:${P(12)}"><span class="pchip on" style="--c:${T.cx};font-size:${P(13.5)};height:${P(36)}">${I('shopping-bag')}Pickup 15–20 min</span><span class="pchip" style="font-size:${P(13.5)};height:${P(36)}">${I('bike')}Delivery 35 min</span></div>
   <div style="font-weight:700;font-size:${P(17)};margin:${P(20)} 0 ${P(10)}">Most ordered</div>
   <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${P(10)}">${T.pop.slice(0,3).map(([n,p])=>`<a href="#store-item" style="min-width:0"><span class="ftile" style="width:100%;aspect-ratio:1;background:${T.t}"><img class="fd" src="img/${IMG[n]||'cooking'}.png" alt="" style="width:72%;height:72%"></span><div style="font-weight:600;margin-top:${P(6)};line-height:1.25;font-size:${P(13.5)}">${n.replace(/&/g,'&amp;')}</div><div style="color:#6E6E78">${p}</div></a>`).join('')}</div>
  </div>
  <nav style="display:flex;gap:${P(22)};padding:0 ${P(18)};margin-top:${P(18)};border-bottom:1px solid #EAEAEE;position:sticky;top:0;background:#fff;z-index:2">${T.cats.map((n,i)=>`<span style="padding:${P(12)} 0;font-weight:600;${i===0?`color:${T.cx};box-shadow:inset 0 -3px 0 ${T.c}`:'color:#7A7A84'}">${n}</span>`).join('')}</nav>
  <div style="padding:0 ${P(18)} ${mini?P(40):'24px'}">${T.menu.map(([cat,items])=>`<h2 style="font-size:${P(19)};font-weight:700;margin:${P(20)} 0 ${P(4)};letter-spacing:-.02em">${cat}</h2>${items.map(([n,d,p,tag])=>`<a href="#store-item" style="display:flex;gap:${P(14)};padding:${P(14)} 0;border-bottom:1px solid #F0F0F3;${tag==='Back tomorrow'?'opacity:.45':''}"><span style="flex:1;min-width:0"><span style="display:flex;align-items:center;gap:${P(8)};flex-wrap:wrap"><b style="font-weight:600;font-size:${P(16)}">${n}</b>${tag?`<span style="font-size:${P(11.5)};font-weight:700;padding:2px 8px;border-radius:999px;${tag==='Back tomorrow'?'background:#F1F1F4;color:#6E6E78':`background:${T.t};color:${T.cx}`}">${tag}</span>`:''}</span><span style="display:block;color:#6E6E78;font-size:${P(13.5)};line-height:1.4;margin-top:${P(3)}">${d}</span><b style="display:block;margin-top:${P(6)};font-weight:600">${p}</b></span><span style="position:relative;flex:0 0 auto">${fimg(n,92*z,T.t)}${tag==='Back tomorrow'?'':`<span style="position:absolute;right:${P(-4)};bottom:${P(-4)};width:${P(30)};height:${P(30)};border-radius:50%;background:#fff;color:${T.cx};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,.18)">${I('plus')}</span>`}</span></a>`).join('')}`).join('')}
  ${pw()}</div>
  ${mini?'':`<div class="bagfade"></div><a href="#store-checkout" style="position:sticky;margin:0 14px;bottom:14px;height:58px;border-radius:999px;background:${T.c};color:${T.on};display:flex;align-items:center;justify-content:space-between;padding:0 10px 0 22px;font-weight:600;font-size:16px;box-shadow:0 12px 24px -10px rgba(20,36,122,.55)"><span>View bag</span><span style="display:flex;align-items:center;gap:10px">$41.50<span style="background:${T.on};color:${T.c};border-radius:999px;min-width:38px;height:38px;display:flex;align-items:center;justify-content:center;font-weight:700">4</span></span></a>`}
  </div>`;
}
function storeItem(T=LDT){
  const opt=(t,on,price,type='r',dis=false)=>`<label style="display:flex;align-items:center;gap:12px;min-height:58px;border-bottom:1px solid #F0F0F3;${dis?'opacity:.45':''}"><span style="flex:1;${on?'font-weight:600':''}">${t}<br><span style="color:#6E6E78;font-weight:400;font-size:13.5px">${price}</span></span><span style="width:24px;height:24px;border:2px solid ${on?T.c:'#C9C9D0'};${type==='r'?'border-radius:50%':'border-radius:7px'};display:flex;align-items:center;justify-content:center;${on&&type!=='r'?`background:${T.c}`:''}">${on?(type==='r'?`<span style="width:12px;height:12px;border-radius:50%;background:${T.c}"></span>`:`<span style="color:${T.on}">${I('check')}</span>`):''}</span></label>`;
  const gh=(t,s,req)=>`<div style="display:flex;justify-content:space-between;align-items:center;background:#F5F5F7;margin:0 -20px;padding:14px 20px"><span><b style="font-weight:700;font-size:16px">${t}</b><br><span style="color:#6E6E78;font-size:13px">${s}</span></span>${req?'<span style="font-size:11.5px;font-weight:700;background:#1F1F23;color:#fff;padding:4px 9px;border-radius:999px">Required</span>':''}</div>`;
  return `<div class="st" style="min-height:100vh;display:flex;flex-direction:column">
  <div style="height:300px;background:${T.t};position:relative;display:flex;align-items:center;justify-content:center"><img class="fd" src="img/hamburger.png" alt="" style="width:230px;height:230px"><a href="#store" aria-label="Back" style="position:absolute;left:16px;top:16px;width:40px;height:40px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.12)">${I('arrow-left')}</a></div>
  <div style="padding:20px 20px 8px;flex:1">
  <h1 style="margin:0;font-size:26px;font-weight:700;letter-spacing:-.025em">Double Smash</h1>
  <p style="margin:8px 0 0;color:#6E6E78;line-height:1.45">Two smashed patties, American cheese, pickles and Dot’s sauce on a toasted potato bun.</p>
  <div style="display:flex;align-items:center;gap:10px;margin:12px 0 18px"><b style="font-size:18px;font-weight:600">$14.00</b><span style="font-size:12px;font-weight:700;background:${T.t};color:${T.cx};padding:3px 9px;border-radius:999px">Most ordered</span></div>
  ${gh('Cheese','Choose 1',1)}${opt('American',1,'Included')}${opt('Sharp cheddar',0,'+ $1.00')}
  ${gh('Extras','Choose up to 4',0)}${opt('Bacon',0,'+ $2.50','c')}${opt('Extra pickles',1,'+ $0.50','c')}${opt('Grilled onions',0,'Back at 3 PM','c',true)}${opt('Fried egg',0,'+ $2.00','c')}
  <label style="display:block;margin-top:18px;font-weight:600">Anything for the kitchen?<span style="display:block;margin-top:8px;border:1px solid #DCDCE2;border-radius:14px;padding:13px;font-weight:400;color:#93939C">Allergies, cooked well done…</span></label></div>
  <div style="padding:12px 16px 16px;display:flex;gap:10px;border-top:1px solid #EAEAEE;background:#fff;position:sticky;bottom:0"><span style="display:flex;align-items:center;border:1px solid #DCDCE2;border-radius:999px;height:56px;padding:0 12px;gap:12px;color:${T.cx};flex:0 0 auto">${I('minus')}<b style="font-size:17px;color:#1F1F23">2</b>${I('plus')}</span><a href="#store-checkout" style="flex:1;min-width:0;height:56px;border-radius:999px;background:${T.c};color:${T.on};display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 18px;font-weight:600;font-size:16px;white-space:nowrap"><span>Add to bag</span><span>$29.00</span></a></div></div>`;
}
function storeCheckout(T=LDT){
  const r=(a,b,s='')=>`<div style="display:flex;justify-content:space-between;padding:4px 0;${s}"><span>${a}</span><span>${b}</span></div>`;
  return `<div class="st" style="min-height:100vh;display:flex;flex-direction:column;background:#F5F5F7">
  <header style="display:flex;align-items:center;gap:10px;padding:14px 16px;background:#fff"><a href="#store" aria-label="Back" style="width:40px;height:40px;display:flex;align-items:center;justify-content:center">${I('arrow-left')}</a><b style="font-size:18px;font-weight:700;flex:1;text-align:center;margin-right:40px">Your bag</b></header>
  <div style="padding:12px;display:flex;flex-direction:column;gap:10px;flex:1">
  <div class="sc" id="bagrest"><div style="display:flex;align-items:center;gap:12px"><span style="width:44px;height:44px;border-radius:12px;background:${T.c};color:${T.on};display:flex;align-items:center;justify-content:center;font-family:${T.hf};font-size:14px">${T.ini}</span><span style="flex:1"><b style="font-weight:600">${T.name}</b><br><span style="color:#6E6E78;font-size:13.5px">Pickup at ${T.addr}, around 12:55 PM</span></span></div></div>
  <div class="sc" id="bagitems">${[['Double Smash','American, extra pickles','$29.00',2],['Fries, large','','$5.50',1],['Black & White shake','','$7.00',1]].map(([a,b,c,q])=>`<div style="display:flex;gap:12px;align-items:center;padding:8px 0">${fimg(a,56,T.t)}<span style="flex:1"><b style="font-weight:600">${a.replace(/&/g,'&amp;')}</b>${b?`<br><span style="font-size:13px;color:#6E6E78">${b}</span>`:''}<br><span style="font-weight:600">${c}</span></span><span style="display:flex;align-items:center;gap:12px;border:1px solid #DCDCE2;border-radius:999px;height:36px;padding:0 10px;color:${T.cx}">${I('minus')}<b style="color:#1F1F23">${q}</b>${I('plus')}</span></div>`).join('')}<a href="#store" style="display:block;text-align:center;color:${T.cx};font-weight:600;padding:10px 0 2px">Add more items</a></div>
  <div class="sc" id="tip"><b style="font-weight:600">Tip the kitchen</b><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px">${['None','10%','15%','20%'].map((t,i)=>`<span style="height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-weight:600;${i===1?`background:${T.c};color:${T.on}`:'border:1px solid #DCDCE2'}">${t}</span>`).join('')}</div>
  <div style="display:flex;gap:10px;align-items:center;margin-top:14px;font-size:14.5px"><span style="width:22px;height:22px;border-radius:7px;background:${T.c};color:${T.on};display:flex;align-items:center;justify-content:center">${I('check')}</span>Text me at (415) 555-0142 when it’s ready</div></div>
  <div class="sc" style="color:#6E6E78">${r('Subtotal','$41.50')}${r('Tax','$3.58')}${r('Tip','$4.15')}${r('<b style="color:#1F1F23;font-weight:700">Total</b>','<b style="color:#1F1F23;font-weight:700">$49.23</b>','font-size:17px;padding-top:8px')}</div></div>
  <div style="padding:12px 16px 14px;display:flex;flex-direction:column;gap:10px;background:#fff"><a href="#store-status" style="height:56px;border-radius:999px;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:17px">Pay with Apple Pay</a><a href="#store-status" style="height:52px;border-radius:999px;background:${T.c};color:${T.on};display:flex;align-items:center;justify-content:center;font-weight:600">Pay with card</a>${pw()}</div></div>`;
}
function storeStatus(T=LDT){
  const steps=[['Order received','12:41 PM',1],['On the grill','12:43 PM',1],['Up at the counter','12:52 PM',1],['Picked up','',0]];
  return `<div class="st" style="min-height:100vh;display:flex;flex-direction:column;background:#F5F5F7">
  <div style="background:${T.c};color:${T.on};padding:18px 20px 28px;position:relative;overflow:hidden"><div style="display:flex;justify-content:space-between;align-items:center">${T.logo(20)}<span style="font-size:14px;font-weight:600">Order #0427</span></div>
  <img class="fd" src="img/hamburger.png" alt="" style="position:absolute;right:14px;bottom:18px;width:86px;height:86px;transform:rotate(10deg)">
  <div style="margin-top:26px;font-size:14px;font-weight:600;opacity:.75">Ready at 12:52 PM</div><h1 style="margin:6px 0 0;font-size:36px;line-height:1;font-weight:800;letter-spacing:-.04em;max-width:calc(100% - 110px);position:relative">Dana, your order is up!</h1></div>
  <div style="padding:12px;display:flex;flex-direction:column;gap:10px;flex:1;margin-top:-8px">
  <div class="sc"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${steps.map(s=>`<span style="height:6px;border-radius:3px;background:${s[2]?T.c:'#E2E2E8'}"></span>`).join('')}</div>
   <p style="margin:14px 0 4px;font-size:15.5px;line-height:1.45">Come to the counter and say your name. It’s in a bag sealed with <b>#0427</b>.</p>
   <ol style="list-style:none;margin:8px 0 0;padding:0">${steps.map(([t,s,d])=>`<li style="display:flex;gap:12px;padding:8px 0;align-items:center"><span style="width:22px;height:22px;border-radius:50%;flex:0 0 auto;${d?`background:${T.c};color:${T.on}`:'border:2px solid #D5D5DB'};display:flex;align-items:center;justify-content:center">${d?I('check'):''}</span><span style="flex:1;${d?'font-weight:600':'color:#93939C'}">${t}</span><span style="color:#6E6E78;font-size:13.5px">${s||'Waiting for you'}</span></li>`).join('')}</ol></div>
  <div class="sc"><b style="font-weight:600">2 Double Smash, 1 large fries, 1 Black &amp; White shake</b><div style="color:#6E6E78;margin-top:2px">$49.23, paid with Apple Pay</div></div>
  <a href="#" class="sc" style="display:flex;align-items:center;gap:12px;font-weight:600;color:${T.cx}">${I('map')}Directions to ${T.addr}<span style="margin-left:auto">${I('chevron-right')}</span></a>
  ${pw()}</div></div>`;
}
const GROUP={site:'site',pricing:'pricing',help:'site',signin:'orders',forgot:'orders',signup:'site',today:'orders',orders:'orders',menu:'orders',storefront:'orders',customers:'orders',promos:'orders',reports:'orders',settings:'orders',kitchen:'kitchen',store:'store','store-item':'store','store-checkout':'store','store-status':'store','store-paloma':'store'};
function render(){
  const r=(location.hash.slice(1)||'site');
  const V={site:siteView,pricing:pricingView,today:todayView,orders:ordersView,kitchen:kdsView,menu:menuView,storefront:storefrontView,store:()=>storeMenu(),'store-item':()=>storeItem(),'store-checkout':()=>storeCheckout(),'store-status':()=>storeStatus(),'store-paloma':()=>storeMenu(false,PAL),signin:signinView,forgot:forgotView,signup:signupView,help:helpView,customers:customersView,promos:promosView,reports:reportsView,settings:settingsView};
  const h=(Object.hasOwn(V,r)?V[r]:ordersView)();
  const g=Object.hasOwn(GROUP,r)?GROUP[r]:'orders';
  const sw=new URLSearchParams(location.search).has('shot')?'':`<nav class="dsw" aria-label="Demo views">${[['site','Website'],['pricing','Pricing'],['orders','Restaurant'],['kitchen','Kitchen'],['store','Guest']].map(([k,l])=>`<a href="#${k}" class="${g===k?'on':''}" ${g===k?'aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
  document.getElementById('app').innerHTML=(g==='store'?`<div class="stwrap">${h}</div>`:h)+sw;
  document.body.dataset.g=g;
  bind();
}
function bind(){
  const $=q=>document.querySelectorAll(q);
  $('[data-o]').forEach(b=>b.onclick=()=>{S.sel=b.dataset.o;render();});
  $('[data-bump]').forEach(b=>b.onclick=()=>{S.bumped.push(b.dataset.bump);render();});
  $('[data-done]').forEach(b=>b.onclick=()=>{const k=b.dataset.done;S.done[k]=!S.done[k];render();});
  $('[data-av]').forEach(b=>b.onclick=()=>{const m=MENU.find(x=>x.k===b.dataset.av);m.on=!m.on;render();});
  $('[data-act="accept"]').forEach(b=>b.onclick=()=>{S.orders.forEach(o=>{if(o.st==='new')o.st='prep'});render();});
  $('[data-act="picked"]').forEach(b=>b.onclick=()=>{const o=S.orders.find(o=>o.no===S.sel);if(!o)return;const nx={new:'prep',prep:'ready'}[o.st];if(nx){o.st=nx;if(nx==='ready')o.readyAt='12:47 PM';}else{S.orders=S.orders.filter(x=>x!==o);S.sel=(S.orders.find(x=>x.st==='ready')||S.orders[0]||{}).no;}render();});
  $('[data-act="su-next"]').forEach(b=>b.onclick=()=>{S.su=Math.min(4,S.su+1);render();scrollTo(0,0);});
  $('[data-act="su-back"]').forEach(b=>b.onclick=()=>{S.su=Math.max(1,S.su-1);render();scrollTo(0,0);});
  $('[data-act="recall"]').forEach(b=>b.onclick=()=>{S.bumped.pop();render();});
}
addEventListener('hashchange',()=>{render();scrollTo(0,0)});

