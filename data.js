// Shared data layer: sheet links, parsing, the counting rules and the browser's
// saved copy of the last live data. Used by every page. Which sheet, tabs and
// columns come from config.js.
const SHEET_CSV_URL = csvUrl(CONFIG, CONFIG.tabs.master);
const BINS=[{lo:1,hi:3,c:"--h1",t:"var(--t1)"},{lo:4,hi:7,c:"--h2",t:"var(--t2)"},{lo:8,hi:11,c:"--h3",t:"var(--t3)"},{lo:12,hi:15,c:"--h4",t:"var(--t4)"},{lo:16,hi:18,c:"--h5",t:"var(--t5)"},{lo:19,hi:1e9,c:"--h6",t:"var(--t6)"}];
const bin=n=>BINS.find(b=>n>=b.lo&&n<=b.hi);
const IDEAL_LO=8,IDEAL_HI=15;
const ideal=n=>n>=IDEAL_LO&&n<=IDEAL_HI;
const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYORDER=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];


function parseCSV(text){
  const rows=[];let row=[],f="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(f);f=""}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=""}
    else f+=c}
  if(f||row.length){row.push(f);rows.push(row)}
  return rows;
}
function parseDate(s){
  s=(s||"").trim();let m;
  if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/))return{y:m[3].length===2?2000+ +m[3]:+m[3],m:+m[1],d:+m[2]};   // 7/22/2023 or 7/22/23
  if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return{y:+m[1],m:+m[2],d:+m[3]};
  if(/^\d{5}(\.0)?$/.test(s)){const dt=new Date((+s-25569)*864e5);return{y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate()}} // sheet serial date
  return null;
}
// Special events (not regular AOs): AO names with a year in them (e.g. "2026 Holla Turkey Bowl") or "CSAUP"
const isEventAO=ao=>/\b(19|20)\d{2}\b/.test(ao)||/csaup/i.test(ao);
// Downrange PAX (from other regions): a region in parentheses, e.g. "Raid (Delta)"; "(2.0)" and "(Retired)" don't count
const isDownrangeName=n=>/\([^)]*\)/.test(String(n).replace(/\((?:\s*2\.0\s*|\s*retired\s*)\)/gi,""));
// Retired PAX ("Wedge (Retired)") are hidden everywhere: their names never appear and they
// aren't counted per person, but each workout's headcount (n) still includes them.
const isRetiredName=n=>/\(\s*retired\s*\)/i.test(String(n));
// "Site Closed (Archived)" in the PAX column marks a closed workout: it isn't a PAX and is never counted
const isClosedName=n=>/site closed/i.test(String(n));
const visible=list=>list.filter(n=>!isRetiredName(n)&&!isClosedName(n));
function isOne(v){return String(v||"").trim()==="1"||String(v||"").trim()==="1.0"}
// Find configured headers (case-insensitive); returns {field: index or -1}
function headerIndex(row, cols){const hdr=row.map(h=>String(h).trim().toLowerCase()),out={};for(const [f,name] of Object.entries(cols)){const n=String(name||"").trim().toLowerCase();out[f]=n?hdr.indexOf(n):-1}return out}   // a blank name matches no column
// Downrange rows (DOWNRANGE): the AO is DOWNRANGE's "ao" (e.g. "Downrange") or the DR Location is filled in.
// They're kept apart from region workouts; verified ones (DR Verified = Yes / True) count toward the PAX's own totals.
const DR_AO=(CONFIG.downrange&&CONFIG.downrange.ao)||"";
const isVerified=v=>/^(yes|true|y)$/i.test(String(v||"").trim());
// Workout data -> one record per AO + date: {y,m,d,ao,q,qs[],pax[],n,fng[]}; the array also carries .qsource and .downrange
function fromRows(rows){
  const C=CONFIG.cols.master,I=headerIndex(rows[0],C);
  const missing=["date","ao","pax","post"].filter(f=>I[f]<0);
  if(missing.length)throw new Error(`${CONFIG.tabs.master}: column not found: ${missing.map(f=>C[f]).join(", ")}`);
  const map=new Map(),qsource=[],downrange=[];
  for(const r of rows.slice(1)){
    const loc=I.drLocation>=0?(r[I.drLocation]||"").trim():"",aoName=(r[I.ao]||"").trim();
    if(loc||(DR_AO&&aoName.toLowerCase()===DR_AO.toLowerCase())){ // a downrange entry: {y,m,d,pax,post,q,qsource,qqsource,location,verified}
      const dt=parseDate(r[I.date]),pax=(r[I.pax]||"").trim(),qs=I.qsource>=0&&isOne(r[I.qsource]),qq=I.qqsource>=0&&isOne(r[I.qqsource]);
      const q=I.q>=0&&isOne(r[I.q]),post=isOne(r[I.post])||q;
      if(dt&&dt.y<2090&&pax&&!isRetiredName(pax)&&!isClosedName(pax)&&(post||qs||qq))
        downrange.push({...dt,ao:aoName||DR_AO,pax,post,q,qsource:SHOW_QSOURCE&&(qs||qq),qqsource:SHOW_QSOURCE&&qq,location:loc,verified:I.drVerified>=0&&isVerified(r[I.drVerified])});
      continue;
    }
    const qs=I.qsource>=0&&isOne(r[I.qsource]),qq=I.qqsource>=0&&isOne(r[I.qqsource]);
    if(qs||qq){ // Q-Source rows are left out of workouts, but kept for the Q Source leaderboard
      const dt=parseDate(r[I.date]),pax=(r[I.pax]||"").trim();
      if(dt&&dt.y<2090&&pax&&!isRetiredName(pax)&&!isClosedName(pax))qsource.push({...dt,ao:(r[I.ao]||"").trim(),pax,post:qs,q:qq});
      continue;
    }
    if(!isOne(r[I.post]))continue;
    const dt=parseDate(r[I.date]);if(!dt||dt.y>2090)continue;
    const ao=(r[I.ao]||"").trim(),pax=(r[I.pax]||"").trim();
    if(!ao||!pax||isClosedName(pax)||/^q-?source$/i.test(ao))continue;
    const k=`${dt.y}-${dt.m}-${dt.d}|${ao}`;
    if(!map.has(k))map.set(k,{...dt,ao,qs:new Set(),set:new Set(),fng:new Set()});
    const w=map.get(k);w.set.add(pax);
    if(I.q>=0&&isOne(r[I.q]))w.qs.add(pax);
    if(I.fng>=0&&isOne(r[I.fng]))w.fng.add(pax);
  }
  const hasFng=I.fng>=0;
  const out=[...map.values()].map(w=>{const qs=visible([...w.qs].sort());return{y:w.y,m:w.m,d:w.d,ao:w.ao,q:qs.join(", "),qs,pax:visible([...w.set].sort()),n:w.set.size,fng:hasFng?visible([...w.fng]):null}});
  out.qsource=SHOW_QSOURCE&&(I.qsource>=0||I.qqsource>=0)?qsource:null; // Q-Source posts/Qs: [{y,m,d,ao,pax,post,q}]; none for FiA
  out.downrange=downrange;
  if(out.length)cachePut("workouts",{w:out.map(w=>[w.y,w.m,w.d,w.ao,w.qs,w.pax,w.n,w.fng]),qs:out.qsource,dr:downrange});
  return out;
}
// The workouts (and Q-Source rows) last saved in this browser, or [] if there's no saved copy
function fromCache(){
  const c=!SETUP_NEEDED&&cacheGet("workouts");if(!c)return [];
  const out=c.data.w.map(([y,m,d,ao,qs,pax,n,fng])=>({y,m,d,ao,q:qs.join(", "),qs,pax,n,fng}));
  out.qsource=c.data.qs;out.downrange=c.data.dr||[];return out;
}
// Verified downrange entries as credit for the PAX's own totals: workouts (one per PAX and date, flagged dr)
// and Q-Source rows. Region numbers (workouts, AOs, heatmap) leave them out.
function drCredit(list){
  const w=[],qs=[];
  for(const r of list||[]){if(!r.verified)continue;
    if(r.post)w.push({y:r.y,m:r.m,d:r.d,ao:r.ao,q:r.q?r.pax:"",qs:r.q?[r.pax]:[],pax:[r.pax],n:1,fng:null,dr:true,location:r.location});
    if(r.qsource)qs.push({y:r.y,m:r.m,d:r.d,ao:r.ao,pax:r.pax,post:true,q:r.qqsource,dr:true})}
  return {w,qs};
}


// ---- Sites tab: day, city, Q Source flags and retired for each AO ----------
const SITES_CSV_URL = csvUrl(CONFIG, CONFIG.tabs.sites);
const yes=v=>/^(true|y|yes|1)$/i.test(String(v||"").trim());
function sitesFromRows(rows){
  const C=CONFIG.cols.sites,I=headerIndex(rows[0],C);
  if(I.ao<0)throw new Error(`${CONFIG.tabs.sites}: column not found: ${C.ao}`);
  const v=(r,f)=>I[f]>=0?(r[I[f]]||"").trim():"";
  const map=new Map();
  for(const r of rows.slice(1)){const ao=v(r,"ao");if(!ao)continue;
    map.set(ao,{day:v(r,"day"),city:v(r,"city"),qsource:yes(v(r,"qsource")),qsourceOnly:yes(v(r,"qsourceOnly")),retired:yes(v(r,"retired"))||!!parseDate(v(r,"retired")),challenge:yes(v(r,"challenge"))})}
  if(map.size)cachePut("sites",[...map]);
  return map;
}
function sitesFromCache(){const c=cacheGet("sites");return new Map(c?c.data:[])}

// ---- Roster tab: name, date joined, home region, date named (optional) ---------
const ROSTER_CSV_URL = csvUrl(CONFIG, CONFIG.tabs.roster);
const dayOf=v=>{const d=parseDate(v);return d?Date.UTC(d.y,d.m-1,d.d)/864e5:null};
const minT=(a,b)=>a==null?b:b==null?a:Math.min(a,b);
// -> Map name -> {joined, named, region}; joined or named is null when that cell is blank
function rosterFromRows(rows){
  const C=CONFIG.cols.roster,I=headerIndex(rows[0],C);
  const missing=["name","joined"].filter(f=>I[f]<0);
  if(missing.length)throw new Error(`${CONFIG.tabs.roster}: column not found: ${missing.map(f=>C[f]).join(", ")}`);
  const map=new Map();
  for(const r of rows.slice(1)){const name=(r[I.name]||"").trim();if(!name||isRetiredName(name)||isClosedName(name))continue;
    const joined=dayOf(r[I.joined]),named=I.named>=0?dayOf(r[I.named]):null;if(joined==null&&named==null)continue;
    const region=(I.region>=0&&(r[I.region]||"").trim())||"Unknown",prev=map.get(name);
    if(!prev){map.set(name,{joined,named,region});continue}
    if(joined!=null&&(prev.joined==null||joined<prev.joined))prev.region=region; // duplicates: the earliest join's region,
    prev.joined=minT(prev.joined,joined);prev.named=minT(prev.named,named)}           // and the earliest dates
  if(map.size)cachePut("roster",[...map]);
  return map;
}
function rosterFromCache(){const c=cacheGet("roster");return c?new Map(c.data):null
}
// ---- Previous region (PREVIOUS_REGION): each PAX's first post there ------------
// -> Map name -> day number of their earliest workout in the previous region's data
function previousFromRows(rows){
  const C=CONFIG.cols.previous,I=headerIndex(rows[0],C);
  const missing=["date","pax"].filter(f=>I[f]<0);
  if(missing.length)throw new Error(`${CONFIG.tabs.previous}: column not found: ${missing.map(f=>C[f]).join(", ")}`);
  const map=new Map();
  for(const r of rows.slice(1)){const name=(r[I.pax]||"").trim(),t=dayOf(r[I.date]);if(!name||t==null||isRetiredName(name)||isClosedName(name))continue;
    if(!map.has(name)||t<map.get(name))map.set(name,t)}
  if(map.size)cachePut("previous",[...map]);
  return map;
}
function previousFromCache(){if(!HAS_PREVIOUS)return null;const c=cacheGet("previous");return c?new Map(c.data):null}
// Read the previous region's sheet (resolves to null without PREVIOUS_REGION or when it can't be read)
function fetchPrevious(){return HAS_PREVIOUS?fetchCSV(PREVIOUS_CSV_URL).then(previousFromRows).then(m=>m.size?m:previousFromCache(),()=>previousFromCache()):Promise.resolve(null)}
// A PAX who joined F3 before their FNG post here (Date Named, or a post in the previous region, earlier
// than that post) wasn't an FNG here: drop just that PAX's FNG mark, everywhere it shows. Changes workouts in place.
function dropEarlyFngs(workouts,roster,prev){
  if(!roster&&!prev)return;
  for(const w of workouts){if(!w.fng||!w.fng.length)continue;const t=Date.UTC(w.y,w.m-1,w.d)/864e5;
    w.fng=w.fng.filter(p=>{const j=minT(prev?prev.get(p):null,roster?(roster.get(p)||{}).named:null);return j==null||j>=t})}
}
// A PAX's F3versary (and Joined date): the earliest of their first post in the previous region,
// their Date Named on the Roster, and their first post here when they were an FNG on it.
// first = {t, fng} for their first post here (or null). -> {t, src: "previous"|"named"|"fng"} or null
function versaryStart(p,first,roster,prev){
  const c=[[prev&&prev.get(p),"previous"],[roster&&(roster.get(p)||{}).named,"named"],[first&&first.fng?first.t:null,"fng"]].filter(([t])=>t!=null);
  if(!c.length)return null;
  c.sort((a,b)=>a[0]-b[0]);return {t:c[0][0],src:c[0][1]};
}
// ---- Tower Data tab: qualifying 1st F and 3rd F events per PAX (challenges) ----
// -> {events:[1st F event names], events3:[3rd F event names], has3, pax: Map name -> {count, attended, count3, attended3}}
// An event column belongs to the count column before it: after "1st F Events" it's a 1st F event, after
// "3rd F Events" a 3rd F event (before either, 1st F). A blank count is worked out from the Ys.
function towerFromRows(rows,tab=CONFIG.tabs.tower){
  const C=CONFIG.cols.tower,I=headerIndex(rows[0],C);
  if(I.name<0)throw new Error(`${tab}: column not found: ${C.name}`);
  // Google answers with the sheet's first tab when a tab doesn't exist, so a challenge's own tab must have a count column
  if(tab!==CONFIG.tabs.tower&&I.events<0&&I.events3<0)throw new Error(`${tab}: no ${C.events||C.events3} column`);
  const is3=i=>I.events3>=0&&i>I.events3&&!(I.events>I.events3&&i>I.events);
  const all=rows[0].map((h,i)=>({h:String(h).trim(),i})).filter(e=>e.h&&e.i!==I.name&&e.i!==I.events&&e.i!==I.events3);
  const first=all.filter(e=>!is3(e.i)),third=all.filter(e=>is3(e.i)),pax=new Map();
  const tally=(r,list,i)=>{const at=list.filter(e=>yes(r[e.i])).map(e=>e.h),n=i>=0?parseInt(r[i],10):NaN;return [Number.isFinite(n)?n:at.length,at]};
  for(const r of rows.slice(1)){const name=(r[I.name]||"").trim();if(!name||isRetiredName(name)||isClosedName(name))continue;
    const [count,attended]=tally(r,first,I.events),[count3,attended3]=tally(r,third,I.events3);
    pax.set(name,{count,attended,count3,attended3})}
  return {events:first.map(e=>e.h),events3:third.map(e=>e.h),has3:I.events3>=0,pax};
}
// Every challenge's event tab (most share Tower Data): tab name -> towerFromRows() result. Only tabs a goal needs are read
const towerTabs=()=>HAS_CHALLENGE?[...new Set(CONFIG.challenges.filter(challengeHasEvents).map(c=>c.tab))]:[];
function towersFromCache(){const c=cacheGet("towers"),out=new Map();
  for(const t of towerTabs()){const x=c&&c.data[t];if(x)out.set(t,{...x,pax:new Map(x.pax)})}
  return out}
// Resolves to the saved copies with every tab that could be read swapped for live data
function fetchTowers(){
  const out=towersFromCache();
  return Promise.allSettled(towerTabs().map(t=>fetchCSV(csvUrl(CONFIG,t)).then(rows=>{const x=towerFromRows(rows,t);if(x.pax.size)out.set(t,x)}))).then(()=>{
    if(out.size)cachePut("towers",Object.fromEntries([...out].map(([t,x])=>[t,{...x,pax:[...x.pax]}])));return out});
}

// ---- Saved copy: the last live data, kept only in this browser ----------------
// Each page shows the saved copy straight away, then swaps in the live sheet and
// saves it again. Only the parsed fields the site uses are stored (never the raw
// sheet), keyed by sheet and tab so another sheet's data is never shown.
const CACHE_TABS={workouts:"master",sites:"sites",roster:"roster",towers:"tower",previous:"previous"};
const cacheKey=part=>`stats-cache:${sheetIdOf(part==="previous"?CONFIG.previous:CONFIG.sheet)}:${CONFIG.tabs[CACHE_TABS[part]]}:${part}`;
function cachePut(part,data){try{localStorage.setItem(cacheKey(part),JSON.stringify({saved:Date.now(),data}))}catch(e){}}
function cacheGet(part){try{const v=JSON.parse(localStorage.getItem(cacheKey(part))||"null");return v&&v.data!=null?v:null}catch(e){return null}}
// When the saved workouts were last fetched live, e.g. "Nov 30, 9:14 AM"
function cacheSavedAt(){const c=cacheGet("workouts");if(!c)return "";const d=new Date(c.saved);
  return `${MON[d.getMonth()].slice(0,3)} ${d.getDate()}${d.getFullYear()!==new Date().getFullYear()?", "+d.getFullYear():""}, ${d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})}`}
// The status line under the date picker: "live" (Last Updated · …), "checking" (saved copy while the sheet loads),
// "cached" (saved copy because the sheet couldn't be reached) or "error"
function setSource(el,state,text){
  el.classList.toggle("cached",state==="checking"||state==="cached");el.classList.toggle("stale",state==="cached"||state==="error");
  el.textContent=state==="checking"?`Showing the copy saved in this browser (${cacheSavedAt()}) · checking the sheet…`
    :state==="cached"?`⚠ Couldn't reach the sheet. Showing the copy saved in this browser on ${cacheSavedAt()}, so it may be out of date.`
    :text;
}

// "Last Updated · Nov 27, 2026": the date of the latest post entry in the data (workouts and any extra rows with y/m/d)
function lastUpdated(...lists){
  let best=0;for(const l of lists)for(const r of (l||[])){const k=r.y*10000+r.m*100+r.d;if(k>best)best=k}
  if(!best)return "Last Updated · –";
  const y=Math.floor(best/10000),m=Math.floor(best/100)%100,d=best%100;
  return `Last Updated · ${MON[m-1].slice(0,3)} ${d}, ${y}`;
}
// Until the site is set up (config.js), nothing is fetched: the page shows what to set instead
function fetchCSV(url){if(SETUP_NEEDED)return new Promise(()=>{});return fetch(url,{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(parseCSV)}
