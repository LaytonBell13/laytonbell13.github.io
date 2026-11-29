const SECTIONS=[
  ["iran","US–Iran","Foreign relations"],["nk","US–North Korea","Foreign relations"],["russia","US–Russia","Foreign relations"],
  ["ukraine","US–Ukraine","Foreign relations"],["ukrwar","Ukraine war","Foreign relations"],["china","US–China","Foreign relations"],
  ["taiwan","Taiwan Strait","Foreign relations"],["israel","Israel / Gaza / Lebanon","Foreign relations"],
  ["indpak","India–Pakistan","Foreign relations"],["latam","Venezuela / Latin America","Foreign relations"],
  ["global","US global standing","Foreign relations"],
  ["attacks","Attack indicators","Homeland"],["cyber","Cyberattacks","Homeland"],["outages","Outages","Homeland"],
  ["weather","Severe weather / disasters","Homeland"],["grid","Power grid / infrastructure","Homeland"],
  ["health","Public health","Homeland"],["border","Border / immigration","Homeland"],
  ["markets","Markets under stress","Signals"],["predict","Prediction markets","Signals"],
  ["flights","Military air / naval moves","Signals"],["space","Space / nuclear","Signals"],
  ["pizzint","Pizza Index","Signals"],["ufo","UFO / UAP","Signals"],
  ["media","Media / entertainment","Signals"]];
const STATUS={new:"NEW",quiet:"QUIET",unreadable:"NO DATA",unchecked:"NOT CHECKED",alert:"ALERT"};
const $=id=>document.getElementById(id);
let reports=[], selected=null, openSet=null, lastAutoFor=null;

function loadOpen(){try{const v=JSON.parse(localStorage.getItem("wd-open")||"null");return Array.isArray(v)?new Set(v):null}catch(e){return null}}
function saveOpen(){try{localStorage.setItem("wd-open",JSON.stringify([...openSet]))}catch(e){}}
openSet=loadOpen();

const CALM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const GLYPHS="█▓▒░<>/\\|#$%&@*+=?01ABCDEFXZ";
function scramble(node,final,ms){
  if(CALM||!node){if(node)node.textContent=final;return}
  const start=performance.now();
  (function tick(t){
    const p=Math.min(1,(t-start)/ms),fixed=Math.floor(p*final.length);
    let s=final.slice(0,fixed);
    for(let i=fixed;i<final.length;i++)s+=final[i]===" "?" ":GLYPHS[Math.floor(Math.random()*GLYPHS.length)];
    node.textContent=s;
    if(p<1)requestAnimationFrame(tick);
  })(start);
}
scramble(document.querySelector("#title .w1"),"Ghost",700);
setTimeout(()=>scramble(document.querySelector("#title .w2"),"Grid",600),250);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);return e}
function fmt(iso,opts){try{return new Date(iso).toLocaleString([],opts||{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}catch(e){return String(iso||"")}}
function safeUrl(u){return typeof u==="string"&&u.startsWith("https://")?u:null}

function itemNode(it){
  const li=el("li");
  li.append(el("p","item-text",it.text||""));
  const m=el("div","meta");
  if(it.time)m.append(el("span",null,it.time));
  const u=safeUrl(it.url);
  if(u){const a=el("a",null,(it.source||"Source")+" ↗");a.href=u;a.target="_blank";a.rel="noopener";m.append(a)}
  else if(it.source)m.append(el("span",null,it.source));
  if(it.flag)m.append(el("span","flag",it.flag));
  li.append(m);return li;
}

const TIER={pulse:"HOURLY",sweep:"4-HOUR",daily:"DAILY",mars:"MARS",jupiter:"JUPITER",saturn:"SATURN",mercury:"MERCURY",venus:"VENUS",neptune:"NEPTUNE",uranus:"URANUS"};
function ago(iso){const m=Math.round((Date.now()-new Date(iso).getTime())/60000);if(!(m>=0))return"";if(m<60)return m+"m";if(m<1440)return Math.round(m/60)+"h";return Math.round(m/1440)+"d"}
// "latest" merges the newest check of every topic across the hourly, 4-hour and daily runs.
function view(){
  if(selected!=="latest"){
    const r=reports.find(x=>x.id===selected);
    if(r)return {single:r,sec:k=>r.sections&&r.sections[k]?{s:r.sections[k],at:r.at}:null,dc:r.doughcon?{d:r.doughcon,at:r.at}:null,urgent:Array.isArray(r.urgent)?r.urgent:[]};
  }
  const sec={},seen=new Set(),urgent=[];let dc=null;
  for(const r of reports){
    for(const k in (r.sections||{}))if(!sec[k])sec[k]={s:r.sections[k],at:r.at};
    if(!dc&&r.doughcon)dc={d:r.doughcon,at:r.at};
    const t=r.tier||"full";
    if(!seen.has(t)){seen.add(t);if(Date.now()-new Date(r.at).getTime()<6*3600e3&&Array.isArray(r.urgent))urgent.push(...r.urgent)}
  }
  return {single:null,sec:k=>sec[k]||null,dc,urgent};
}

function render(){
  if(!reports.length){$("empty").hidden=false;return}
  const v=view(), newest=reports[0];
  const stamp=$("stamp");stamp.replaceChildren();
  if(v.single){
    stamp.append(document.createTextNode((TIER[v.single.tier]||"FULL")+" RUN · "+fmt(v.single.at).toUpperCase()));
  }else{
    if(Date.now()-new Date(newest.at).getTime()<90*60000)stamp.append(el("b",null,"● LIVE  "));
    stamp.append(document.createTextNode("UPDATED "+fmt(newest.at).toUpperCase()));
  }

  const d=(v.dc&&v.dc.d)||{}, lvl=Number(d.level), valid=lvl>=1&&lvl<=5;
  const num=$("dc-num");num.replaceChildren(el("small",null,"DOUGHCON"),document.createTextNode(valid?String(lvl):"?"));
  $("dc-label").textContent=d.label||"";
  document.querySelectorAll("#dc-scale span").forEach(s=>s.classList.toggle("on",Number(s.dataset.l)===lvl));
  $("dc-note").textContent=(d.note||"Pentagon Pizza Index. Unofficial indicator.")+(v.dc&&!v.single?" Checked "+ago(v.dc.at)+" ago.":"");
  $("dc").classList.toggle("changed",!!d.changed);
  $("dc").dataset.level=valid?String(lvl):"";

  const urg=v.urgent;
  $("urgent").hidden=!urg.length;
  $("urgent-list").replaceChildren(...urg.map(itemNode));

  // Default open state: topics with news open, quiet ones closed, until the viewer chooses.
  const autoOpen=!openSet;
  const nodes=SECTIONS.map(([k,name])=>{
    const e=v.sec(k);
    const s=e?e.s:{status:"unchecked",note:v.single?"Not covered in this run.":"Waiting for its first check."};
    const st=STATUS[s.status]?s.status:"unchecked";
    const items=Array.isArray(s.items)?s.items:[];
    const det=el("details");det.dataset.key=k;
    det.open=autoOpen?(st==="new"||st==="alert"):openSet.has(k);
    const sum=el("summary");
    const label=STATUS[st]+(items.length?" · "+items.length:"")+(e&&!v.single?" · "+ago(e.at):"");
    sum.append(el("span","t-dot "+st),el("span","t-name",name),el("span","t-status "+st,label),el("span","chev"));
    det.append(sum);
    const body=el("div","t-body");
    if(items.length){const l=el("ul","items");l.append(...items.map(itemNode));body.append(l)}
    if(s.note||!items.length)body.append(el("p","quiet-note",s.note||(st==="quiet"?"Nothing new in this window.":"No data for this section.")));
    if(!items.length){const pl=el("a","past-link","No new updates. See past stories ▸");pl.href="archive.html?topic="+encodeURIComponent(k);body.append(pl)}
    if(k==="pizzint")body.append(hormuzLinks());
    if(!v.single)body.append(timelineNode(k));
    det.append(body);
    det.addEventListener("toggle",()=>{
      if(det.open)scramble(det.querySelector(".t-name"),name,350);
      if(!openSet)openSet=new Set([...document.querySelectorAll("#topics details[open]")].map(x=>x.dataset.key));
      det.open?openSet.add(k):openSet.delete(k);saveOpen();
    });
    return det;
  });
  const out=[];let g=null;
  nodes.forEach((n,i)=>{const grp=SECTIONS[i][2];if(grp!==g){g=grp;out.push(el("div","t-group",grp))}out.push(n)});
  $("topics").replaceChildren(...out);

  const heads=[];
  SECTIONS.forEach(([k,name])=>{const e=v.sec(k);if(!e)return;const its=Array.isArray(e.s.items)?e.s.items:[];if(its.length&&(e.s.status==="new"||e.s.status==="alert"))heads.push([name,its[0].text||""])});
  v.urgent.forEach(u=>heads.unshift(["URGENT",u.text||""]));
  if(!heads.length)heads.push(["STATUS","All channels quiet. No new signals."]);
  const mk=()=>heads.map(([n,t])=>{const s=el("span");s.append(el("b",null,"▲ "+n.toUpperCase()+" //"),document.createTextNode(t));return s});
  const track=$("ticker-track");track.replaceChildren(...mk(),...mk());
  track.style.setProperty("--tdur",Math.max(30,heads.reduce((a,[n,t])=>a+n.length+t.length,0)/7)+"s");
  $("history").hidden=false;
  const btn=(text,id,dot)=>{const b=el("button",selected===id?"sel":null,text);b.type="button";b.setAttribute("role","tab");b.setAttribute("aria-selected",selected===id);if(dot)b.append(el("span","dot"));b.onclick=()=>{selected=id;render()};return b};
  $("rail").replaceChildren(btn("LATEST","latest",false),...reports.map(x=>btn(
    (TIER[x.tier]?TIER[x.tier]+" ":"")+fmt(x.at,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}),
    x.id,(x.urgent&&x.urgent.length)||(x.doughcon&&x.doughcon.changed))));
  renderExtras(v);
}

function hormuzLinks(){
  const row=el("div","ext-links");
  [["Open Hormuz tracker ↗","https://www.pizzint.watch/hormuz"],["PizzINT ↗","https://www.pizzint.watch/"]].forEach(([t,u])=>{const a=el("a","gg-btn",t);a.href=u;a.target="_blank";a.rel="noopener";row.append(a)});
  row.append(el("span","panel-meta","Live transit data, map and UKMTO feed open on PizzINT. Unofficial tracker."));
  return row;
}
function link(node,text,url){const u=safeUrl(url);if(!u)return;const a=el("a",null,text);a.href=u;a.target="_blank";a.rel="noopener";node.append(" ",a)}
function renderTrackers(t){
  t=t||{};TRK=t;if(LASTV)renderThreat(LASTV);
  const dm=t.doomsday;
  if(dm&&Number(dm.seconds)>0){
    const secs=Number(dm.seconds), left=86400-secs;
    const hh=String(Math.floor(left/3600)).padStart(2,"0"), mm=String(Math.floor(left%3600/60)).padStart(2,"0"), ss=String(left%60).padStart(2,"0");
    const time=$("doom-time");time.replaceChildren(document.createTextNode(hh),el("span","colon",":"),document.createTextNode(mm),el("span","colon",":"),document.createTextNode(ss));
    $("doom-cap").textContent=secs+" seconds to midnight";
    $("doom-min").setAttribute("transform","rotate("+(-(secs/3600)*360)+" 32 32)");
    $("doom-hour").setAttribute("transform","rotate("+(-(secs/43200)*360)+" 32 32)");
    const sub=$("doom-sub");sub.textContent="Set "+(dm.set||"")+" by the Bulletin of the Atomic Scientists.";link(sub,"Source ↗",dm.url);
  }
  const mk=t.markets;
  if(mk&&Array.isArray(mk.indexes)){
    const sess=$("mkt-sess");const open=/open/i.test(mk.session||"");sess.textContent=(mk.session||"").toUpperCase();sess.className="mkt-sess"+(open?" open":"");
    const nf=new Intl.NumberFormat(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
    $("mkt-grid").replaceChildren(...mk.indexes.map(ix=>{
      const c=Number(ix.chg),p=Number(ix.pct),dir=c>0?"up":c<0?"down":"";
      const cell=el("div","mkt-cell "+dir);
      cell.append(el("span","mkt-name",ix.name),el("span","mkt-val",isFinite(Number(ix.value))?nf.format(Number(ix.value)):"–"),
        el("span","mkt-chg",(c>0?"▲ +":c<0?"▼ ":"")+(isFinite(c)?nf.format(c):"")+(isFinite(p)?" ("+(p>0?"+":"")+p.toFixed(2)+"%)":"")));
      const hv=(Array.isArray(mk.history)?mk.history:[]).map(h=>Number(h&&h.v&&h.v[ix.name])).filter(x=>isFinite(x));
      if(hv.length>=2)cell.append(sparkSvg(hv,c<0?"#FF4D6A":"#5BD69A","mkt-spark"));
      return cell;
    }));
    const s=$("mkt-sub");s.textContent=(mk.note?mk.note+" ":"")+(mk.checked?"Updated "+ago(mk.checked)+" ago. ":"")+"Not financial advice.";link(s,"Source ↗",mk.url);
  }
  const b=t.blockade;
  if(b&&b.since){
    const start=new Date(b.since).getTime();
    if(b.active!==false&&start){$("blk-val").textContent="DAY "+(Math.floor((Date.now()-start)/86400000)+1)}
    else $("blk-val").textContent=b.status||"ENDED";
    const s=$("blk-sub");s.textContent=b.note||"";link(s,"Source ↗",b.url);
  }
}

var TRK={}, LASTV=null, DBH=null, HEALTH={alarm:null,audit:null}, LOCAL_UNSUB=null;
const SVGNS="http://www.w3.org/2000/svg";
function sv(tag,attrs){const e=document.createElementNS(SVGNS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e}

function sparkSvg(vals,color,cls){
  const w=200,h=22,min=Math.min(...vals),max=Math.max(...vals),span=max-min||1;
  const pts=vals.map((v,i)=>[(i/(vals.length-1))*w,h-2-((v-min)/span)*(h-4)]);
  const svg=sv("svg",{viewBox:"0 0 "+w+" "+h,preserveAspectRatio:"none",class:cls||"","aria-hidden":"true"});
  svg.append(sv("polyline",{points:pts.map(p=>p.join(",")).join(" "),fill:"none",stroke:color,"stroke-width":"1.6","vector-effect":"non-scaling-stroke"}));
  const l=pts[pts.length-1];svg.append(sv("circle",{cx:l[0],cy:l[1],r:"2.2",fill:color}));
  return svg;
}

function timelineNode(k){
  const seen=new Set(),rows=[];
  for(const r of reports){
    const s=r.sections&&r.sections[k];if(!s||!Array.isArray(s.items))continue;
    for(const it of s.items){const key=(it.url||"")+"|"+String(it.text||"").slice(0,60);if(seen.has(key))continue;seen.add(key);rows.push({at:r.at,it})}
  }
  const d=el("details","timeline");d.append(el("summary",null,"7-day timeline · "+rows.length));
  if(!rows.length){d.append(el("p","quiet-note","No items in the past 7 days."));return d}
  const ol=el("ol");
  rows.slice(0,40).forEach(({at,it})=>{
    const li=el("li");li.append(el("span","tl-when",fmt(at)),document.createTextNode(it.text||""));
    const u=safeUrl(it.url);if(u){const a=el("a",null," ↗");a.href=u;a.target="_blank";a.rel="noopener";a.style.color="var(--accent)";a.style.textDecoration="none";li.append(a)}
    ol.append(li);
  });
  d.append(ol);return d;
}

function renderThreat(v){
  let score=0;const why=[];
  const lvl=Number(v.dc&&v.dc.d&&v.dc.d.level);
  const dcPts={5:0,4:15,3:35,2:55,1:80}[lvl];
  if(dcPts){score+=dcPts;why.push("DOUGHCON "+lvl+" ("+dcPts+")")}
  const u=v.urgent.length;if(u){const p=Math.min(45,u*15);score+=p;why.push(u+" urgent item"+(u>1?"s":"")+" ("+p+")")}
  let al=0;SECTIONS.forEach(([k])=>{const e=v.sec(k);if(e&&e.s.status==="alert")al++});
  if(al){const p=Math.min(20,al*5);score+=p;why.push(al+" topic"+(al>1?"s":"")+" on alert ("+p+")")}
  const ix=TRK.markets&&Array.isArray(TRK.markets.indexes)?TRK.markets.indexes.map(i=>Number(i.pct)).filter(x=>isFinite(x)):[];
  const worst=ix.length?Math.min(...ix):0;
  if(worst<=-4){score+=15;why.push("market drop "+worst+"% (15)")}else if(worst<=-2){score+=7;why.push("market drop "+worst+"% (7)")}
  score=Math.min(100,Math.round(score));
  const band=score>=80?"SEVERE":score>=60?"HIGH":score>=40?"ELEVATED":score>=20?"GUARDED":"LOW";
  const col={SEVERE:"#FF2D4A",HIGH:"#FF8A3D",ELEVATED:"#F2D14B",GUARDED:"#3FD8E6",LOW:"#5BD69A"}[band];
  const t=$("threat");t.style.setProperty("--tc",col);t.dataset.band=band;
  $("threat-band").textContent=band;
  $("tg-num").textContent=String(score);
  $("tg-arc").setAttribute("stroke-dasharray",(198*score/100)+" 264");
  const w=$("threat-why");w.replaceChildren(...(why.length?why:["no active risk factors"]).map(x=>el("span",null,x)));
}

function renderDcSpark(){
  const cutoff=Date.now()-7*86400000;
  const pts=reports.filter(r=>r.doughcon&&Number(r.doughcon.level)>=1&&new Date(r.at).getTime()>=cutoff).reverse().map(r=>Number(r.doughcon.level));
  $("dc-spark").hidden=pts.length<2;
  if(pts.length<2)return;
  const svg=$("dc-spark-svg");svg.replaceChildren();
  const w=200,h=22;
  const p=pts.map((v,i)=>[(i/(pts.length-1))*w,2+((v-1)/4)*(h-4)]);
  svg.append(sv("polyline",{points:p.map(q=>q.join(",")).join(" "),fill:"none",stroke:"var(--lv)","stroke-width":"1.6","vector-effect":"non-scaling-stroke"}));
}

// Country fallback: when an item has a place but no coordinates, pin the country's approximate centre.
const COUNTRY_PINS=[["united states|usa|u.s.|america|washington|texas|california|florida|new york|pentagon",39,-98],["iran|tehran|hormuz",32,53],["israel|gaza|tel aviv|jerusalem",31.5,34.9],["lebanon|beirut",33.9,35.9],["syria|damascus",35,38],["iraq|baghdad",33,44],["yemen|red sea",15.5,48],["saudi",24,45],["qatar",25.3,51.2],["uae|emirates|dubai",24,54],["turkey|turkiye",39,35],["egypt|cairo",26.8,30.8],["ukraine|kyiv|kiev",49,32],["russia|moscow|kremlin",61,90],["belarus",53.7,28],["poland",52,19],["germany|berlin",51,10],["france|paris",46.6,2.4],["united kingdom|britain|uk|england|london",54,-2],["italy|rome",42.8,12.5],["spain|madrid",40,-4],["china|beijing",35,103],["taiwan|taipei",23.7,121],["japan|tokyo",36,138],["south korea|seoul",36.5,127.9],["north korea|pyongyang",40,127],["india|new delhi",22,79],["pakistan|islamabad",30,70],["afghanistan|kabul",33.9,66],["bangladesh",23.7,90.4],["philippines|manila",12.9,122],["vietnam",16,108],["indonesia",-2,118],["australia",-25,134],["venezuela|caracas",7,-66],["colombia",4.6,-74],["cuba|havana",21.6,-79],["mexico",23.6,-102.5],["canada|ottawa",56,-96],["brazil",-10,-52],["argentina",-34,-64],["panama",8.5,-80],["haiti",19,-72.4],["nigeria",9,8],["sudan|khartoum",15.6,30],["ethiopia",9,40],["somalia",5.2,46],["south africa",-29,24],["congo",-2.9,23.7]];
function countryPin(place){const p=String(place||"").toLowerCase();if(!p)return null;for(const [names,la,lo] of COUNTRY_PINS)for(const n of names.split("|")){if(new RegExp("(^|[^a-z])"+n.replace(/\./g,"\\.")+"([^a-z]|$)").test(p))return [la,lo]}return null}
function renderMap(v){
  const svg=$("map-svg");svg.replaceChildren();
  const g=sv("g",{stroke:"rgba(63,216,230,.14)","stroke-width":".4",fill:"none"});
  for(let lon=-180;lon<=180;lon+=30)g.append(sv("line",{x1:lon+180,y1:0,x2:lon+180,y2:180}));
  for(let lat=-60;lat<=60;lat+=30)g.append(sv("line",{x1:0,y1:90-lat,x2:360,y2:90-lat}));
  svg.append(g);
  svg.append(sv("line",{x1:0,y1:90,x2:360,y2:90,stroke:"rgba(255,46,136,.35)","stroke-width":".6"}));
  svg.append(sv("rect",{x:.5,y:.5,width:359,height:179,fill:"none",stroke:"rgba(63,216,230,.35)","stroke-width":".6"}));
  [["N. AMERICA",-105,48],["S. AMERICA",-62,-15],["EUROPE",15,54],["AFRICA",18,5],["MIDDLE EAST",48,30],["ASIA",95,48],["OCEANIA",135,-25]].forEach(([n,lo,la])=>{
    const t=sv("text",{x:lo+180,y:90-la,"text-anchor":"middle","font-family":"Share Tech Mono, monospace","font-size":"6",fill:"rgba(107,122,140,.7)","letter-spacing":"1"});t.textContent=n;svg.append(t);
  });
  const pins=[];
  const add=(it,topic,urgent)=>{let la=Number(it.lat),lo=Number(it.lon),approx=false;if(it.lat==null||it.lon==null||!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180){const c=countryPin(it.place);if(!c)return;la=c[0];lo=c[1];approx=true}pins.push({la,lo,topic,urgent,place:it.place||"",text:it.text||"",approx})};
  v.urgent.forEach(it=>add(it,"Urgent",true));
  SECTIONS.forEach(([k,name])=>{const e=v.sec(k);if(e&&Array.isArray(e.s.items))e.s.items.forEach(it=>add(it,name,e.s.status==="alert"))});
  const list=$("map-list");list.replaceChildren();
  pins.slice(0,30).forEach((p,i)=>{
    const x=p.lo+180,y=90-p.la,c=p.urgent?"#FF2D4A":"#FF2E88";
    svg.append(sv("circle",{cx:x,cy:y,r:"3",fill:"none",stroke:c,"stroke-width":".8",class:"pin-ring"}));
    svg.append(sv("circle",{cx:x,cy:y,r:"1.8",fill:c}));
    const t=sv("text",{x:x+3.5,y:y-2.5,"font-family":"Share Tech Mono, monospace","font-size":"5.5",fill:"#F5E642"});t.textContent=String(i+1);svg.append(t);
    const li=el("li");li.append(el("b",null,"["+(i+1)+"]"),document.createTextNode((p.place?p.place+(p.approx?" (approx.) ":"")+" — ":"")+p.topic+": "+p.text));list.append(li);
  });
  $("map-meta").textContent=pins.length?pins.length+" located event"+(pins.length>1?"s":""):"Pins appear as agents tag locations.";
}

function renderHealth(){
  const now=Date.now(),cells=[];let ok=0,total=0;
  const row=(name,at,limitMin)=>{total++;let cls,txt;
    if(!at){cls="wait";txt="Waiting for first run"}
    else{const m=(now-new Date(at).getTime())/60000;if(m<=limitMin){cls="ok";ok++;txt="OK · "+ago(at)+" ago"}else{cls="late";txt="LATE · last "+ago(at)+" ago"}}
    const c=el("div","hcell "+cls);c.append(el("b",null,name),el("span",null,txt));cells.push(c)};
  const last=ts=>{const r=reports.find(x=>ts.includes(x.tier));return r&&r.at};
  row("Mars ♈ war",last(["mars","pulse"]),95);
  row("Jupiter ♐ diplomacy",last(["jupiter","sweep"]),5*60+15);
  row("Saturn ♑ homeland",last(["saturn"]),5*60+15);
  row("Mercury ♊ cyber & media",last(["mercury"]),2*60+35);
  row("Venus ♉ money",last(["venus","daily"]),26*60);
  row("Neptune ♓ weather",last(["neptune"]),95);
  row("Uranus ♒ alarm",HEALTH.alarm&&HEALTH.alarm.at,75);
  row("Uranus ♒ sky watch",last(["uranus"]),12*60+30);
  row("Saturn ♑ weekly check",HEALTH.audit&&HEALTH.audit.at,8*1440);
  $("health-grid").replaceChildren(...cells);
  const late=cells.filter(c=>c.classList.contains("late")).length;
  const hud=$("hud-agents");hud.textContent="AGENTS "+ok+"/"+total+(late?" · "+late+" LATE":" NOMINAL");hud.className=late?"bad":(ok?"good":"");
  $("health-meta").textContent=late?"Something missed its schedule":"";
  const a=HEALTH.audit,out=$("audit-out");out.replaceChildren();
  if(a){
    out.append(document.createTextNode("Weekly accuracy check "+fmt(a.at)+": "+(a.summary||((a.ok??"?")+" of "+(a.checked??"?")+" items confirmed against their sources."))));
    if(Array.isArray(a.issues)&&a.issues.length){const ul=el("ul","audit-issues");a.issues.slice(0,8).forEach(is=>{const li=el("li",null,(is.text||"")+(is.problem?" — "+is.problem:""));ul.append(li)});out.append(ul)}
  }else out.textContent="Weekly accuracy check: first run Sunday morning.";
}

function renderBrief(b){
  const list=$("brief-list");list.replaceChildren();
  if(!b||!Array.isArray(b.items)||!b.items.length){$("brief-meta").textContent="First brief arrives at 7:44 AM Central.";return}
  $("brief-meta").textContent=fmt(b.at)+(b.note?" · "+b.note:"");
  b.items.slice(0,7).forEach(it=>{const li=el("li");if(it.topic)li.append(el("b",null,it.topic));li.append(document.createTextNode(it.text||""));link(li,"↗",it.url);list.append(li)});
}

/* Alarm sound: opt-in, armed by a tap. */
let AC=null,SOUND=false;
try{SOUND=localStorage.getItem("gg-sound")==="1"}catch(e){}
function setSoundBtn(){const b=$("sound-btn");b.textContent="ALARM SOUND: "+(SOUND?"ON":"OFF");b.classList.toggle("on",SOUND);b.setAttribute("aria-pressed",String(SOUND))}
function beep(times){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume();
  for(let i=0;i<times;i++){const o=AC.createOscillator(),g=AC.createGain();o.type="square";o.frequency.value=i%2?660:880;g.gain.value=.0001;o.connect(g);g.connect(AC.destination);
    const t=AC.currentTime+i*.28;g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.start(t);o.stop(t+.25)}}catch(e){}}
$("sound-btn").addEventListener("click",()=>{SOUND=!SOUND;try{localStorage.setItem("gg-sound",SOUND?"1":"0")}catch(e){}setSoundBtn();if(SOUND)beep(1)});
setSoundBtn();
function soundCheck(v){
  if(!SOUND)return;
  const lvl=Number(v.dc&&v.dc.d&&v.dc.d.level);
  if(!v.urgent.length&&!(lvl>=1&&lvl<=2))return;
  const sig=v.urgent.map(u=>u.text).join("|")+"#"+lvl;
  let played="";try{played=sessionStorage.getItem("gg-played")||""}catch(e){}
  if(played===sig)return;
  const go=()=>{beep(6);try{sessionStorage.setItem("gg-played",sig)}catch(e){}};
  if(AC&&AC.state==="running")go();else document.addEventListener("pointerdown",go,{once:true});
}


/* Search */
let sTimer=null;
$("search-form").addEventListener("submit",e=>e.preventDefault());
$("search-input").addEventListener("input",()=>{clearTimeout(sTimer);sTimer=setTimeout(runSearch,200)});
function runSearch(){
  const q=$("search-input").value.trim().toLowerCase(),box=$("search-results");
  if(q.length<2){box.hidden=true;box.replaceChildren();return}
  const seen=new Set(),hits=[];
  const names=Object.fromEntries(SECTIONS.map(([k,n])=>[k,n]));
  for(const r of reports){
    const pools=[["Urgent",r.urgent||[]],...Object.entries(r.sections||{}).map(([k,s])=>[names[k]||k,(s&&s.items)||[]])];
    for(const [topic,items] of pools)for(const it of items){
      const hay=((it.text||"")+" "+(it.source||"")+" "+(it.place||"")).toLowerCase();
      if(!hay.includes(q))continue;const key=(it.url||"")+"|"+String(it.text||"").slice(0,60);if(seen.has(key))continue;seen.add(key);hits.push({topic,at:r.at,it});
    }
  }
  box.hidden=false;
  if(!hits.length){box.replaceChildren(el("p","quiet-note","No matches in the past 7 days."));return}
  box.replaceChildren(...hits.slice(0,30).map(h=>{const d=el("div");d.append(el("div","res-topic",h.topic+" · "+fmt(h.at)));const ul=el("ul","items");ul.append(itemNode(h.it));d.append(ul);return d}));
}

function renderExtras(v){
  LASTV=v;
  renderThreat(v);renderDcSpark();renderMap(v);renderHealth();soundCheck(v);
  if($("search-input").value.trim().length>=2)runSearch();
}
setInterval(()=>{if(reports.length)renderHealth()},60000);

/* ===== Website data layer =====
   The agents save their reports as files in this site's data/ folder. On every save,
   GitHub rebuilds data/feed.json (the last 7 days, newest first), which this page
   reads on load and then every 2 minutes. */
const FEED_URL="data/feed.json";
let FEED_SIG="";
function showNotice(t){const n=$("notice");n.hidden=!t;n.textContent=t||""}
async function loadFeed(){
  try{
    const res=await fetch(FEED_URL+"?t="+Date.now(),{cache:"no-store"});
    if(!res.ok)throw new Error("HTTP "+res.status);
    const f=await res.json();
    showNotice(navigator.onLine===false?"Offline. Showing the last reports this device saw.":"");
    const sig=String(f.generated||"")+"|"+(f.reports||[]).length;
    if(sig===FEED_SIG)return;FEED_SIG=sig;
    reports=(Array.isArray(f.reports)?f.reports:[]).filter(r=>r&&r.at).sort((x,y)=>String(y.at).localeCompare(String(x.at)));
    if(!selected||(selected!=="latest"&&!reports.some(x=>x.id===selected)))selected="latest";
    renderBrief(f.brief||null);
    HEALTH.alarm=f.alarm||null;HEALTH.audit=f.audit||null;
    renderTrackers(f.trackers||null);
    render();renderHealth();
  }catch(err){
    showNotice(reports.length?"Couldn't refresh. Showing the last reports this device saw. Retrying…":"Couldn't load reports yet. Retrying…");
  }
}
loadFeed();
setInterval(loadFeed,120000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")loadFeed()});

/* ===== Local weather: straight from the National Weather Service =====
   The place is kept only in this browser. The browser looks it up with
   zippopotam.us (ZIP codes) or Open-Meteo (city names), then asks
   api.weather.gov for active alerts at that point. US only. */
function getPlace(){try{const p=JSON.parse(localStorage.getItem("gg-place2")||"null");return p&&isFinite(p.lat)&&isFinite(p.lon)?p:null}catch(e){return null}}
function setPlace(p){try{p?localStorage.setItem("gg-place2",JSON.stringify(p)):localStorage.removeItem("gg-place2")}catch(e){}}
function localStatus(t){const s=$("local-status");s.textContent=t||"";s.hidden=!t}
async function geocode(q){
  const zip=q.match(/^\s*(\d{5})(?:-\d{4})?\s*$/);
  if(zip){
    const r=await fetch("https://api.zippopotam.us/us/"+zip[1]);
    if(!r.ok)throw new Error("ZIP not found");
    const j=await r.json(),p=j.places&&j.places[0];if(!p)throw new Error("ZIP not found");
    return {name:p["place name"]+", "+p["state abbreviation"]+" "+zip[1],lat:+p.latitude,lon:+p.longitude};
  }
  const parts=q.split(",").map(s=>s.trim()).filter(Boolean);
  const r=await fetch("https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&countryCode=US&name="+encodeURIComponent(parts[0]));
  if(!r.ok)throw new Error("Lookup failed");
  const j=await r.json();let res=(j.results||[]);
  if(parts[1]){const st=parts[1].toLowerCase();const m=res.filter(x=>String(x.admin1||"").toLowerCase().startsWith(st)||STATES[st.toUpperCase()]===x.admin1);if(m.length)res=m}
  const p=res[0];if(!p)throw new Error("Place not found");
  return {name:p.name+(p.admin1?", "+p.admin1:""),lat:p.latitude,lon:p.longitude};
}
const STATES={AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",DC:"District of Columbia",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",PR:"Puerto Rico"};
const SEV={Extreme:0,Severe:1,Moderate:2,Minor:3,Unknown:4};
async function checkLocal(){
  const place=getPlace(),out=$("local-out");
  $("local-clear").hidden=!place;out.replaceChildren();
  if(!place){localStatus("");return}
  out.append(el("div","local-place",place.name));
  localStatus("Checking the National Weather Service…");
  try{
    const lat=(+place.lat).toFixed(4),lon=(+place.lon).toFixed(4);
    const r=await fetch("https://api.weather.gov/alerts/active?point="+lat+","+lon,{headers:{Accept:"application/geo+json"}});
    if(!r.ok)throw new Error("NWS "+r.status);
    const j=await r.json();
    const al=(j.features||[]).map(f=>f.properties||{}).sort((a,b)=>(SEV[a.severity]??4)-(SEV[b.severity]??4));
    const fc="https://forecast.weather.gov/MapClick.php?lat="+lat+"&lon="+lon;
    if(!al.length)out.append(el("p","item-text","No active National Weather Service alerts for this area."));
    al.slice(0,8).forEach(a=>{
      const d=el("div","local-alert"+(a.severity==="Minor"||a.severity==="Unknown"?" minor":""));
      d.append(el("p","item-text",(a.event||"Alert")+(a.headline?": "+a.headline:"")));
      const m=el("div","meta");
      if(a.ends||a.expires)m.append(el("span",null,"Until "+fmt(a.ends||a.expires)));
      m.append(el("span",null,a.senderName||"National Weather Service"));
      const lk=el("a",null,"Forecast & details ↗");lk.href=fc;lk.target="_blank";lk.rel="noopener";m.append(lk);
      d.append(m);out.append(d);
    });
    const fl=el("a","gg-btn ghost","7-day forecast ↗");fl.href=fc;fl.target="_blank";fl.rel="noopener";out.append(fl);
    localStatus("Checked "+fmt(new Date().toISOString(),{hour:"numeric",minute:"2-digit"})+". Refreshes every 5 minutes while open. Always follow official alerts.");
  }catch(e){
    localStatus("Couldn't reach the National Weather Service just now. Try again in a minute, or check weather.gov.");
  }
}
$("local-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const q=$("local-input").value.trim().slice(0,80);if(!q)return;
  localStatus("Looking up "+q+"…");
  try{const p=await geocode(q);setPlace(p);$("local-input").value="";checkLocal()}
  catch(err){localStatus("Couldn't find that place. Try a 5-digit ZIP or \"City, ST\". US places only.")}
});
$("local-gps").addEventListener("click",()=>{
  if(!navigator.geolocation){localStatus("Location isn't available in this browser.");return}
  localStatus("Asking for your location…");
  navigator.geolocation.getCurrentPosition(pos=>{setPlace({name:"My location",lat:+pos.coords.latitude.toFixed(3),lon:+pos.coords.longitude.toFixed(3)});checkLocal()},
    ()=>localStatus("Location wasn't shared. You can type a ZIP instead."),{timeout:15000,maximumAge:600000});
});
$("local-clear").addEventListener("click",()=>{setPlace(null);checkLocal()});
checkLocal();
setInterval(()=>{if(getPlace()&&document.visibilityState==="visible")checkLocal()},300000);

/* ===== Install as an app (Android Chrome) ===== */
let INSTALL_EVT=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();INSTALL_EVT=e;$("install-btn").hidden=false});
$("install-btn").addEventListener("click",async()=>{if(!INSTALL_EVT)return;INSTALL_EVT.prompt();try{await INSTALL_EVT.userChoice}catch(e){}INSTALL_EVT=null;$("install-btn").hidden=true});
window.addEventListener("appinstalled",()=>{$("install-btn").hidden=true});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
