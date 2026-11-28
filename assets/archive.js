const SECTIONS=[["iran","US–Iran","Foreign relations"],["nk","US–North Korea","Foreign relations"],["russia","US–Russia","Foreign relations"],["ukraine","US–Ukraine","Foreign relations"],["ukrwar","Ukraine war","Foreign relations"],["china","US–China","Foreign relations"],["taiwan","Taiwan Strait","Foreign relations"],["israel","Israel / Gaza / Lebanon","Foreign relations"],["indpak","India–Pakistan","Foreign relations"],["latam","Venezuela / Latin America","Foreign relations"],["global","US global standing","Foreign relations"],["attacks","Attack indicators","Homeland"],["cyber","Cyberattacks","Homeland"],["outages","Outages","Homeland"],["weather","Severe weather / disasters","Homeland"],["grid","Power grid / infrastructure","Homeland"],["health","Public health","Homeland"],["border","Border / immigration","Homeland"],["markets","Markets under stress","Signals"],["predict","Prediction markets","Signals"],["flights","Military air / naval moves","Signals"],["space","Space / nuclear","Signals"],["pizzint","Pizza Index","Signals"],["ufo","UFO / UAP","Signals"],["media","Media / entertainment","Signals"]];
const $=id=>document.getElementById(id);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);return e}
function fmt(iso,o){try{return new Date(iso).toLocaleString([],o||{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}catch(e){return String(iso||"")}}
function safeUrl(u){return typeof u==="string"&&u.startsWith("https://")?u:null}
function itemNode(it,at){
  const li=el("li");li.append(el("p","item-text",it.text||""));
  const m=el("div","meta");m.append(el("span",null,fmt(at)));
  if(it.time)m.append(el("span",null,it.time));
  const u=safeUrl(it.url);
  if(u){const a=el("a",null,(it.source||"Source")+" ↗");a.href=u;a.target="_blank";a.rel="noopener";m.append(a)}else if(it.source)m.append(el("span",null,it.source));
  if(it.flag)m.append(el("span","flag",it.flag));
  li.append(m);return li;
}
let DAY=null;
async function loadIndex(){
  try{
    const r=await fetch("data/archive/index.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;
    const j=await r.json(),byMonth={};
    (j.days||[]).forEach(d=>{(byMonth[d.day.slice(0,7)]||=[]).push(d)});
    const out=Object.entries(byMonth).map(([m,days])=>{
      const sec=el("section","month");
      sec.append(el("h2",null,new Date(m+"-15T12:00:00").toLocaleString([],{month:"long",year:"numeric"})+" · "+days.reduce((a,d)=>a+d.items,0)+" items"));
      const g=el("div","days");
      days.forEach(d=>{const b=el("button","day"+(d.urgent?" urg":""));b.type="button";b.dataset.day=d.day;
        b.append(el("b",null,new Date(d.day+"T12:00:00").toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"})),el("span",null,d.items+" items · "+d.reports+" runs"+(d.urgent?" · "+d.urgent+" urgent":"")));
        b.onclick=()=>{location.hash=d.day};g.append(b)});
      sec.append(g);return sec;
    });
    $("months").replaceChildren(...(out.length?out:[el("div","empty","No archived reports yet.")]));
    route();
  }catch(e){$("months").replaceChildren(el("div","empty","Couldn't load the archive. Try again in a minute."))}
}
async function showDay(day){
  document.querySelectorAll(".day").forEach(b=>b.classList.toggle("sel",b.dataset.day===day));
  $("day-title").textContent="Loading "+day+"…";
  try{
    const r=await fetch("data/archive/"+day+".json",{cache:"no-store"});if(!r.ok)throw 0;
    DAY=await r.json();
    $("day-title").textContent=new Date(day+"T12:00:00").toLocaleDateString([],{weekday:"long",month:"long",day:"numeric",year:"numeric"})+" · "+DAY.reports.length+" runs";
    $("q").hidden=false;renderDay();
    $("search").scrollIntoView({block:"start"});
  }catch(e){$("day-title").textContent="No reports saved for "+day+"."; $("topics").hidden=true;$("urgent").hidden=true}
}
function renderDay(){
  if(!DAY)return;
  const q=$("q").value.trim().toLowerCase();
  const hit=it=>!q||((it.text||"")+" "+(it.source||"")+" "+(it.place||"")).toLowerCase().includes(q);
  const seen=new Set(),key=it=>(it.url||"")+"|"+String(it.text||"").slice(0,60);
  const urg=[];
  DAY.reports.forEach(r=>(r.urgent||[]).forEach(it=>{if(hit(it)&&!seen.has("u"+key(it))){seen.add("u"+key(it));urg.push([it,r.at])}}));
  $("urgent").hidden=!urg.length;$("urgent-list").replaceChildren(...urg.map(([it,at])=>itemNode(it,at)));
  const nodes=[];let g=null;
  SECTIONS.forEach(([k,name,grp])=>{
    if(grp!==g){g=grp;nodes.push(el("div","t-group",grp))}
    const rows=[];
    DAY.reports.forEach(r=>{const s=r.sections&&r.sections[k];if(!s||!Array.isArray(s.items))return;s.items.forEach(it=>{const kk=k+key(it);if(hit(it)&&!seen.has(kk)){seen.add(kk);rows.push([it,r.at])}})});
    const det=el("details");det.open=rows.length>0&&rows.length<=6;
    const sum=el("summary");const st=rows.length?"new":"quiet";
    sum.append(el("span","t-dot "+st),el("span","t-name",name),el("span","t-status "+st,rows.length?rows.length+" ITEMS":"QUIET"),el("span","chev"));
    det.append(sum);const body=el("div","t-body");
    if(rows.length){const ul=el("ul","items");ul.append(...rows.map(([it,at])=>itemNode(it,at)));body.append(ul)}
    else body.append(el("p","quiet-note",q?"No matches in this topic.":"Nothing reported in this topic that day."));
    det.append(body);nodes.push(det);
  });
  $("topics").hidden=false;$("topics").replaceChildren(...nodes);
}
function route(){const d=location.hash.slice(1);if(/^\d{4}-\d{2}-\d{2}$/.test(d))showDay(d)}
window.addEventListener("hashchange",route);
let t=null;$("q").addEventListener("input",()=>{clearTimeout(t);t=setTimeout(renderDay,150)});
loadIndex();
