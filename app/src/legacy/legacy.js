/* ---------- constantes ---------- */
const PAL=['#3987e5','#d95926','#199e70','#c98500','#d55181','#0ca30c','#9085e9','#e66767'];
const OTHER='#8a8a93';
const BOTS=new Set(['nightbot','streamelements','streamlabs','moobot','wizebot','fossabot','soundalerts','sery_bot','kofistreambot','commanderroot','botrixoficial','pokemoncommunitygame','own3d','blerp','streamstickers','tangiabot','lumiastream','creatisbot','frostytoolsdotcom','fourthwallhq','botisimo','coebot','deepbot','phantombot','stay_hydrated_bot','kikettebot','supibot','streamholicsbot']);
// Même règle que le collecteur : un pseudo en « …bot » n'est un bot que s'il est modérateur ou VIP de la chaîne.
const isBot=(u,tags={})=>BOTS.has(u)||(/bot$/.test(u)&&(tags.mod==='1'||/(^|,)(moderator|vip|broadcaster)\//.test(tags.badges||'')));
const MIN=60000,HOUR=3600000,DAY=86400000;
const UNKNOWN='?',OFFLINE='Hors ligne';
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('fr-FR');
const fmt1=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
// même règle que pct de app/src/lib/format.ts (style « auto », dont la garde : jamais « 100 % » tant qu'il reste quelqu'un) : les garder alignés
const pct=x=>{if(!isFinite(x))return '—';const t=(x*100).toFixed(x<.1?1:0).replace('.',',');return x<1&&parseFloat(t.replace(',','.'))>=100?'> 99 %':t+' %'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
// Dates et heures à l'heure de Paris, comme le collecteur : les jours et les périodes restent justes même si la page
// est ouverte sur un ordinateur réglé sur un autre fuseau horaire.
const TZ='Europe/Paris';
const tzFmt=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
let tzMin=NaN,tzVal=null; // cache sur la minute en cours (dayKey est appelé pour chaque message)
function tzParts(t){t=+t;const m=Math.floor(t/MIN);
  const base=m===tzMin?tzVal:(()=>{const o={};for(const p of tzFmt.formatToParts(new Date(m*MIN)))o[p.type]=p.value;tzMin=m;return tzVal={y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute}})();
  return {...base,s:Math.floor(t/1000)%60}}
const dayKey=t=>{const p=tzParts(t);return p.y+'-'+pad(p.mo)+'-'+pad(p.d)};
const hhmm=t=>{const p=tzParts(t);return pad(p.h)+'h'+pad(p.mi)};
const hourOf=t=>tzParts(t).h;
const dayLbl=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',timeZone:TZ});
function parisMidnight(t){const p=tzParts(t),u=Date.UTC(p.y,p.mo-1,p.d);let g=u;
  for(let i=0;i<2;i++){const q=tzParts(g);g=u-(Date.UTC(q.y,q.mo-1,q.d,q.h,q.mi)-Math.floor(g/MIN)*MIN)}return g}
const dur=ms=>{const m=Math.round(ms/MIN);return m<60?m+' min':Math.floor(m/60)+' h '+pad(m%60)};
// médiane vraie (moyenne des deux valeurs du milieu quand leur nombre est pair), comme app/src/lib/overlap-days.ts ; NaN si vide
const median=a=>{if(!a.length)return NaN;const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
const maxOf=(a,f=x=>x)=>a.reduce((m,x)=>Math.max(m,f(x)),-Infinity);
const minOf=(a,f=x=>x)=>a.reduce((m,x)=>Math.min(m,f(x)),Infinity);

/* ---------- état ---------- */
let cfg={chans:window.__VITRINE__?['orbitale','perseide','cassiope','novae']:['etoiles','xari','gotaga','kamet0'],clientId:'',token:'',mode:'local',sbUrl:'',sbKey:'',sbCode:'',localChans:null};
try{if(!window.__VITRINE__)Object.assign(cfg,JSON.parse(localStorage.getItem('to2-cfg')||'{}'))}catch(e){} // vitrine publique : jamais de réglage enregistré, donc ni Supabase ni Twitch
delete cfg.lang; // 2.19.0 : le filtre Langue n'existe plus ; un choix enregistré avant ne doit plus cacher de chaînes
const saveCfg=()=>{try{localStorage.setItem('to2-cfg',JSON.stringify(cfg))}catch(e){}};
// Compteur sûr : un mot du chat peut s'appeler « constructor » ou « toString », qui existent déjà sur tout objet JavaScript.
const cnt=(o,k)=>Object.hasOwn(o,k)&&typeof o[k]==='number'?o[k]:0;
const freshDB=()=>({presence:{},minutes:{},snaps:[],events:[],words:{},vods:{},meta:{},clips:{},ecoute:{},switches:{},trackedMs:0,revs:{},hashed:true});
let DB=freshDB();
let ws=null,running=false,sessionStart=0,timers=[],dirty=false;
const curMin={};      // canal -> {mt,m,set}
const curGame={};     // canal -> jeu actuel
const info={};        // canal -> {live,v,g,ti,since}
let apiState='';      // '', 'ok', message d'erreur
let tab=/[?&]ensemble=/.test(location.search)?'overview':/[?&]profil=/.test(location.search)?'channel':/[?&]audiences=/.test(location.search)?'audiences':/[?&]chat=/.test(location.search)?'chat':/[?&]clip=/.test(location.search)?'clip':/[?&]jeu=/.test(location.search)?'game':/[?&]rosters=/.test(location.search)?'rosters':/[?&]reglages=/.test(location.search)?'settings':'map',period='today', /* 2.1.0 : ouverture sur la Carte (App.tsx, firstTab) ; ?profil=… ouvre Par chaîne, ?audiences=… Audiences, ?chat=… Chat (onglets internes), ?clip=… Clip, ?jeu=… Par jeu, ?rosters=… Rosters, ?reglages=… Réglages (onglets internes) */ selChan=null,selChat='*',selClip='*',lastMap=0;

const colorOf=c=>{const i=shown().indexOf(c); // rang dans la liste suivie
  return i>=0&&i<8?PAL[i]:OTHER};
/* ---------- photos de profil des streamers ----------
   Envoyées par le collecteur (1.4.1+) dans son statut, ou demandées à l'API Twitch si elle est configurée ici.
   Gardées dans ce navigateur pour s'afficher tout de suite au prochain chargement. Elles sont collées sur la planète de la
   chaîne ; sans photo : la planète à sa couleur, avec son initiale. */
cfg.avatars=cfg.avatars||{};
const setAvatar=(c,u)=>{if(c&&u&&/^https:\/\//.test(u)&&cfg.avatars[c]!==u){cfg.avatars[c]=u;saveCfg();if(window.planetPhotoChanged)window.planetPhotoChanged(c);return true}return false};
const avUrl=c=>(info[c]&&info[c].img)||cfg.avatars[c]||'';
window.channelPhoto=avUrl; // lib/planet.ts : la photo des surfaces qui n'en reçoivent pas
// Planète de la chaîne (27/11 : sa photo collée sur une planète à facettes). « planet » : style global (index.css) ;
// « av » : taille et marges dans le contexte de l'ancien code (legacy.css). L'image vient de lib/planet.ts (window.planetInner),
// la même que ChannelAvatar en React. window.planetRing : les 3 chaînes les plus fortes de la vue, mis à jour par render().
const ringOf=c=>!!(window.planetRing&&window.planetRing.has(c));
function av(c,size=''){const cl='planet av'+(size?' '+size:'');
  return `<span class="${cl}" aria-hidden="true" style="--c:${colorOf(c)}">${window.planetInner?window.planetInner(c,ringOf(c),colorOf(c),avUrl(c)):esc((c||'?')[0].toUpperCase())}</span>`}
const avTried=new Set();
async function loadAvatars(extra=[]){
  if(!apiReady())return;const need=[...new Set(cfg.chans.concat(extra))].filter(c=>!cfg.avatars[c]&&!avTried.has(c));if(!need.length)return;need.forEach(c=>avTried.add(c));
  let got=false;
  for(let i=0;i<need.length;i+=100){try{const r=await helix('users?'+need.slice(i,i+100).map(c=>'login='+encodeURIComponent(c)).join('&'));
    for(const u of r.data)if(setAvatar(u.login.toLowerCase(),u.profile_image_url))got=true}catch(e){}}
  if(got)autoRender()}

/* ---------- stockage (IndexedDB) ---------- */
const idb={db:null,
  open(){return new Promise(res=>{if(!window.indexedDB)return res(null);const r=indexedDB.open('twitch-overlap-v2',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{this.db=r.result;res(this.db)};r.onerror=()=>res(null)})},
  get(k){return new Promise(res=>{if(!this.db)return res(null);const q=this.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})},
  put(k,v){return new Promise(res=>{if(!this.db)return res(false);const tx=this.db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)})},
};
const nJ=n=>n+(n>1?' jours':' jour');function prune(){ // en mode collecteur, mêmes durées que le ménage de la base (envoyées par le collecteur 1.3)
  const R=(cfg.mode==='cloud'&&cloud.status&&cloud.status.retention)||{},jM=+R.minutes||14,jP=+R.presence||60;
  const now=Date.now(),dMin=dayKey(now-jP*DAY);
  for(const k in DB.minutes)if(DB.minutes[k].t<now-jM*DAY)delete DB.minutes[k];
  for(const k in DB.presence)if(DB.presence[k].d<dMin)delete DB.presence[k];
  DB.snaps=DB.snaps.filter(s=>s.t>now-(+R.snaps||30)*DAY);
  DB.events=DB.events.filter(e=>e.t>now-(e.type==='raid'?60:(+R.events||60))*DAY); // raids : 60 j, comme syncRaids les relit (2.20.0)
  const dW=dayKey(now-30*DAY);
  for(const k in DB.words){const W=DB.words[k];if(W.d<dW){delete DB.words[k];continue}
    if(Object.keys(W.w).length>1500)W.w=Object.fromEntries(Object.entries(W.w).sort((a,b)=>b[1]-a[1]).slice(0,600));
    if(Object.keys(W.e).length>800)W.e=Object.fromEntries(Object.entries(W.e).sort((a,b)=>b[1]-a[1]).slice(0,300))}
  for(const c in DB.vods)DB.vods[c]=DB.vods[c].filter(v=>v.start>now-30*DAY);
  for(const c in DB.meta)DB.meta[c]=DB.meta[c].filter(x=>x.t>now-60*DAY);
  for(const k in DB.clips)if(DB.clips[k].ts<now-30*DAY)delete DB.clips[k];
  for(const k in DB.ecoute||{})if(DB.ecoute[k].e<now-60*DAY)delete DB.ecoute[k];
  for(const k in DB.switches||{})if(DB.switches[k].d<dMin)delete DB.switches[k]; // même durée que les présences
}
function track(){if(running){const now=Date.now();DB.trackedMs+=now-(persist.last||sessionStart);persist.last=now}}
/* ---------- périodes d'écoute (mode « Ce navigateur ») ----------
   Même principe que le collecteur 1.4 : une période par chaîne, prolongée toutes les 30 s tant que le chat est connecté.
   Plus de 4 min sans prolongation (onglet fermé, PC en veille) referme la période. Les graphiques grisent le reste. */
const pageEcoute={};
function noteListening(now=Date.now()){
  const ok=running&&!!ws&&ws.readyState===1;
  for(const c in pageEcoute)if(!ok||!cfg.chans.includes(c)||now-pageEcoute[c].e>4*MIN)delete pageEcoute[c];
  if(!ok)return;DB.ecoute=DB.ecoute||{};
  for(const c of cfg.chans){const p=pageEcoute[c]||(pageEcoute[c]={s:now,e:now});p.e=now;DB.ecoute[c+'|'+p.s]={c,s:p.s,e:now}}
  dirty=true}
async function persist(){
  noteListening();track();
  flushMinutes(false);
  if(dirty||!running){prune();await idb.put(dbKey(),DB);dirty=false}
}

/* ---------- ingestion du chat ---------- */
function parseIrc(line){
  let tags={},rest=line;
  if(rest[0]==='@'){const i=rest.indexOf(' ');for(const kv of rest.slice(1,i).split(';')){const j=kv.indexOf('=');tags[kv.slice(0,j)]=kv.slice(j+1)}rest=rest.slice(i+1)}
  let prefix='';if(rest[0]===':'){const i=rest.indexOf(' ');prefix=rest.slice(1,i);rest=rest.slice(i+1)}
  const sp=rest.indexOf(' '),cmd=sp<0?rest:rest.slice(0,sp),params=sp<0?'':rest.slice(sp+1);
  const m=params.match(/^#(\S+)/),ti=params.indexOf(' :');
  return {tags,nick:prefix.split('!')[0],cmd,chan:m?m[1]:'',text:ti>=0?params.slice(ti+2):''};
}
function addEvent(c,type,from,n,t){DB.events.push({t,c,type,from:from||null,n:n||1});dirty=true}
/* ---------- empreinte des pseudos (mode « Ce navigateur ») ----------
   Comme le collecteur, la page ne garde jamais un pseudo en clair : seulement une empreinte salée,
   qui suffit pour compter et croiser les audiences. Le sel est propre à ce navigateur. */
function cyrb53(str,seed=0){let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;
  for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507);h1^=Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507);h2^=Math.imul(h1^(h1>>>13),3266489909);
  return 4294967296*(2097151&h2)+(h1>>>0)}
if(!cfg.sel){try{cfg.sel=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')}catch(e){cfg.sel=String(Math.random()).slice(2)+Date.now()}saveCfg()}
const hashCache=new Map();
function hashUser(login){let h=hashCache.get(login);if(h)return h;if(hashCache.size>200000)hashCache.clear();
  h=cyrb53(cfg.sel+':'+login).toString(36)+cyrb53(login+':'+cfg.sel,7).toString(36).slice(0,3);hashCache.set(login,h);return h}
// Données enregistrées avant cette version (pseudos en clair) : on les convertit une fois.
function hashLegacy(db){
  if(!db||db.hashed)return db;
  const P={};for(const p of Object.values(db.presence||{})){const u=hashUser(p.u),k=u+'|'+p.c+'|'+p.d+'|'+p.g,o=P[k];
    if(!o)P[k]={...p,u};else{o.f=Math.min(o.f,p.f);o.l=Math.max(o.l,p.l);o.n+=p.n}}
  db.presence=P;for(const e of db.events||[])if(e.type==='bits')e.from=null;db.hashed=true;return db}
// Base relue depuis le navigateur : celle du collecteur est déjà en empreintes, celle du mode navigateur peut dater d'avant.
// On restaure aussi les revs pour ne pas tout re-télécharger depuis Supabase.
function restoreDB(saved){
  const db=Object.assign(freshDB(),saved,{hashed:cfg.mode==='cloud'||!!saved.hashed,revs:saved.revs||{}});
  if(!db.hashed){hashLegacy(db);dirty=true}return db
}
const lastChanPage=new Map(); // empreinte → chaîne et heure de son dernier message (mode « Ce navigateur »)
function onChat(c,login,tags,t,text){
  if(!login||isBot(login,tags))return;
  const u=hashUser(login),d=dayKey(t),g=curGame[c]||UNKNOWN,k=u+'|'+c+'|'+d+'|'+g;
  let p=DB.presence[k];if(!p)p=DB.presence[k]={u,c,d,g,f:t,l:t,n:0};
  // changement de stream, compté message par message comme le collecteur 1.5 : message suivant chez une autre chaîne, moins de 3 h après
  const prev=lastChanPage.get(u);
  if(prev&&prev.c!==c&&t-prev.t<=3*HOUR){DB.switches=DB.switches||{};const sk=u+'|'+d+'|'+prev.c+'|'+c;const s=DB.switches[sk]||(DB.switches[sk]={u,d,a:prev.c,b:c,n:0});s.n++}
  lastChanPage.set(u,{c,t});
  p.l=t;p.n++;
  const mt=Math.floor(t/MIN)*MIN;let cm=curMin[c];
  if(!cm||cm.mt!==mt){if(cm)flushOne(c,cm);cm=curMin[c]={mt,m:0,set:new Set(),r:0,h:0,n:0,q:0,e:{},k:{}}}
  cm.m++;cm.set.add(u);
  const A=analyseText(text||'',tags.emotes,c),kind=classify(c,login,tags,t,A.text,A.emotes);
  cm.k[kind]=cnt(cm.k,kind)+1;
  cm.r+=A.moods.rire;cm.h+=A.moods.hype;cm.n+=A.moods.negatif;cm.q+=A.moods.question;
  for(const e of A.emotes)cm.e[e]=cnt(cm.e,e)+1;
  const wk=c+'|'+d;let W=DB.words[wk];if(!W)W=DB.words[wk]={c,d,w:{},e:{},moods:{rire:0,hype:0,negatif:0,question:0},k:{},n:0};
  W.n++;W.k=W.k||{};W.k[kind]=cnt(W.k,kind)+1;for(const k in A.moods)if(A.moods[k])W.moods[k]++;
  for(const w of A.words)W.w[w]=cnt(W.w,w)+1;for(const e of A.emotes)W.e[e]=cnt(W.e,e)+1;
  if(tags.bits)addEvent(c,'bits',null,+tags.bits,t);
  if(tags['first-msg']==='1')addEvent(c,'first',null,1,t);
  dirty=true;
}
function onNotice(c,tags,t){
  const id=tags['msg-id'];
  if(id==='sub'||id==='resub')addEvent(c,'sub',null,1,t);
  else if(id==='submysterygift')addEvent(c,'gift',null,+tags['msg-param-mass-gift-count']||1,t);
  else if(id==='subgift'&&!tags['msg-param-community-gift-id'])addEvent(c,'gift',null,1,t);
  else if(id==='raid')addEvent(c,'raid',(tags['msg-param-login']||'').toLowerCase(),+tags['msg-param-viewerCount']||0,t);
}
// CLEARCHAT : timeout (pseudo + durée), ban (pseudo sans durée) ou chat vidé (sans pseudo). Le pseudo n'est pas gardé.
function onClearChat(c,tags,t,target){addEvent(c,!target?'clear':tags['ban-duration']?'timeout':'ban',null,1,t)}
function minuteRec(c,cm){return {c,t:cm.mt,m:cm.m,u:cm.set.size,g:curGame[c]||UNKNOWN,r:cm.r,h:cm.h,n:cm.n,q:cm.q,e:Object.entries(cm.e).sort((a,b)=>b[1]-a[1]).slice(0,3),k:{...cm.k}}}
// Une minute déjà enregistrée (Arrêter puis Démarrer dans la même minute) est complétée, pas écrasée.
function flushOne(c,cm){const key=c+'|'+cm.mt,r=minuteRec(c,cm),o=DB.minutes[key];
  if(o){for(const f of ['m','r','h','n','q'])r[f]+=o[f]||0;r.u=Math.max(r.u,o.u||0);if(o.g&&o.g!==UNKNOWN)r.g=o.g;
    for(const x in o.k||{})r.k[x]=cnt(r.k,x)+o.k[x];
    const E={};for(const [k,v] of [...(o.e||[]),...r.e])E[k]=cnt(E,k)+v;r.e=Object.entries(E).sort((a,b)=>b[1]-a[1]).slice(0,3)}
  DB.minutes[key]=r;dirty=true}
function flushMinutes(all){const now=Math.floor(Date.now()/MIN)*MIN;for(const c in curMin){const cm=curMin[c];if(cm&&(all||cm.mt<now)){flushOne(c,cm);delete curMin[c]}}}

function connect(){
  ws=new WebSocket('wss://irc-ws.chat.twitch.tv:443');
  ws.onopen=()=>{
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');ws.send('PASS SCHMOOPIIE');ws.send('NICK justinfan'+Math.floor(1000+Math.random()*80000));
    cfg.chans.forEach((c,i)=>setTimeout(()=>{if(ws&&ws.readyState===1)ws.send('JOIN #'+c)},i*600));
    $('dot').className='dot on';noteListening();
  };
  ws.onmessage=e=>{const t=Date.now();for(const line of e.data.split('\r\n')){if(!line)continue;
    if(line.startsWith('PING')){ws.send('PONG :tmi.twitch.tv');continue}
    const m=parseIrc(line);if(!m.chan||!cfg.chans.includes(m.chan))continue;
    if(m.cmd==='PRIVMSG')onChat(m.chan,m.tags.login||m.nick,m.tags,t,m.text);
    else if(m.cmd==='USERNOTICE')onNotice(m.chan,m.tags,t);
    else if(m.cmd==='CLEARCHAT')onClearChat(m.chan,m.tags,t,m.text.trim());
    else if(m.cmd==='CLEARMSG')addEvent(m.chan,'del',null,1,t);}};
  ws.onclose=()=>{noteListening();$('dot').className='dot';if(running)setTimeout(()=>{if(running)connect()},3000)};
}

/* ---------- API Twitch ---------- */
async function helix(path){
  const r=await fetch('https://api.twitch.tv/helix/'+path,{headers:{'Client-Id':cfg.clientId,'Authorization':'Bearer '+cfg.token}});
  if(r.status===401)throw new Error('jeton refusé (401), régénère-le dans Réglages');
  if(!r.ok)throw new Error('API Twitch : erreur '+r.status);
  return r.json();
}
const apiReady=()=>!!(cfg.clientId&&cfg.token);
async function pollStreams(){
  if(!apiReady()||!cfg.chans.length)return;
  try{
    const t=Date.now(),seen=new Set();
    for(let i=0;i<cfg.chans.length;i+=100){
      const r=await helix('streams?first=100&'+cfg.chans.slice(i,i+100).map(c=>'user_login='+encodeURIComponent(c)).join('&'));
      for(const s of r.data){const c=s.user_login.toLowerCase();seen.add(c);
        const g=s.game_name||UNKNOWN;curGame[c]=g;
        info[c]={live:true,v:s.viewer_count,g,ti:s.title,since:Date.parse(s.started_at),uid:s.user_id};
        DB.snaps.push({t,c,live:1,v:s.viewer_count,g})}
    }
    for(const c of cfg.chans)if(!seen.has(c)){
      const was=info[c]&&info[c].live;info[c]={live:false};curGame[c]=OFFLINE;
      if(was!==false)DB.snaps.push({t,c,live:0,v:0,g:OFFLINE});
    }
    apiState='ok';dirty=true;
    findVods();
  }catch(e){apiState=e.message}
}
const vodTried={};
async function findVods(){ // retrouve la VOD du live en cours pour faire des liens horodatés
  // réessayé à chaque relevé tant qu'elle n'est pas trouvée, 15 fois au plus par live (comme le collecteur)
  for(const c of cfg.chans){const I=info[c];if(!I||!I.live||!I.uid)continue;
    if((DB.vods[c]||[]).some(v=>Math.abs(v.start-I.since)<20*MIN))continue;
    const tr=vodTried[c]&&vodTried[c].since===I.since?vodTried[c]:(vodTried[c]={since:I.since,n:0});if(tr.n>=15)continue;tr.n++;
    try{const v=(await helix('videos?type=archive&first=1&user_id='+I.uid)).data[0];
      if(v&&Math.abs(Date.parse(v.created_at)-I.since)<20*MIN){(DB.vods[c]=DB.vods[c]||[]).push({id:v.id,start:Date.parse(v.created_at)});dirty=true}}catch(e){}}
}

/* ---------- mode collecteur (Supabase) ---------- */
const dbKey=()=>cfg.mode==='cloud'?'db-cloud':'db';
const isCloud=()=>cfg.mode==='cloud'&&!!cfg.sbUrl&&!!cfg.sbKey;
const cloud={status:null,syncing:false,last:0,err:'',progress:0,timer:null,gen:0};
const sbBase=()=>cfg.sbUrl.trim().replace(/\/+$/,'');
// x-board-code : le code du tableau de bord (« codeTableau » de config.json). La base ne rend ses lignes qu'avec ce code (fonction SQL board_ok) :
// la clé publique, visible dans le navigateur, ne lit plus rien toute seule.
function sbH(extra={}){const h={apikey:cfg.sbKey,...extra};if(!cfg.sbKey.startsWith('sb_'))h.Authorization='Bearer '+cfg.sbKey;if(cfg.sbCode)h['x-board-code']=cfg.sbCode;return h}
async function sbReq(path,opts={}){const r=await fetch(sbBase()+'/rest/v1/'+path,{...opts,headers:sbH(opts.headers)});
  const t=await r.text();
  if(!r.ok){
    let code;try{code=JSON.parse(t)?.code}catch{}
    throw Object.assign(new Error('Supabase '+r.status+' '+t.slice(0,140)),{status:r.status,code})}
  return t?JSON.parse(t):null}
const CLOUD_TABLES=['presence','minutes','snaps','events','words','vods','chan_meta','clips','ecoute','switches'];
const CLOUD_OPTIONAL=['chan_meta','clips','ecoute','switches']; // tables ajoutées par les collecteurs 1.2, 1.4 et 1.5 : une base plus ancienne peut ne pas les avoir
// Relevés et événements n'ont pas de clé : une ligne relue s'ajouterait à celle déjà là. Pendant un « Resync depuis le début », ils
// attendent donc ici et remplacent la copie d'un coup (applyResync), une fois la lecture réussie.
let resync=null;
function mergeRow(t,r){
  if(t==='presence')DB.presence[r.u+'|'+r.c+'|'+r.d+'|'+r.g]={u:r.u,c:r.c,d:r.d,g:r.g,f:+r.f,l:+r.l,n:r.n};
  else if(t==='minutes')DB.minutes[r.c+'|'+r.t]={c:r.c,t:+r.t,m:r.m,u:r.u,g:r.g,r:r.r,h:r.h,n:r.n,q:r.q,e:r.e||[],k:r.k||{}};
  else if(t==='snaps')(resync||DB).snaps.push({c:r.c,t:+r.t,live:r.live,v:r.v,g:r.g});
  else if(t==='events')(resync||DB).events.push({t:+r.t,c:r.c,type:r.type,from:r.frm,n:r.n});
  else if(t==='words')DB.words[r.c+'|'+r.d]={c:r.c,d:r.d,w:r.w||{},e:r.e||{},moods:r.moods||{},k:r.k||{},n:r.n};
  else if(t==='vods'){const a=DB.vods[r.c]=DB.vods[r.c]||[];if(!a.some(v=>v.id===r.id))a.push({id:r.id,start:+r.start})}
  else if(t==='chan_meta'){DB.meta=DB.meta||{};const a=DB.meta[r.c]=DB.meta[r.c]||[];
    if(!a.some(x=>x.t===+r.t)){a.push({t:+r.t,fol:r.fol==null?null:+r.fol,br:r.br?1:0,lab:r.lab||[],tg:r.tg||[],lg:r.lg,cs:r.cs||{}});a.sort((x,y)=>x.t-y.t)}}
  else if(t==='clips'){DB.clips=DB.clips||{};DB.clips[r.c+'|'+r.id]={c:r.c,id:r.id,ts:+r.ts,d:+r.d,v:r.v,ti:r.ti||'',ex:r.ex,
    // chat pendant le clip, noté par la base (build_clip_scores) : seulement s'il vaut pour ce « ts » (un clip peut être recalé ensuite)
    ...(r.cts!=null&&+r.cts===+r.ts?{cm:r.cm,cb:r.cb,cw:r.cw}:null)}}
  else if(t==='ecoute'){DB.ecoute=DB.ecoute||{};DB.ecoute[r.c+'|'+r.s]={c:r.c,s:+r.s,e:+r.e}}
  else if(t==='switches'){DB.switches=DB.switches||{};DB.switches[r.u+'|'+r.d+'|'+r.a+'|'+r.b]={u:r.u,d:r.d,a:r.a,b:r.b,n:+r.n}}
}
// Remplace la copie par ce que la base vient de rendre, à partir de sa plus ancienne ligne : le navigateur garde des journées que la base a
// déjà purgées, elles restent. Les raids viennent surtout de raid_events (syncRaids, qui écarte les doublons) : ceux déjà là restent aussi.
function applyResync(){
  const oldest=l=>l.reduce((m,x)=>Math.min(m,x.t),Infinity),S=resync.snaps,E=resync.events,s0=oldest(S),e0=oldest(E);
  const raids=DB.events.filter(e=>e.type==='raid'),known=e=>raids.some(x=>x.c===e.c&&x.from===e.from&&Math.abs(x.t-e.t)<60000);
  DB.snaps=DB.snaps.filter(x=>x.t<s0).concat(S);
  DB.events=DB.events.filter(x=>x.t<e0||x.type==='raid').concat(E.filter(e=>e.type!=='raid'||!known(e)));
  resync=null;
}
// Une synchro en cours écrit dans DB au fil des réponses. Si DB est remplacée pendant ce temps (Connecter, Tout effacer,
// changement de mode), elle doit s'arrêter : sinon elle remplirait la nouvelle base à partir du milieu d'une table, et les
// lignes d'avant ne seraient plus jamais téléchargées. cloud.gen change à chaque remplacement.
function cloudReset(){cloud.gen++;cloud.syncing=false;cloud.progress=0}

// Les raids ne sont pas dans « events » : le collecteur les écrit dans raid_events (sans colonne rev, on suit donc l'id).
// Ils entrent dans DB.events au format des autres événements, que lisent tous les blocs « raids ». La chaîne de l'événement
// est celle qui reçoit. Une même paire à moins d'une minute compte pour un seul raid (doublons dans la table, 23 au 25/11).
async function syncRaids(stale,syncFromMs){
  const seen=new Map(),isNew=e=>{const k=e.from+'|'+e.c,ts=seen.get(k)||[];
    if(ts.some(t=>Math.abs(t-e.t)<60000))return false;
    ts.push(e.t);seen.set(k,ts);return true};
  for(const e of DB.events)if(e.type==='raid')isNew(e);
  // caches d'avant la 2.20.0 : raids purgés avec les événements, une seule relecture complète (les doublons sont écartés ci-dessus)
  if(!DB.raids60){DB.revs.raid_events=0;DB.raids60=1}
  let last=DB.revs.raid_events||0,added=0;
  for(;;){
    let rows;
    try{rows=await sbReq(`raid_events?select=id,ts,from_channel,to_channel,viewers&id=gt.${last}&ts=gte.${syncFromMs}&order=id.asc&limit=1000`)}
    catch(e){if(/PGRST205|42P01|Supabase 404/.test(e.message))return added;throw e} // base d'avant la table raid_events
    if(stale()||!rows||!rows.length)return added;
    for(const r of rows){const e={t:+r.ts,c:r.to_channel,type:'raid',from:r.from_channel,n:r.viewers||0};
      if(isNew(e)){DB.events.push(e);added++}}
    last=DB.revs.raid_events=+rows[rows.length-1].id;
    if(rows.length<1000)return added;
  }
}

// Les dictionnaires de words sont volumineux. Toujours reprendre après la dernière
// révision intégrée, y compris si une tentative échoue au milieu de la pagination.
const WORDS_LIMIT=250,WORDS_DELAYS=[500,1000];
async function readWordsPage(rev,stale){
  const path='words?select=*'+(rev?'&rev=gt.'+rev:'')+'&order=rev.asc&limit='+WORDS_LIMIT;
  for(let i=0;!stale();i++){
    const start=Date.now();
    try{
      const rows=await sbReq(path);
      if(!Array.isArray(rows))throw new SyntaxError('Réponse incomplète');
      return rows
    }catch(e){
      if(stale())return;
      // Liste blanche uniquement : jamais le corps, les en-têtes ou le texte de l'erreur.
      const http=Number.isInteger(e.status)?e.status:0;
      const code=typeof e.code==='string'&&/^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(e.code)?e.code:null;
      const retry=http?[408,429,500,502,503,504].includes(http):['TypeError','AbortError','TimeoutError','SyntaxError'].includes(e.name);
      const diagnostic={at:Date.now(),http,code,ms:Date.now()-start,rev,limit:WORDS_LIMIT,attempt:i+1};
      console.warn('words',diagnostic);
      try{sessionStorage.setItem('to2-words-last-error',JSON.stringify(diagnostic))}catch{}
      if(!retry||i===WORDS_DELAYS.length){
        throw new Error('words : '+(http?'HTTP '+http:'lecture impossible')+(code?' ('+code+')':'')+
          ', après révision '+rev+', tentative '+(i+1)+', '+diagnostic.ms+' ms')}
      await new Promise(resolve=>setTimeout(resolve,WORDS_DELAYS[i]))
    }
  }
}

async function cloudSync(){
  if(!isCloud()||cloud.syncing)return;
  const gen=cloud.gen,stale=()=>gen!==cloud.gen;cloud.syncing=true;
  const syncFromMs = Date.now() - 60*DAY; // recalculé à chaque sync
  try{
    DB.revs=DB.revs||{};
    // la base protège la lecture par le code du tableau : sans lui (ou avec un mauvais), elle rend zéro ligne sans erreur, et le tableau
    // paraîtrait vide. On le dit clairement. Une base pas encore à jour n'a pas cette fonction : on passe.
    let ok=null;try{ok=await boardOk()}catch(e){} // lecture en échec : on continue, la suite de la synchro dira l'erreur
    if(ok===false)throw new Error(cfg.sbCode?'C'+CODE_REFUSED.slice(1)+'. Vérifie-le dans Réglages → Source des données'
      :'Code du tableau de bord manquant : colle le « codeTableau » de config.json dans Réglages → Source des données');
    // caches d'avant la 2.21.0 : clips déjà lus sans les chiffres du chat (cm, cb, cw), une seule relecture complète (même clé, sans doublon)
    if(!DB.clipScores){DB.revs.clips=0;DB.clipScores=1}
    let total=0;
    for(const t of CLOUD_TABLES)for(;;){
      let rows;
      const rev = DB.revs[t]||0;
      // Pour le premier sync (rev=0), utiliser un filtre temporel sur les tables volumineuses
      // pour éviter le timeout 57014
      try{
        if(t==='words')rows=await readWordsPage(rev,stale);
        else if(rev===0){
          if(t==='presence'||t==='events'||t==='minutes'||t==='snaps'){
            const col = (t==='presence')?'f':'t';
            rows = await sbReq(`${t}?select=*&${col}=gte.${syncFromMs}&order=rev.asc&limit=1000`);
          }else{
            rows = await sbReq(`${t}?select=*&order=rev.asc&limit=1000`);
          }
        }else{
          rows = await sbReq(`${t}?select=*&rev=gt.${rev}&order=rev.asc&limit=1000`);
        }
      }catch(e){ // base ancienne sans une table optionnelle : on passe à la suivante au lieu d'arrêter toute la synchro
        if(CLOUD_OPTIONAL.includes(t)&&/PGRST205|42P01|Supabase 404/.test(e.message))break;
        throw e}
      if(stale())return;
      for(const r of rows)mergeRow(t,r);total+=rows.length;if(rows.length)DB.revs[t]=+rows[rows.length-1].rev;
      if(rows.length<(t==='words'?WORDS_LIMIT:1000))break;cloud.progress=total;pushStatus();
    }
    if(resync)applyResync();
    total+=await syncRaids(stale,syncFromMs);if(stale())return;
    const st=(await sbReq('collector_status?select=*'))[0]||null;if(stale())return;cloud.status=st;
    // Le statut des chaînes (live, viewers, jeu) n'est valable que si le collecteur vient de l'envoyer : sinon c'est
    // celui du moment où il s'est arrêté, et une chaîne resterait « LIVE » des heures après la fin de son live.
    for(const k in info)delete info[k];
    if(st){DB.trackedMs=+st.tracked_ms||0;const fresh=!!st.last_seen&&Date.now()-st.last_seen<3*MIN;
      for(const c in st.info||{}){const I=st.info[c];if(I.img)setAvatar(c,I.img);info[c]=fresh?I:{img:I.img};curGame[c]=fresh&&I.live?I.g:OFFLINE}}
    const ch=await sbReq('channels?select=c&order=added.asc');if(stale())return;cfg.chans=ch.map(r=>r.c);saveCfg();buildChanSel();
    cloud.err='';cloud.last=Date.now();if(total)dirty=true;await persist();
  }catch(e){if(!stale())cloud.err=e.message}
  finally{if(!stale()){cloud.syncing=false;cloud.progress=0;pushStatus()}}
}
const collectorOnline=()=>!!(cloud.status&&cloud.status.last_seen&&Date.now()-cloud.status.last_seen<3*MIN);

// Force un sync complet depuis le début (utile pour récupérer des données manquantes)
async function forceFullResync(){
  if(!isCloud())throw new Error('Mode local : impossible de faire un resync depuis le cloud');
  if(!cloud.status)throw new Error('Cloud non connecté');
  const db=DB,savedRevs={...DB.revs};
  cloudReset(); // arrête une synchro en cours : elle ne doit rien écrire dans la copie en attente
  DB.revs={};resync={snaps:[],events:[]};
  try{
    await cloudSync();
    if(DB!==db)throw new Error('la source des données a changé pendant la lecture');
    if(cloud.err) throw new Error(cloud.err);
    return true;
  }catch(e){
    // échec : on reprend où on en était. Après une réussite, au contraire, les nouveaux repères restent : revenir aux anciens relirait
    // les lignes arrivées depuis, et les compterait deux fois.
    if(DB===db)DB.revs=savedRevs;
    throw e;
  }finally{resync=null}
}
const hasApi=()=>cfg.mode==='cloud'?!!((cloud.status&&cloud.status.api==='ok')||DB.snaps.length):apiReady();
const liveData=()=>running||(isCloud()&&collectorOnline());
// La liste des chaînes ne se modifie qu'avec le code du tableau de bord (collecteur 1.3) : la clé publique seule ne suffit plus.
// add_channels et remove_channels renvoient 0 SANS erreur sur mauvais code ou adresse bloquée (une erreur annulerait le comptage de
// l'échec), mais aussi quand il n'y a rien à faire. On demande donc d'abord à board_ok (lecture seule, ne compte aucun échec), on
// n'écrit pas s'il refuse, et on n'annonce que ce que la liste relue dans la base montre.
const CODE_REFUSED='code du tableau de bord refusé : « codeTableau » (config.json) est incorrect, ou ton adresse est bloquée 30 minutes après trop d\'essais ratés';
// true : code accepté ; false : refusé ou adresse bloquée ; null : base d'avant board_ok. Les autres erreurs remontent.
async function boardOk(){
  try{return await sbReq('rpc/board_ok',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})!==false}
  catch(e){if(/PGRST202|Could not find the function|Supabase 404/.test(e.message))return null;throw e}
}
async function cloudChansRpc(fn,list){
  try{return await sbReq('rpc/'+fn,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:cfg.sbCode,list})})}
  catch(e){if(/invalide|42501/.test(e.message))throw new Error('code du tableau de bord refusé : vérifie « codeTableau » dans config.json');
    if(/22023|liste trop longue/.test(e.message))throw new Error('liste trop longue (100 chaînes au maximum par envoi)');
    if(/PGRST202|Could not find the function|404/.test(e.message))throw new Error('base pas à jour : exécute la dernière version de schema.sql dans Supabase');throw e}
}
// La liste telle que la base la donne. Zéro ligne peut aussi vouloir dire « lecture refusée » : on le vérifie avant de la croire.
async function cloudChanList(){
  const l=(await sbReq('channels?select=c&order=added.asc')).map(r=>r.c);
  if(!l.length&&await boardOk()===false)throw new Error(CODE_REFUSED);
  return l;
}
// Retraits puis ajouts. before / after : la liste de la base avant et après (after null : pas relue) ; sent : une écriture est
// partie ; error : le premier échec ; stale : la source des données (mode, URL, clé) a changé entre-temps, le résultat ne concerne
// plus la page.
async function cloudEditChans(remove,add){
  const source=()=>[cfg.mode,cfg.sbUrl,cfg.sbKey].join('|'),from=source(),r={before:null,after:null,sent:false,error:'',stale:false};
  try{
    if(!cfg.sbCode)throw new Error('colle le code du tableau de bord (« codeTableau » dans config.json) dans Réglages → Source des données');
    if(await boardOk()===false)throw new Error(CODE_REFUSED);
    r.before=await cloudChanList();
    for(const [fn,list] of [['remove_channels',remove],['add_channels',add]]){
      if(!list.length||source()!==from)continue;
      r.sent=true;
      // 0 peut être légitime : on redemande à board_ok pour ne pas enchaîner une seconde écriture avec un code devenu refusé
      if(await cloudChansRpc(fn,list)===0&&await boardOk()===false)throw new Error(CODE_REFUSED);
    }
  }catch(e){r.error=e.message}
  if(r.sent)try{r.after=await cloudChanList()}catch(e){r.readError=e.message}
  r.stale=source()!==from;
  return r;
}
const chanNames=l=>l.length>8?l.slice(0,8).join(', ')+` et ${l.length-8} autres`:l.join(', ');
// Le compte rendu d'une modification : ce que la liste relue montre, jamais ce qui a seulement été demandé. fail : début du message
// en cas d'échec ; over : chaînes pas envoyées faute de place.
function chanReport(r,fail,remove,add,over=[]){
  if(!r.sent)return fail+r.error+'. Rien n\'a été modifié.';
  if(!r.after)return (r.error?fail+r.error:'Demande envoyée, mais la liste n\'a pas pu être relue ('+r.readError+')')+'. Ce qui a changé n\'est pas vérifié : regarde la liste après la prochaine synchro.';
  const B=new Set(r.before),A=new Set(r.after),out=r.error?[fail+r.error+'.']:[];
  const say=(l,one,many)=>{if(l.length)out.push(chanNames(l)+(l.length>1?many:one))};
  const why=r.error?'.':', la base n\'a rien changé et n\'en donne pas la raison.';
  say(remove.filter(c=>B.has(c)&&!A.has(c)),' retirée. Le collecteur arrête de l\'écouter dans la minute ; ses données déjà collectées restent.',
    ' retirées. Le collecteur arrête de les écouter dans la minute ; leurs données déjà collectées restent.');
  say(add.filter(c=>!B.has(c)&&A.has(c)),' ajouté. Le collecteur commence à écouter dans la minute.',' ajoutés. Le collecteur commence à écouter dans la minute.');
  say(remove.filter(c=>!B.has(c)&&!A.has(c)),' : n\'était déjà plus suivie.',' : n\'étaient déjà plus suivies.');
  say(add.filter(c=>B.has(c)&&A.has(c)),' : déjà suivie, rien à ajouter.',' : déjà suivies, rien à ajouter.');
  say(remove.filter(c=>A.has(c)),' : toujours suivie'+why,' : toujours suivies'+why);
  const missing=add.filter(c=>!A.has(c)),full=A.size>=MAX_CLOUD_CHANS?`, la liste est pleine (${MAX_CLOUD_CHANS} chaînes au maximum).`:why;
  say(missing,' : pas ajoutée'+full,' : pas ajoutées'+full);
  const room=`, le collecteur suit ${MAX_CLOUD_CHANS} chaînes au maximum : retire-en avant d'en ajouter d'autres.`;
  say(over,' : pas envoyée'+room,' : pas envoyées'+room);
  return out.join(' ');
}
// Le compte rendu d'« Ajouter plusieurs », une fois la réponse arrivée : rest, ce qui reste dans le champ ; report, le message sous
// le formulaire ; tone, sa couleur. asked : les pseudos valides demandés ; over : ceux pas envoyés faute de place. Sans liste relue
// (rien envoyé, relecture impossible, source changée), tout le texte tapé est gardé.
function bulkReport(r,text,asked,invalid,over){
  const say=(label,l)=>l.length?`${label.replace(/\(s\)/g,l.length>1?'s':'')} : ${chanNames(l)}.`:'';
  const bad=say('Pseudo(s) invalide(s)',invalid),join=l=>l.filter(Boolean).join(' ');
  const keepAll=(tone,...m)=>({rest:text,tone,report:join([...m,bad,'La liste reste dans le champ.'])});
  const failed=r.error?`Échec de l'ajout : ${r.error}.`:'';
  if(r.stale)return keepAll('idle','La source des données a changé pendant l\'envoi.',say('Résultat non vérifié pour',asked));
  if(!r.sent)return keepAll('bad',failed,'Rien n\'a été modifié.',say('Pas ajoutée(s)',asked));
  if(!r.after)return keepAll(r.error?'bad':'idle',failed,say('Résultat non vérifié, la liste n\'a pas pu être relue, pour',asked),
    'Regarde les chaînes suivies après la prochaine synchro avant de renvoyer.');
  const B=new Set(r.before),A=new Set(r.after),added=asked.filter(c=>!B.has(c)&&A.has(c)),missing=asked.filter(c=>!A.has(c));
  const full=A.size>=MAX_CLOUD_CHANS,unsent=full?[]:missing.filter(c=>over.includes(c)),left=missing.filter(c=>!unsent.includes(c));
  const why=full?`, la liste est pleine (${MAX_CLOUD_CHANS} chaînes au maximum)`:r.error?'':', la base n\'en donne pas la raison';
  const rest=[...invalid,...missing];
  return {rest:rest.join('\n'),tone:r.error||missing.length?'bad':added.length&&!invalid.length?'good':'idle',
    report:join([r.error&&(added.length?`Erreur pendant l'envoi : ${r.error}. La liste a été relue dans la base.`:failed),say('Ajoutée(s)',added),say('Déjà suivie(s)',asked.filter(c=>B.has(c)&&A.has(c))),
      say('Pas ajoutée(s)'+why,left),say(`Pas envoyée(s), au-delà de la limite de ${MAX_CLOUD_CHANS}`,unsent),bad,
      rest.length?'Ce qui n\'a pas été ajouté reste dans le champ.':''])};
}
// Envoie la modification, remet la liste de ce navigateur sur celle de la base (sans relecture : undo défait ce qui avait été
// changé d'avance), affiche le compte rendu puis resynchronise.
function cloudChansJob(remove,add,undo,message,done){
  cloudEditChans(remove,add).then(r=>{
    if(done)done(r);
    if(r.stale){setSmsg('chans','');return}
    if(r.after)cfg.chans=r.after;else undo();
    saveCfg();buildChanSel();
    smsg.chans=message(r);if(r.error)cloud.err=r.error;
    render();return cloudSync().then(render)});
}
async function setMode(m){
  if(m===cfg.mode)return;
  if(running)await stop();await persist();cloudReset();
  if(m==='cloud')cfg.localChans=cfg.chans;else if(cfg.localChans){cfg.chans=cfg.localChans}
  cfg.mode=m;saveCfg();
  for(const k in info)delete info[k];for(const k in curGame)delete curGame[k];cloud.status=null;cloud.err='';
  DB=freshDB();const saved=await idb.get(dbKey());if(saved&&saved.presence)DB=restoreDB(saved);
  applyMode();
}
function applyMode(){
  clearInterval(cloud.timer);cloud.timer=null;
  const c=cfg.mode==='cloud';
  $('btnStart').classList.toggle('hide',c);$('btnStop').classList.toggle('hide',c);
  if(c&&isCloud()){cloud.timer=setInterval(()=>cloudSync().then(autoRender),60000);cloudSync().then(render)}
  buildChanSel();render();
}
const DB_LIMIT_MB=500; // offre gratuite de Supabase
function dbSizeLbl(){const s=cloud.status;if(!s||s.db_mb==null)return '';const mb=+s.db_mb;
  return ` · base ${fmt(mb)} Mo / ${DB_LIMIT_MB}`+(mb>=400?' ⚠ bientôt pleine : suis moins de chaînes, reconstruis les index gonflés ou passe à une offre payante (LISEZMOI.md §5)':'')}
function isSecretKey(k){if(/^sb_secret_/.test(k))return true;try{const p=JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return p.role==='service_role'}catch(e){return false}}
function ago(t){const s=Math.round((Date.now()-t)/1000);return s<60?s+' s':s<3600?Math.round(s/60)+' min':dur(Date.now()-t)}

/* ---------- démarrage / arrêt ---------- */
function start(){
  if(!cfg.chans.length){showTab('settings');return}
  running=true;sessionStart=Date.now();persist.last=sessionStart;
  connect();pollStreams();loadEmotes(cfg.chans,true);
  timers=[setInterval(autoRender,5000),setInterval(persist,30000),setInterval(pollStreams,120000),setInterval(()=>flushMinutes(false),10000)];
  $('btnStart').disabled=true;$('btnStop').disabled=false;render();
}
async function stop(){
  noteListening();track();running=false;timers.forEach(clearInterval);timers=[];
  if(ws){ws.onclose=null;ws.close();ws=null}
  flushMinutes(true);await persist();
  $('dot').className='dot';$('btnStart').disabled=false;$('btnStop').disabled=true;render();
}

/* ---------- requêtes sur les données ---------- */
function periodStart(){const d0=parisMidnight(Date.now()),back=n=>parisMidnight(d0-n*DAY+12*HOUR); // +12 h : juste même avec un changement d'heure
  return period==='today'?d0:period==='7d'?back(6):period==='30d'?back(29):period==='90d'?back(89):0}
// Les tables n'ont pas la même durée de conservation : sans borne, « Tout » couvrait par exemple deux jours de viewers actifs et six
// jours de messages sous un même titre. Début commun = le plus tardif des premiers relevés (présences, minutes, viewers).
function dataBounds(){
  let d='',m=Infinity,s=Infinity;
  for(const p of Object.values(DB.presence))if(!d||p.d<d)d=p.d;
  for(const x of Object.values(DB.minutes))if(x.t<m)m=x.t;
  for(const x of DB.snaps)if(x.t<s)s=x.t;
  const starts=[d?parisMidnight(Date.parse(d+'T12:00:00Z')):NaN,m,s].filter(isFinite);
  return {first:d,minutes:m,snaps:s,common:starts.length?Math.max(...starts):0};
}
const commonStart=()=>dataBounds().common;
const dataStart=()=>Math.max(periodStart(),commonStart());
// Débuts par source (2.20.0). Les présences sont gardées moins longtemps que les minutes, les mots ou les raids : chaque bloc lit sa
// propre fenêtre depuis le début demandé. Infinity : aucune ligne.
const firstMin=()=>{let m=Infinity;for(const k in DB.minutes)if(DB.minutes[k].t<m)m=DB.minutes[k].t;return m};
const firstSnap=()=>{let m=Infinity;for(const x of DB.snaps)if(x.t<m)m=x.t;return m};
const laterOf=(...l)=>Math.max(...l.filter(isFinite));
function Q(all,bounds=dataBounds()){ // instantané filtré de la période ; all : tout le détail disponible (la Carte, qui n'a pas de période)
  // t0 : début commun du détail (tout ce qui compte des viewers) ; p0 : début demandé ; tM : minutes ; tS : minutes et viewers
  // « Ce navigateur » : pas de résumés ni de durées différentes à rattraper, tout reste sur la fenêtre t0
  const t0=all?bounds.common:Math.max(periodStart(),bounds.common),d0=t0?dayKey(t0):'',p0=all||!isCloud()?t0:periodStart();
  const tM=laterOf(p0,bounds.minutes),tS=laterOf(tM,bounds.snaps);
  const pres=Object.values(DB.presence).filter(p=>p.d>=d0);
  const all_=Object.values(DB.minutes);
  for(const c in curMin){const cm=curMin[c];if(cm)all_.push(minuteRec(c,cm))}
  const mins=all_.filter(m=>m.t>=t0),minsM=all_.filter(m=>m.t>=tM),minsS=minsM.filter(m=>m.t>=tS);
  const snaps=DB.snaps.filter(s=>s.t>=t0),snapsS=DB.snaps.filter(s=>s.t>=tS),events=DB.events.filter(e=>e.t>=t0);
  const raids=DB.events.filter(e=>e.type==='raid'&&e.t>=p0);
  const clips=Object.values(DB.clips||{}).filter(k=>k.ts>=p0);
  const sw=Object.values(DB.switches||{}).filter(s=>s.d>=d0); // changements de stream comptés message par message (1.5)
  // Toujours restreint aux chaînes suivies : la base garde quelques jours les données
  // d'une chaîne retirée, or les pages disent « tes chaînes ».
  const S=new Set(shown()),k=x=>S.has(x.c);
  return {t0,p0,tM,tS,pres:pres.filter(k),mins:mins.filter(k),minsM:minsM.filter(k),minsS:minsS.filter(k),snaps:snaps.filter(k),
    snapsS:snapsS.filter(k),events:events.filter(k),raids:raids.filter(k),clips:clips.filter(k),sw:sw.filter(x=>S.has(x.a)&&S.has(x.b))};
}
/* ---------- résumés quotidiens de la période (2.20.0) ----------
   Le détail (présences, relevés, événements) n'est gardé que quelques jours : sur 7 jours, 30 jours et Tout, les chiffres de la Vue
   d'ensemble et de Par chaîne viennent des résumés (journées terminées), plus aujourd'hui depuis le détail. Pendant la lecture, ou si
   elle échoue : le détail, avec son étiquette. Calculs : app/src/lib/periodes.ts (window.periodes). */
const ROLL_SPAN={'7d':7,'30d':30,'90d':90,all:366},ROLL_RETRY=10*MIN,REACH_LOT=30;
const yesterdayStart=now=>parisMidnight(parisMidnight(now)-12*HOUR);
const dayBefore=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')-n*DAY).toISOString().slice(0,10);
let rollCache={scope:'',m:{}},rollHead={gen:-1,day:'',at:0,busy:false};
// Première journée résumée : « » tant qu'elle n'est pas lue (ou sans résumé). Relue toutes les 10 min tant qu'elle manque.
function rollFirst(){
  if(!isCloud())return '';
  const gen=cloud.gen;if(rollHead.gen!==gen)rollHead={gen,day:'',at:0,busy:false};
  const h=rollHead;
  if(!h.day&&!h.busy&&(!h.at||Date.now()-h.at>=ROLL_RETRY)){h.busy=true;
    sbReq('daily_streamer_rollup?select=d&order=d.asc&limit=1').then(r=>{h.day=r&&r.length?r[0].d:''},()=>{})
      .then(()=>{h.busy=false;h.at=Date.now();if(cloud.gen===gen)scheduleSummaryRender()})}
  return h.day}
async function readRoll(span,chans,today){
  const n=span===366?366:span-1;
  const rows=await allRows('daily_streamer_rollup?select=d,c,total_messages,peak_viewers,live_snaps,live_vsum,live_min,live_writers,live_msgs,ev_sub,ev_gift,ev_bits,ev_first,unique_chatters,top10_msgs,multi,movers,often,mod_ban,mod_timeout,mod_clear,mod_del'
    +'&c=in.('+chans.map(encodeURIComponent).join(',')+')&d=gte.'+dayBefore(today,n)+'&d=lt.'+today+'&order=d.asc,c.asc');
  if(!rows.length)return null;
  const byC=new Map();for(const r of rows){let l=byC.get(r.c);if(!l)byC.set(r.c,l=[]);l.push(r)}
  const lots=[];for(let i=0;i<chans.length;i+=REACH_LOT)lots.push(chans.slice(i,i+REACH_LOT));
  const y=dayKey(yesterdayStart(Date.now()));
  // uniq null : un lot n'a pas pu être lu, on n'en montre aucun. late : les esquisses n'ont pas encore la veille, elles se calculent
  // 10 min après les résumés (cron_rollup.sql).
  let uniq=new Map(),late=false,next=0;
  const worker=async()=>{while(uniq&&next<lots.length){const p=await periodReach(lots[next++],n);
    if(!p){uniq=null;return}
    if(!p.to||p.to<y)late=true;
    if(uniq)for(const x of p.chans)uniq.set(x.c,x.n)}};
  try{await Promise.all([worker(),worker()])}catch(e){uniq=null}
  let net=null;try{net=await networkHistory(span)}catch(e){}
  // missing : la veille n'est pas résumée, elle se lit encore dans le détail. Sa ligne arrive d'abord sans multi, movers, often ni
  // top10_msgs (build_daily_crowd les écrit au job daily-periodes, une à deux heures plus tard) : tant qu'ils manquent, on relit.
  const missing=!rows.some(r=>r.d===y);
  if(rows.some(r=>r.d===y&&r.unique_chatters>0&&r.multi==null))late=true;
  return {byC,uniq,net,d0:dayBefore(today,n),missing,late:missing||late,failed:!uniq||!net}}
// La lecture de la période affichée, gardée par connexion, jour, période et chaînes jusqu'au lendemain. Relue toutes les 10 min tant
// qu'une lecture a échoué, ou que la veille n'est pas complète et qu'il n'est pas 8 h (les jobs de nuit sont alors tous passés, été
// comme hiver ; sumRead relit à la même heure).
function rollData(){return rollEntry()?.data??null}
function rollEntry(){
  const span=ROLL_SPAN[period];if(!span||!isCloud()||!cfg.chans.length)return null;
  const gen=cloud.gen,today=dayKey(Date.now()),scope=gen+'|'+today,chans=[...cfg.chans].sort(),key=period+'|'+chans.join();
  if(rollCache.scope!==scope)rollCache={scope,m:{}};
  const e=rollCache.m[key]||(rollCache.m[key]={at:0,data:null,busy:false});
  if(!e.busy&&(!e.at||((!e.data||e.data.failed||(e.data.late&&e.at<parisMidnight(Date.now())+8*HOUR))&&Date.now()-e.at>=ROLL_RETRY))){e.busy=true;
    readRoll(span,chans,today).then(d=>{const o=e.data;if(d)e.data=o?{...d,uniq:d.uniq||o.uniq,net:d.net||o.net}:d},()=>{}) // une relecture ne perd rien
      .then(()=>{e.busy=false;e.at=Date.now();if(cloud.gen===gen)scheduleSummaryRender()})}
  return e}
// La part du détail depuis « from » (minuit), par chaîne : aujourd'hui, et hier tant qu'il n'est pas résumé. Mêmes définitions que
// les résumés (build_daily_participation, schema.sql).
function detailParts(from,to=Infinity,bucket=null){
  const M=new Map(),of=c=>{let o=M.get(c);if(!o)M.set(c,o={present:0,users:new Set(),msgs:0,peak:null,snaps:0,vsum:0,min:0,writers:0,liveMsgs:0,sub:0,gift:0,bits:0,first:0,byDay:[],vs:[]});return o};
  for(const s of bucket?.snaps??DB.snaps)if(s.live&&s.t>=from&&s.t<to){const o=of(s.c);o.vs.push(s);o.snaps++;o.vsum+=s.v;if(o.peak==null||s.v>o.peak)o.peak=s.v}
  for(const o of M.values()){o.vs.sort((a,b)=>a.t-b.t);o.min=liveSlots(o.vs).size*2}
  const all=bucket?.minutes??Object.values(DB.minutes);if(!bucket)for(const c in curMin){const cm=curMin[c];if(cm)all.push(minuteRec(c,cm))}
  for(const m of all){if(m.t<from||m.t>=to)continue;const o=of(m.c),j=bucket?.d??dayKey(m.t),b=o.byDay.find(x=>x[0]===j);o.msgs+=m.m;if(b)b[1]+=m.m;else o.byDay.push([j,m.m]);
    let lo=0,hi=o.vs.length-1,i=-1;while(lo<=hi){const mid=(lo+hi)>>1;if(o.vs[mid].t<=m.t+30000){i=mid;lo=mid+1}else hi=mid-1}
    if(i<0||m.t-o.vs[i].t>150000)continue;o.writers+=m.u;o.liveMsgs+=m.m}
  for(const e of bucket?.events??DB.events)if(e.t>=from&&e.t<to&&(e.type==='sub'||e.type==='gift'||e.type==='bits'||e.type==='first'))of(e.c)[e.type]+=e.n;
  const d=dayKey(from),d1=to===Infinity?'9999':dayKey(to),days=new Set();for(const p of bucket?.presence??Object.values(DB.presence))if(p.d>=d&&p.d<d1){days.add(p.c+'|'+p.d);of(p.c).users.add(p.u)}
  for(const k of days)of(k.slice(0,k.lastIndexOf('|'))).present++;
  return M}
const shortDay=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
// Les chiffres de la période d'après les résumés ; null : « Aujourd'hui », mode « Ce navigateur », lecture en cours ou en échec.
function rollView(){
  const D=rollData();if(!D)return null;
  const now=Date.now(),from=D.missing?yesterdayStart(now):parisMidnight(now),detailFrom=dayKey(from),parts=detailParts(from),chans=new Map();
  const none={present:0,msgs:0,peak:null,snaps:0,vsum:0,min:0,writers:0,liveMsgs:0,sub:0,gift:0,bits:0,first:0,byDay:[]};
  let first='';
  for(const c of shown()){const x=window.periodes.rollChannel(D.byC.get(c)||[],detailFrom,parts.get(c)||none);if(!x)continue;
    const n=D.uniq?D.uniq.get(c):0;chans.set(c,{...x,actives:n>0?n:null});if(!first||x.from<first)first=x.from}
  if(!chans.size)return null;
  // « depuis le 11 déc. » : des colonnes ajoutées après les premiers résumés ne couvrent qu'une partie de la période
  const since=k=>{let f='';for(const x of chans.values())if(x[k]&&(!f||x[k].from<f))f=x[k].from;return f>first?`depuis le ${shortDay(f)}`:''};
  return {chans,liveSince:since('live'),evSince:since('ev'),d0:D.d0,net:D.net,detailFrom,detailFromMs:from,dates:`du ${shortDay(first)} au ${shortDay(dayKey(now))}`}}
// Participation d'une chaîne pour le classement et ses indicateurs : des résumés s'ils la portent, sinon du détail.
function partOf(q,c){
  const x=q.roll&&q.roll.chans.get(c),L=x&&x.live;
  if(!L)return participationOnce(q,c);
  if(!L.snaps||!L.min||!(L.vsum>0))return null;
  const avgV=L.vsum/L.snaps;
  return {avgV,liveMin:L.min,perMin:L.writers/L.min/avgV,msgK:L.msgs/L.min/avgV*1000}}

/* ---------- la période, journée par journée (2.21.0) ----------
   Règle commune à tous les blocs : les journées terminées viennent d'une table de résumés (schema.sql, « Résumés par période »), la
   journée en cours du détail, mise sous la MÊME FORME que ces lignes, puis tout s'additionne par les mêmes calculs (lib/periodes.ts).
   Tant qu'une lecture n'est pas arrivée, ou si elle échoue : le bloc garde le détail, avec son étiquette. */
// Une journée du détail (présences et changements de stream), sous la forme des résumés de build_daily_crowd (schema.sql) :
//   chans  : par chaîne { uniq, msgs, top10, multi, movers, often }     (daily_streamer_rollup)
//   pairs  : « a|b » (a < b) → { a, b, n, move, often }                 (daily_overlap_matrix)
//   flows  : « a|b » (a vers b) → { a, b, n, passages, gaps en ms }     (daily_switches_rollup)
//   spread : actives, one, two, more, single, talk3, talk3one, movers, often  (daily_spread)
// Gardée jusqu'à la synchro suivante : plusieurs blocs lisent la même journée à chaque rendu.
let crowdCache={at:'',m:new Map()};
function dayCrowd(d){
  const at=isCloud()&&!cloud.syncing?[cloud.gen,cloud.last,cfg.chans.join()].join('|'):'';
  if(!at||crowdCache.at!==at)crowdCache={at,m:new Map()};
  let o=crowdCache.m.get(d);if(o)return o;
  const S=new Set(shown()),V=new Map(),pres=Object.values(DB.presence).filter(p=>p.d===d&&S.has(p.c)),sw=Object.values(DB.switches||{}).filter(s=>s.d===d&&S.has(s.a)&&S.has(s.b));
  for(const p of pres){let v=V.get(p.u);if(!v)V.set(p.u,v={by:new Map(),msgs:0,moves:0});v.by.set(p.c,(v.by.get(p.c)||0)+p.n);v.msgs+=p.n}
  const flows=new Map(),F=flowsOf(pres,sw).flows;for(const f of F)flows.set(f.a+'|'+f.b,{a:f.a,b:f.b,n:f.n,passages:0,gaps:f.gaps});
  // sans compte du collecteur : estimation d'après les présences, comme moversOf
  if(sw.length)for(const s of sw){flows.get(s.a+'|'+s.b).passages+=s.n;const v=V.get(s.u);if(v)v.moves+=s.n}
  else for(const [u,v] of moversOf(pres,sw).V)V.get(u).moves=v.moves;
  if(!sw.length)for(const f of flows.values())f.passages=f.gaps.length;
  const chans=new Map(),list=new Map(),pairs=new Map(),spread={d,actives:V.size,one:0,two:0,more:0,single:0,talk3:0,talk3one:0,movers:0,often:0};
  for(const v of V.values()){
    const k=v.by.size,move=v.moves>=1,often=v.moves>=OV_OFTEN,C=[...v.by.keys()].sort();
    spread[k===1?'one':k===2?'two':'more']++;if(v.msgs===1)spread.single++;if(v.msgs>=3){spread.talk3++;if(k===1)spread.talk3one++}
    if(move)spread.movers++;if(often)spread.often++;
    for(let i=0;i<k;i++){const c=C[i];let x=chans.get(c);if(!x){chans.set(c,x={uniq:0,msgs:0,top10:0,multi:0,movers:0,often:0});list.set(c,[])}
      const n=v.by.get(c);x.uniq++;x.msgs+=n;list.get(c).push(n);if(k>1)x.multi++;if(move)x.movers++;if(often)x.often++;
      for(let j=i+1;j<k;j++){const q=c+'|'+C[j];let y=pairs.get(q);if(!y)pairs.set(q,y={a:c,b:C[j],n:0,move:0,often:0});y.n++;if(move)y.move++;if(often)y.often++}}}
  for(const [c,l] of list){l.sort((a,b)=>b-a);chans.get(c).top10=l.slice(0,Math.ceil(l.length*.1)).reduce((s,x)=>s+x,0)}
  o={d,chans,pairs,flows,spread};crowdCache.m.set(d,o);return o}
// Les journées du détail depuis « from » (minuit), en lignes de daily_streamer_rollup.
// Un seul passage par source. Les bornes de Paris restent valables les jours de 23 ou 25 heures.
function dailyBuckets(from){
  const list=[],byDate=new Map(),now=Date.now();
  for(let t=from;t<=now;){
    const b={d:dayKey(t),from:t,to:parisMidnight(t+36*HOUR),minutes:[],snaps:[],events:[],presence:[]};
    list.push(b);byDate.set(b.d,b);t=b.to
  }
  const add=(key,r)=>{
    if(r.t<from)return;
    let lo=0,hi=list.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].to<=r.t)lo=mid+1;else hi=mid}
    list[lo]?.[key].push(r)
  };
  for(const s of DB.snaps)add('snaps',s);
  for(const m of Object.values(DB.minutes))add('minutes',m);
  for(const c in curMin)if(curMin[c])add('minutes',minuteRec(c,curMin[c]));
  for(const e of DB.events)add('events',e);
  for(const p of Object.values(DB.presence))byDate.get(p.d)?.presence.push(p);
  return list
}
function detailRows(from){
  const out=[],mod=new Map(),K={ban:'mod_ban',timeout:'mod_timeout',clear:'mod_clear',del:'mod_del'};
  for(const e of DB.events)if(e.t>=from&&K[e.type]){const k=dayKey(e.t)+'|'+e.c;let o=mod.get(k);if(!o)mod.set(k,o={});o[K[e.type]]=(o[K[e.type]]||0)+e.n}
  for(const bucket of dailyBuckets(from)){const {d,from:t0,to:t1}=bucket,W=dayCrowd(d).chans;
    for(const [c,o] of detailParts(t0,t1,bucket)){const w=W.get(c)||{top10:0,multi:0,movers:0,often:0};
      out.push({d,c,unique_chatters:o.users.size,total_messages:o.msgs,peak_viewers:o.peak,live_snaps:o.snaps,live_vsum:o.vsum,
        live_min:o.min,live_writers:o.writers,live_msgs:o.liveMsgs,ev_sub:o.sub,ev_gift:o.gift,ev_bits:o.bits,ev_first:o.first,
        top10_msgs:w.top10,multi:w.multi,movers:w.movers,often:w.often,mod_ban:0,mod_timeout:0,mod_clear:0,mod_del:0,...mod.get(d+'|'+c)})}
  }
  return out}
// Une ligne par chaîne et par journée sur la période, aujourd'hui compris. first : première journée connue, toutes chaînes ;
// full : false quand les résumés ne sont pas (encore) lus et que les lignes ne viennent que du détail.
function dayRows(){
  const now=Date.now(),t0=parisMidnight(now),D=period==='today'?null:rollData();let rows=[],full=true;
  if(D){const from=D.missing?yesterdayStart(now):t0,df=dayKey(from);
    for(const l of D.byC.values())for(const r of l)if(r.d<df)rows.push(r);
    rows=rows.concat(detailRows(from))}
  else{const m=firstMin();full=period==='today'||!isCloud();
    rows=detailRows(period==='today'?t0:parisMidnight(Math.max(periodStart(),isFinite(m)?m:now)))}
  let first=dayKey(now);for(const r of rows)if(r.d<first)first=r.d;
  return {rows,first,full}}
// Une lecture gardée par chemin, jusqu'au lendemain : { rows } (null tant qu'elle n'est pas arrivée). Un échec est retenté après
// 10 min ; tout est relu une fois passé 8 h, quand les résumés de la nuit sont écrits, sans rien vider en attendant.
let sumCache={scope:'',m:new Map()};
// Plusieurs lectures finissent souvent ensemble. Le rendu relit toujours la période active.
let summaryTimer=null;
function scheduleSummaryRender(){
  if(summaryTimer!==null)return;
  summaryTimer=setTimeout(()=>{
    summaryTimer=null;
    if(tab==='overview'&&overviewPending())return;
    autoRender()
  },60)}

function sumRead(path,read=()=>allRows(path)){
  const now=Date.now(),gen=cloud.gen,scope=gen+'|'+dayKey(now),phase=hourOf(now)<8?'nuit':'jour';
  if(sumCache.scope!==scope)sumCache={scope,m:new Map()};
  const M=sumCache.m;let e=M.get(path);
  if(!e){if(M.size>=120)M.delete(M.keys().next().value);M.set(path,e={at:0,phase:'',rows:null,failed:false,busy:false})}
  if(!e.busy&&(!e.at||(e.failed?now-e.at>=ROLL_RETRY:e.phase!==phase))){e.busy=true;
    read().then(x=>{e.rows=x;e.failed=false},()=>{e.failed=true}).then(()=>{e.busy=false;e.at=Date.now();e.phase=phase;if(cloud.gen===gen)scheduleSummaryRender()})}
  return e}
// Journées terminées demandées par la période : 6, 29, 89, ou 366 au plus.
const spanDays=()=>ROLL_SPAN[period]===366?366:ROLL_SPAN[period]-1;
// Première journée d'une table de résumés (« » : pas encore lue, ou table vide). filter : « &c=eq.*2 », « &top10_msgs=not.is.null »…
function firstEntry(table,filter=''){
  return sumRead('first|'+table+filter,()=>sbReq(`${table}?select=d${filter}&order=d.asc&limit=1`))}
function sumFirst(table,filter=''){
  if(!isCloud())return '';
  const e=firstEntry(table,filter);
  return e.rows&&e.rows.length?e.rows[0].d:''}
// Les lignes d'une table de résumés sur les journées terminées de la période ; null : « Aujourd'hui », mode « Ce navigateur », lecture
// en cours ou en échec. filter : filtre PostgREST en plus ; order : sans doublon possible (allRows avance par pages) ; since : filtre
// de sumFirst pour des colonnes ajoutées après la table.
//   rows  : lignes, sans aujourd'hui            days  : journées à prendre dans le détail, de la plus ancienne à aujourd'hui (la veille
//   from  : minuit de la première de ces journées        y est tant que la nuit ne l'a pas résumée)
//   first : première journée de la table        label : « » si la période est couverte, sinon « depuis le 24 déc. »
function rowsEntry(table,cols,filter,order,today){
  return sumRead(`${table}?select=${cols}&d=gte.${dayBefore(today,spanDays())}&d=lt.${today}${filter}&order=${order}`)}
function sumRows(table,cols,{filter='',order='d.asc,c.asc',since=''}={}){
  if(!isCloud()||period==='today')return null;
  const now=Date.now(),today=dayKey(now),y=dayKey(yesterdayStart(now));
  const first=sumFirst(table,since),e=rowsEntry(table,cols,filter,order,today);
  if(!e.rows)return null;
  const days=e.rows.some(r=>r.d===y)?[today]:[y,today];
  return {rows:e.rows,days,from:days.length>1?yesterdayStart(now):parisMidnight(now),first,label:sinceLabel(first)}}
// « » si un résumé qui commence le jour « first » couvre la période demandée, sinon « depuis le 24 déc. » ou « aujourd'hui seulement ».
const noonOf=d=>Date.parse(d+'T12:00:00Z');
function sinceLabel(first){
  if(!isCloud()||period==='today')return '';
  const now=Date.now(),r=rollFirst();
  return window.periodes.sourceLabel({asked:periodStart(),firstRoll:r?parisMidnight(noonOf(r)):0,start:first?parisMidnight(noonOf(first)):parisMidnight(now),
    today:parisMidnight(now),yesterday:yesterdayStart(now),label:t=>shortDay(dayKey(t))})}
// Première journée où une colonne ajoutée après coup est connue, dans des lignes de résumés, et son étiquette (sinceLabel).
const colFirst=(rows,col)=>rows.reduce((a,r)=>r[col]!=null&&(!a||r.d<a)?r.d:a,'');
// Journées à prendre dans le détail à la suite d'une lecture (to : sa dernière journée) : aujourd'hui, et hier tant que la nuit ne l'a pas résumé.
const lastDays=R=>{const now=Date.now(),y=dayKey(yesterdayStart(now));return R&&R.to!==y?[y,dayKey(now)]:[dayKey(now)]};
const rpcSum=name=>rpcEntry(name).rows;
const rpcEntry=name=>{const today=dayKey(Date.now()),d0=dayBefore(today,spanDays()),d1=dayBefore(today,1);
  return sumRead(`rpc/${name}|${d0}|${d1}`,()=>sbReq('rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({d0,d1})}))};
/* Deux chaînes ensemble sur la période : sommes des journées (une même personne vue deux jours compte deux fois), journées terminées par
   la base (period_pairs, period_flows), aujourd'hui par le détail. null : lecture en cours ou en échec, le bloc garde le détail.
   Pour une part, diviser par la même somme de journées : pairDays().act (viewers actifs de la chaîne, jour par jour).
     pairs : [{ a, b, n, move, often, multi }] (a < b)     act : Map chaîne → { uniq, multi, movers, often }    days : journées terminées comptées
     first / label : première journée, étiquette ; moveFirst / moveLabel : de même pour move, often et multi (filtres d'Audiences ;
     multi : les communs, sur ces seules journées, à diviser par act.multi) */
function pairDays(){
  const S=new Set(shown()),today=period==='today'||!isCloud(),R=today?null:rpcSum('period_pairs'),D=today?null:rollData();
  if(!today&&(!R||!D))return null;
  const y=dayKey(yesterdayStart(Date.now())),M=new Map(),act=new Map(),live=lastDays(R),of=(a,b)=>{const k=a+'|'+b;let o=M.get(k);if(!o)M.set(k,o={a,b,n:0,move:0,often:0,multi:0});return o};
  const A=c=>{let o=act.get(c);if(!o)act.set(c,o={uniq:0,multi:0,movers:0,often:0});return o};
  let days=0;
  if(R){const mf=R.move_from||'9999',seen=new Set();
    for(const [a,b,n,mv,of_,sm] of R.pairs)if(S.has(a)&&S.has(b)){const o=of(a<b?a:b,a<b?b:a);o.n+=n;o.move+=mv||0;o.often+=of_||0;o.multi+=sm||0}
    for(const l of D.byC.values())for(const r of l){if(r.d>=live[0]||!S.has(r.c))continue;seen.add(r.d);const o=A(r.c);o.uniq+=r.unique_chatters||0;
      if(r.d>=mf&&r.movers!=null){o.multi+=r.multi||0;o.movers+=r.movers||0;o.often+=r.often||0}}
    // les paires de la veille sont lues, pas encore ses viewers actifs : ils viennent du détail
    if(D.missing&&live.length===1){seen.add(y);for(const [c,x] of dayCrowd(y).chans){const o=A(c);o.uniq+=x.uniq;o.multi+=x.multi;o.movers+=x.movers;o.often+=x.often}}
    days=seen.size}
  // hier, tant qu'il n'est pas résumé, compte comme une journée terminée ; en mode « Ce navigateur » : toutes les journées gardées
  const list=today&&!isCloud()&&period!=='today'?[...new Set(Object.values(DB.presence).map(p=>p.d))].filter(d=>d>=dayKey(dataStart()||Date.now())).sort():live;
  const now=dayKey(Date.now());for(const d of list){const C=dayCrowd(d);if(d<now)days++;
    for(const p of C.pairs.values()){const o=of(p.a,p.b);o.n+=p.n;o.move+=p.move;o.often+=p.often;o.multi+=p.n}
    for(const [c,x] of C.chans){const o=A(c);o.uniq+=x.uniq;o.multi+=x.multi;o.movers+=x.movers;o.often+=x.often}}
  return {pairs:[...M.values()].filter(p=>p.n>0),act,days,first:R&&R.from||'',label:R?sinceLabel(R.from||''):'',moveFirst:R&&R.move_from||'',moveLabel:R?sinceLabel(R.move_from||''):''}}
/* Les trajets de la période : flows [{ a, b, n, passages, gap }] du plus emprunté au moins emprunté. n : personnes distinctes de chaque
   journée, additionnées ; gap : délai médian en ms (moyenne des journées), null si inconnu. gapLabel : depuis quand le délai est connu. */
function flowDays(){
  const S=new Set(shown()),today=period==='today'||!isCloud(),R=today?null:rpcSum('period_flows');
  if(!today&&(!R||!rollData()))return null;
  const M=new Map(),of=(a,b)=>{const k=a+'|'+b;let o=M.get(k);if(!o)M.set(k,o={a,b,n:0,passages:0,gs:0,gn:0});return o};
  if(R)for(const [a,b,n,k,,,g] of R.flows)if(S.has(a)&&S.has(b)){const o=of(a,b);o.n+=n;o.passages+=k;if(g!=null){o.gs+=g*MIN*n;o.gn+=n}}
  const list=today&&!isCloud()&&period!=='today'?[...new Set(Object.values(DB.presence).map(p=>p.d))].filter(d=>d>=dayKey(dataStart()||Date.now())):lastDays(R);
  for(const d of list)for(const f of dayCrowd(d).flows.values()){const o=of(f.a,f.b);o.n+=f.n;o.passages+=f.passages;if(f.gaps.length){o.gs+=median(f.gaps)*f.n;o.gn+=f.n}}
  return {flows:[...M.values()].map(o=>({a:o.a,b:o.b,n:o.n,passages:o.passages,gap:o.gn?o.gs/o.gn:null})).sort((x,y)=>y.n-x.n),
    days:R?R.days:0,first:R&&R.from||'',label:R?sinceLabel(R.from||''):'',gapLabel:R?sinceLabel(R.gap_from||''):''}}
// Personnes distinctes sur les journées terminées de la période, par esquisse (period_reach, ± 2,3 %) : chaînes, « * » (toutes), « *2 »
// (deux chats ou plus le même jour), « *> » (ont changé de stream), « *3 » (3 fois ou plus), « #jeu ». since : première journée à prendre,
// pour comparer deux esquisses sur les mêmes journées. null : pas (encore) lu ; days : journées réellement prises.
function reachDays(since){
  const today=dayKey(Date.now());return since?Math.max(1,Math.min(spanDays(),Math.round((noonOf(today)-noonOf(since))/DAY))):spanDays()}
function sumReach(keys,since=''){
  if(!isCloud()||period==='today'||!keys.length)return null;
  return reachEntry(keys,reachDays(since)).rows}
function reachEntry(keys,n){
  return sumRead('reach|'+n+'|'+keys.join('\n'),async()=>{
    const lots=[],out={n:new Map(),net:0,days:0,from:'',to:''};for(let i=0;i<keys.length;i+=REACH_LOT)lots.push(keys.slice(i,i+REACH_LOT));
    let next=0;const worker=async()=>{while(next<lots.length){const p=await periodReach(lots[next++],n);if(!p)throw new Error('period_reach absente');
      for(const x of p.chans)out.n.set(x.c,x.n);if(lots.length===1)out.net=p.net; // réunion : seulement si toutes les clés tiennent dans une demande
      if(p.days>out.days)out.days=p.days;if(p.from&&(!out.from||p.from<out.from))out.from=p.from;if(p.to&&p.to>out.to)out.to=p.to}};
    await Promise.all([worker(),worker()]);return out})}
/* Axe des courbes et des barres au pas de la période (lib/periodes.ts, PAS_DE). first : première journée connue. Sur 7 jours, toujours les
   sept journées ; au-delà, l'axe commence à la première journée connue. at : rang de la tranche d'un instant (heures seulement). */
function stepAxis(first){
  const P=window.periodes,now=Date.now(),today=dayKey(now),pas=P.PAS_DE[period]||'jour';
  if(pas==='heure'){const t0=parisMidnight(now);
    return {pas,today,t0,T:P.tranchesHeures(Math.floor((now-t0)/HOUR)+1,i=>hourOf(t0+i*HOUR)),at:t=>Math.floor((t-t0)/HOUR)}}
  const d0=dayBefore(today,ROLL_SPAN[period]-1);
  return {pas,today,T:P.tranches(pas,pas!=='jour'&&first>d0?first:d0,today)}}
// Heures d'aujourd'hui où aucune de ces chaînes n'était écoutée, du début à la fin.
const deafHours=(ax,chans)=>{const now=Date.now(),G=listenGaps(chans,ax.t0);
  return ax.T.map((_,i)=>{const a=ax.t0+i*HOUR,b=Math.min(a+HOUR,now);return G.some(([x,y])=>x<=a+MIN&&y>=b-MIN)})};
// Graphique au pas de la période : series [{ name, c, color, v: valeur ou null par tranche, notes: précision par tranche }].
// deaf : tranches sans écoute (hachurées et dites comme telles).
const stepSpec=(ax,series,o={},deaf=[])=>({series:series.map(s=>({name:s.name,c:s.c||'',color:s.color,pts:s.v.map((v,i)=>[i,v]),notes:s.notes||null})).filter(s=>s.pts.some(p=>p[1]!=null)),
  unit:o.unit||'',pct:!!o.pct,yFloor:o.yFloor||0,gaps:[],height:o.h||190,
  pas:{unite:ax.pas,T:ax.T.map((t,i)=>({court:t.court,long:t.long,vide:deaf[i]?'pas d’écoute':'',encours:i===ax.T.length-1&&(ax.pas==='heure'||ax.pas==='jour')}))}});
// Messages et viewers des chaînes au pas de la période. Messages : cumul par heure ou par jour ; par semaine et par mois, moyenne par
// journée terminée (le cumul est dans la note). Viewers : moyenne des relevés en live, pondérée par leur nombre.
function volumeCharts(chans,R=dayRows()){
  const P=window.periodes,ax=stepAxis(R.first),M=[],V=[];let deaf=[];
  const add=(L,c,v,notes)=>L.push({name:c,c,color:colorOf(c),v,notes});
  if(ax.pas==='heure'){
    deaf=deafHours(ax,chans);const last=ax.T.length-1,cur=i=>i===last?'heure en cours':'',S=new Set(chans),m=new Map(),v=new Map();
    const all=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)all.push(minuteRec(c,cm))}
    for(const x of all){if(x.t<ax.t0||!S.has(x.c))continue;let a=m.get(x.c);if(!a)m.set(x.c,a=ax.T.map(()=>null));const i=ax.at(x.t);if(i<=last)a[i]=(a[i]||0)+x.m}
    for(const x of DB.snaps){if(!x.live||x.t<ax.t0||!S.has(x.c))continue;let a=v.get(x.c);if(!a)v.set(x.c,a=ax.T.map(()=>null));const i=ax.at(x.t);if(i>last)continue;
      const o=a[i]||(a[i]={s:0,n:0,p:0});o.s+=x.v;o.n++;if(x.v>o.p)o.p=x.v}
    for(const c of chans){const a=m.get(c)||ax.T.map(()=>null),b=v.get(c)||ax.T.map(()=>null);
      add(M,c,a,a.map((x,i)=>cur(i)));add(V,c,b.map(o=>o?o.s/o.n:null),b.map(o=>o?'jusqu’à '+fmt(o.p):''))}}
  else{
    const done=[...new Set(R.rows.map(r=>r.d))].filter(d=>d<ax.today),by=new Map();for(const r of R.rows){let l=by.get(r.c);if(!l)by.set(r.c,l=[]);l.push(r)}
    for(const c of chans){const l=by.get(c)||[],d1=l.reduce((a,r)=>r.d<a?r.d:a,'9999');
      const m=P.moyennesParJour(ax.T,new Map(l.map(r=>[r.d,+r.total_messages||0])),done.filter(d=>d>=d1),ax.today);
      add(M,c,m.map(x=>x.v),m.map(x=>stepNote(ax,x)));
      const w=f=>P.parTranche(ax.T,l,f),sum=(g,k)=>g.reduce((s,r)=>s+(+r[k]||0),0),pk=w(g=>g.reduce((a,r)=>Math.max(a,+r.peak_viewers||0),0)||null);
      add(V,c,w(g=>{const n=sum(g,'live_snaps');return n?sum(g,'live_vsum')/n:null}),pk.map(x=>x==null?'':'jusqu’à '+fmt(x)))}}
  return {pas:ax.pas,msgs:stepSpec(ax,M,{unit:' messages'},deaf),viewers:hasApi()?stepSpec(ax,V,{unit:' viewers'},deaf):null}}
// Ce que dit l'étiquette d'une moyenne par jour : le cumul de la semaine ou du mois, ou la journée en cours.
const stepNote=(ax,x)=>x.v==null?'':x.enCours?'aujourd’hui, en cours':ax.pas==='jour'?'':`${fmt(x.total)} au total`;
// « Aujourd'hui », heure par heure, toutes ces chaînes ensemble. actives : personnes dont le premier message du jour tombe dans l'heure (leur
// somme est le nombre de viewers actifs de la journée) ; peak : pic de viewers simultanés de l'heure, null sans relevé ; deaf : pas d'écoute.
function todayHours(chans){
  const ax=stepAxis(''),S=new Set(chans),first=new Map(),by=ax.T.map(()=>[]),actives=ax.T.map(()=>0),last=ax.T.length-1;
  for(const p of Object.values(DB.presence))if(p.d===ax.today&&S.has(p.c)&&!(first.get(p.u)<=p.f))first.set(p.u,p.f);
  for(const f of first.values())actives[Math.min(last,Math.max(0,ax.at(f)))]++;
  for(const s of DB.snaps)if(s.live&&s.t>=ax.t0&&S.has(s.c)&&ax.at(s.t)<=last)by[ax.at(s.t)].push(s);
  return {T:ax.T,actives,peak:by.map(l=>networkPeak(l).peak),deaf:deafHours(ax,chans)}}
// Mini-courbe des messages, toutes ces chaînes ensemble, au pas de la période ; trend null : moins de deux points.
function stepTrend(chans,R=dayRows()){
  const P=window.periodes,ax=stepAxis(R.first),S=new Set(chans);let v;
  if(ax.pas==='heure'){v=ax.T.map(()=>0);const all=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)all.push(minuteRec(c,cm))}
    for(const m of all)if(m.t>=ax.t0&&S.has(m.c)){const i=ax.at(m.t);if(i<v.length)v[i]+=m.m}}
  else{const by=new Map(),done=new Set();for(const r of R.rows){if(r.d<ax.today)done.add(r.d);if(S.has(r.c))by.set(r.d,(by.get(r.d)||0)+(+r.total_messages||0))}
    v=P.moyennesParJour(ax.T,by,done,ax.today).map(x=>x.v||0)}
  return v.length>=2&&v.some(x=>x>0)?{trend:v,label:'messages, '+P.PAS_DIT[ax.pas]}:{trend:null,label:''}}

function usersBy(pres,keyFn){const M=new Map();for(const p of pres){const k=keyFn(p);if(k==null)continue;let s=M.get(k);if(!s)M.set(k,s=new Set());s.add(p.u)}return M}
// Paires de chaînes classées par ressemblance (communs ÷ réunion), pour que les petites coïncidences ne passent pas devant. Le chiffre
// montré est « share » : part des viewers actifs de a (la plus petite des deux) vus chez b. Au-delà de max chaînes, on garde les plus
// actives (100 chaînes = 4 950 paires : borné pour la Vue d'ensemble, recalculée souvent).
function pairsOf(by,keys,max=Infinity){
  const ks=keys.length>max?[...keys].sort((a,b)=>by.get(b).size-by.get(a).size).slice(0,max):keys,out=[];
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){let a=ks[i],b=ks[j];if(by.get(a).size>by.get(b).size)[a,b]=[b,a];
    const A=by.get(a),B=by.get(b),n=sharedCount(A,B),u=A.size+B.size-n;out.push({a:who(a),b:who(b),n,share:A.size?n/A.size:0,j:u?n/u:0})}
  return out.sort((x,y)=>y.j-x.j)}
function sharedCount(A,B){let n=0;const [s,l]=A.size<B.size?[A,B]:[B,A];for(const u of s)if(l.has(u))n++;return n}
// Migrations. Source unique : la table « switches » du collecteur (chaque changement de chat, message par message). n = personnes
// distinctes passées de a vers b. Le délai médian vient de l'estimation (premier et dernier message de la journée), seule à avoir des
// heures. Sans « switches » (mode navigateur, ancien collecteur) : l'estimation seule.
function flowsOf(pres,sw){
  const by=new Map();for(const p of pres){let a=by.get(p.u);if(!a)by.set(p.u,a=[]);a.push(p)}
  const est=new Map();let multi=0;
  const route=(M,a,b)=>{const k=a+'>'+b;let o=M.get(k);if(!o)M.set(k,o={a,b,users:new Set(),gaps:[]});return o};
  for(const [u,arr] of by){if(arr.length<2)continue;
    const chans=new Set(arr.map(p=>p.c));if(chans.size>1)multi++;
    arr.sort((a,b)=>a.f-b.f);
    for(let i=1;i<arr.length;i++){const a=arr[i-1],b=arr[i];if(a.c===b.c)continue;
      const gap=b.f-a.l;if(gap<-10*MIN||gap>3*HOUR)continue;
      const o=route(est,a.c,b.c);o.users.add(u);o.gaps.push(Math.max(gap,0))}}
  let F=est;
  if(sw&&sw.length){F=new Map();for(const s of sw){const o=route(F,s.a,s.b);o.users.add(s.u)}
    for(const [k,o] of F){const e=est.get(k);if(e)o.gaps=e.gaps}}
  return {flows:[...F.values()].map(o=>({a:o.a,b:o.b,n:o.users.size,gaps:o.gaps})).sort((x,y)=>y.n-x.n),multi};
}
function bucket(pts,maxN){ // moyenne par paquets, coupe les trous
  if(pts.length<=maxN)return pts;const x0=pts[0][0],x1=pts[pts.length-1][0],w=(x1-x0)/maxN||1;const out=[];let cur=null;
  for(const [t,v] of pts){const b=Math.floor((t-x0)/w);if(!cur||cur.b!==b){if(cur)out.push([cur.t,cur.s/cur.n]);cur={b,t,s:0,n:0}}if(v==null){out.push([t,null]);cur=null;continue}cur.s+=v;cur.n++}
  if(cur)out.push([cur.t,cur.s/cur.n]);return out;
}
function viewerSeries(snaps,c){const a=snaps.filter(s=>s.c===c).sort((x,y)=>x.t-y.t),out=[];let prev=null;
  for(const s of a){if(!s.live||(prev!=null&&s.t-prev>6*MIN))out.push([s.t,null]);if(s.live)out.push([s.t,s.v]);prev=s.t}return out}
// Périodes où aucune de ces chaînes n'était écoutée, entre t0 et maintenant. Rien n'est grisé avant le tout premier relevé
// d'écoute (collecteur 1.4) : on ne sait pas ce qui s'est passé avant. Les trous de moins de 3 min (simple reconnexion) sont ignorés.
function listenGaps(chans,t0){
  const E=Object.values(DB.ecoute||{});if(!E.length)return [];
  const now=Date.now(),a0=Math.max(t0,minOf(E,x=>x.s)),fresh=liveData(),G=3*MIN;if(now-a0<G)return [];
  const iv=E.filter(x=>chans.includes(x.c)).map(x=>[x.s,fresh&&now-x.e<3*MIN?now:x.e]).filter(([s,e])=>e>a0).sort((x,y)=>x[0]-y[0]);
  const gaps=[];let cur=a0;for(const [s,e] of iv){if(s-cur>G)gaps.push([cur,s]);cur=Math.max(cur,e)}
  if(now-cur>G)gaps.push([cur,now]);return gaps}

/* ---------- graphiques ---------- */
const tip=$('tip');
function showTip(e,html){tip.innerHTML=html;tip.style.display='block';const w=tip.offsetWidth,h=tip.offsetHeight;
  let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;
  // borné au cadre : sur téléphone, ni à droite ni à gauche du doigt il n'y a la place d'une bulle large, elle dépassait du cadre (critique du 25/11/2026)
  x=Math.max(8,Math.min(x,innerWidth-w-8));y=Math.max(8,Math.min(y,innerHeight-h-8));tip.style.left=x+'px';tip.style.top=y+'px'}
const hideTip=()=>tip.style.display='none';
function legendHtml(series){return series.length<2?'':'<div class="legend">'+series.map(s=>`<span>${s.c?av(s.c):`<i class="sw" style="background:${s.color}"></i>`}${esc(s.name)}</span>`).join('')+'</div>'}
// Graphique en courbes pour React (app/src/playful/courbes.tsx) : séries réduites à 500 points au plus,
// périodes sans écoute (gaps), unité ; pct : valeurs en %.
const lineSpec=(series,o={})=>({series:series.map(s=>({name:s.name,c:s.c||'',color:s.color,pts:bucket(s.pts,500)})).filter(s=>s.pts.some(p=>p[1]!=null)),
  unit:o.unit||'',pct:!!o.pct,yFloor:o.yFloor||0,gaps:o.gaps||[],height:o.h||190});
function niceMax(v){if(!(v>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),r=v/p;return (r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*p}
function meterRows(rows,{fmtV=fmt,unit=''}={}){
  if(!rows.length)return '<p class="empty">Pas encore de données sur cette période.</p>';
  const mx=maxOf(rows,r=>r.v)||1;
  return rows.map(r=>`<div class="barrow"><div class="trunc">${r.label}</div><div class="meter"><i style="width:${Math.max(r.v/mx*100,1).toFixed(1)}%;${r.color?'background:'+r.color:''}"></i></div><div class="lbl" style="text-align:right">${fmtV(r.v)}${unit}${r.extra?' · '+r.extra:''}</div></div>`).join('');
}
function heat(r){if(!isFinite(r)||r<=0)return '';const a=Math.min(.07+r*1.1,.6);return `background:rgba(77,141,255,${a.toFixed(2)})${a>.38?';color:#fff':''}`}
/* ---------- analyse du texte (rien n'est stocké en clair) ---------- */
const STOP=new Set(('le la les un une des de du et ou au aux en dans sur pour par pas ne plus moins que qui quoi quand comment est suis sont sera été etre être avoir ai as avez ont avait fait faire ce cet cette ces ça ca cela il ils elle elles on nous vous je tu te me se lui leur leurs mon ma mes ton ta tes son sa ses notre nos votre vos tout tous toute toutes très tres trop bien mais donc car si oui non ah oh eh bon ben bah genre juste aussi encore deja déjà alors comme avec sans chez vers entre the and you for that this with are was have not but what all just can its i\'m dont don\'t your they them his her him she our out get got like yeah yes etait était peut faut veut mec mdr ptdr lol pourquoi quel quelle quels quelles moi toi vas vais va y\'a c\'est j\'ai t\'es t\'as qu\'il qu\'on n\'est d\'un d\'une l\'autre').split(' '));
const END='(?=\\s|$|[!?.,…])';
const RX={
  rire:new RegExp('(^|\\s)(md+r+|pt+d+r+|lo+l+|lmao+|x+d+|(a?h+a+){2,}h*|(h+i+){2,}|jpp|kekw|lul|lulw|omegalul|icant|😂|🤣)'+END,'iu'),
  hype:new RegExp('(^|\\s)(pog\\w*|g+g+|let\'?s\\s?go+|lets?go+|insane|clutch|ez+|sheesh|incroyable|[ée]norme|masterclass|ouf|dinguerie|🔥|w)'+END,'iu'),
  negatif:new RegExp('(^|\\s)(nul+|naze|sadge|pepehands|bouh+|rip|dommage|chiant|boring|relou|déçu|decu|f)'+END,'iu'),
};
const MOODS=[['rire','Rire'],['hype','Hype'],['negatif','Négatif'],['question','Questions']];
function analyseText(text,emoteTag,c){
  if(text.startsWith('\u0001ACTION '))text=text.slice(8).replace(/\u0001$/,'');
  const chars=Array.from(text),emotes=new Set();
  if(emoteTag)for(const part of emoteTag.split('/')){const pos=part.split(':')[1];if(!pos)continue;
    const [s,e]=pos.split(',')[0].split('-').map(Number);const name=chars.slice(s,e+1).join('');if(name)emotes.add(name)}
  for(const w of text.split(/\s+/))if(w&&isExt(c,w))emotes.add(w);
  const moods={rire:RX.rire.test(text),hype:RX.hype.test(text),negatif:RX.negatif.test(text),
    question:/\?\s*$/.test(text)||/(^|\s)(pourquoi|comment|c'est quoi)(\s|$)/i.test(text)};
  const words=new Set();
  for(let w of text.split(/\s+/)){if(!w||emotes.has(w)||w[0]==='@'||/^https?:/i.test(w))continue;
    w=w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');
    if(w.length<3||w.length>25||/^\d+$/.test(w)||STOP.has(w))continue;words.add(w)}
  return {emotes,moods,words,text};
}

/* ---------- type de message : réaction ou interaction (même règle que le collecteur) ---------- */
const KINDS=[['re','Réactions','emote seule, « mdr », « GG »…','#d95926'],['va','Vagues','même message repris par 3 personnes ou plus en 15 s','#e66767'],
  ['ad','Vers le streamer','questions, tutoiement, @ ou réponse au streamer','#3987e5'],['co','Entre viewers','réponses et @ entre viewers','#9085e9'],
  ['cm','Commentaires','4 mots ou plus','#199e70'],['ct','Courts','« oui », « jsp », sans signal clair','#6b6b75'],['cmd','Commandes','!xxx','#45454d']];
const REACT=['re','va'],INTER=['ad','co'];
const ksum=(k,keys)=>keys.reduce((s,x)=>s+((k&&k[x])||0),0);
const ktot=k=>Object.values(k||{}).reduce((s,x)=>s+x,0);
const recentByChan={},chanRx={};
const SECOND=/(^|\s)(tu|t'as|t'es|t'étais|t'avais|toi)(?=\s|$|[!?.,…])/i;
function classify(c,login,tags,t,text,emotes){
  const parent=tags['reply-parent-user-login'];
  const body=(parent?text.replace(/^@\S+\s*/,''):text).trim();
  const toks=body.split(/\s+/).filter(Boolean),words=toks.filter(w=>!emotes.has(w));
  const norm=body.toLowerCase().replace(/\s+/g,' ');
  const R=recentByChan[c]||(recentByChan[c]=[]);
  while(R.length&&t-R[0].t>15000)R.shift();
  const others=new Set();for(const x of R)if(x.n===norm&&x.u!==login)others.add(x.u);
  R.push({t,n:norm,u:login});if(R.length>500)R.shift();
  if(body[0]==='!')return 'cmd';
  if(parent)return parent===c?'ad':'co';
  if((chanRx[c]||(chanRx[c]=new RegExp('(^|\\s)@?'+c+'(?=\\s|$|[,!?.:])','i'))).test(body))return 'ad';
  if(/(^|\s)@\w/.test(body))return 'co';
  if(norm&&others.size>=2)return 'va';
  if(toks.length&&!words.length)return 're';
  if(words.length<=3&&(RX.rire.test(body)||RX.hype.test(body)||RX.negatif.test(body)||words.length<toks.length))return 're';
  if(/\?\s*$/.test(body)||SECOND.test(body))return 'ad';
  return words.length>=4?'cm':'ct';
}
function kindsOf(q,chans,t=q.p0){const d0=t?dayKey(t):'',k={}; // mots : depuis le début demandé (gardés 30 jours)
  for(const W of Object.values(DB.words))if(W.d>=d0&&chans.includes(W.c)&&W.k)for(const x in W.k)k[x]=cnt(k,x)+W.k[x];return k}
/* ---------- emotes 7TV / BTTV / FFZ (mode navigateur ; le collecteur a les siennes) ---------- */
let extGlobal=new Set();const ext={},uidOf={};
const isExt=(c,w)=>extGlobal.has(w)||!!(ext[c]&&ext[c].has(w));
const getJson=async u=>{try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}};
async function loadEmotes(list,refresh){
  if(refresh||!extGlobal.size){const g=new Set();
    const a=await getJson('https://7tv.io/v3/emote-sets/global');if(a&&a.emotes)a.emotes.forEach(e=>g.add(e.name));
    const b=await getJson('https://api.betterttv.net/3/cached/emotes/global');if(Array.isArray(b))b.forEach(e=>g.add(e.code));
    const f=await getJson('https://api.betterttv.net/3/cached/frankerfacez/emotes/global');if(Array.isArray(f))f.forEach(e=>g.add(e.code));
    if(g.size)extGlobal=g}
  if(!apiReady()||!list.length)return;
  const need=list.filter(c=>!uidOf[c]);
  for(let i=0;i<need.length;i+=100){try{const r=await helix('users?'+need.slice(i,i+100).map(c=>'login='+encodeURIComponent(c)).join('&'));for(const u of r.data)uidOf[u.login.toLowerCase()]=u.id}catch(e){}}
  for(const c of list){const id=uidOf[c];if(!id)continue;const s=new Set();
    const a=await getJson('https://7tv.io/v3/users/twitch/'+id);if(a&&a.emote_set&&a.emote_set.emotes)a.emote_set.emotes.forEach(e=>s.add(e.name));
    const b=await getJson('https://api.betterttv.net/3/cached/users/twitch/'+id);if(b)[...(b.channelEmotes||[]),...(b.sharedEmotes||[])].forEach(e=>s.add(e.code));
    const f=await getJson('https://api.betterttv.net/3/cached/frankerfacez/users/twitch/'+id);if(Array.isArray(f))f.forEach(e=>s.add(e.code));
    if(s.size)ext[c]=s}
}

/* ---------- participation : activité du chat rapportée à l'audience ---------- */
// Les viewers sont relevés toutes les 2 min. Des relevés en plus (ajout d'une chaîne, redémarrage du collecteur…)
// ne doivent pas allonger la durée de live : on compte les tranches de 2 min couvertes, pas les relevés.
const SLOT=2*MIN;
const liveSlots=(vs,key=s=>'')=>new Set(vs.map(s=>key(s)+Math.floor(s.t/SLOT)));
function participation(q,c){
  const vs=q.snaps.filter(s=>s.c===c&&s.live).sort((a,b)=>a.t-b.t);if(!vs.length)return null;
  const liveMin=liveSlots(vs).size*2,avgV=vs.reduce((s,x)=>s+x.v,0)/vs.length;if(!(avgV>0))return null;
  const ts=vs.map(s=>s.t);let su=0,sm=0;
  for(const m of q.mins){if(m.c!==c)continue;
    let lo=0,hi=ts.length-1,i=-1;while(lo<=hi){const mid=(lo+hi)>>1;if(ts[mid]<=m.t+30000){i=mid;lo=mid+1}else hi=mid-1}
    if(i<0||m.t-ts[i]>150000)continue;su+=m.u;sm+=m.m}
  const uniq=new Set(q.pres.filter(p=>p.c===c&&p.g!==OFFLINE).map(p=>p.u)).size;
  return {avgV,liveMin,perMin:su/liveMin/avgV,msgK:sm/liveMin/avgV*1000,uniq:uniq/avgV};
}

// La participation d'une chaîne sert à trois blocs de la page Chat (onglet Participation) : calculée une fois par instantané q.
const partCache=new WeakMap();
function participationOnce(q,c){let M=partCache.get(q);if(!M)partCache.set(q,M=new Map());if(!M.has(c))M.set(c,participation(q,c));return M.get(c)}

/* ---------- followers, pub, réglages du chat et clips (collecteur 1.2) ---------- */
const metaList=c=>(DB.meta&&DB.meta[c])||[];
const metaLast=c=>{const a=metaList(c);return a.length?a[a.length-1]:null};
/* ---------- langue des chaînes ----------
   Langue du stream déclarée sur Twitch (relevée par le collecteur 1.2+ ou l'API en mode « Ce navigateur »), pour les pastilles
   à côté des noms. Le filtre Langue a été retiré en 2.19.0 (SUIVI.md, D26-4) : toutes les chaînes suivies sont affichées. */
// Langues fixées à la main : Twitch ne donne qu'une langue par chaîne, ne distingue pas les Américains (« us »),
// et ne connaît pas encore la langue d'une chaîne ajoutée qui n'a pas streamé depuis. Plusieurs codes = la chaîne
// streame dans chacune de ces langues (la première est la principale).
const LANG_FIX={
  kaicenat:['us'],ishowspeed:['us'],loltyler1:['us'],
  ricadam_lol:['fr'],sardoche:['fr'],pauleta_twitch:['fr'],theburntpeanut:['us'],mawkzy_:['fr'],locklear:['fr'],
  doigby:['fr'],xo_trixy:['fr'],dfg:['fr'],caedrel:['en'],illojuan:['es'],rubius:['es'],alanzoka:['pt'],
  caseoh_:['us'],zackrawrr:['us'],trymacs:['de'],tumblurr:['it'],zarbex:['de'],hasanabi:['us'],
  shadowkekw:['ru','en'],leb1ga:['uk'],jynxzi:['us'],emiru:['us'],ludwig:['us'],
};
const metaLang=c=>{const L=metaLast(c);return L&&L.lg?String(L.lg).toLowerCase().slice(0,2):''};
/** Codes à afficher (fr, us, ru+en…). */
const langsOf=c=>LANG_FIX[c]||(metaLang(c)?[metaLang(c)]:[]);
/** Les chaînes suivies, en copie : les listes affichées partout, qu'on peut trier sans toucher à la liste enregistrée. */
const shown=()=>[...cfg.chans];
function metaAt(c,t){const a=metaList(c);let r=null;for(const x of a){if(x.t<=t)r=x;else break}return r} // dernier relevé d'état avant l'instant t
const limited=cs=>!!(cs&&(cs.sl>0||cs.su||cs.em||cs.un));
function chatModeLbl(cs){if(!cs)return '';const p=[];if(cs.sl>0)p.push('mode lent '+cs.sl+' s');if(cs.su)p.push('abonnés seulement');if(cs.em)p.push('emotes seulement');if(cs.un)p.push('messages uniques');if(cs.fo)p.push('followers seulement');return p.join(', ')}
function partBy(q,c,pred){ // participation d'une chaîne sur les minutes de live qui satisfont pred(minute)
  const vs=q.snaps.filter(s=>s.c===c&&s.live).sort((a,b)=>a.t-b.t);if(!vs.length)return null;
  const ts=vs.map(s=>s.t);let sv=0,su=0,sm=0,n=0;
  for(const m of q.mins){if(m.c!==c||!pred(m))continue;
    let lo=0,hi=ts.length-1,i=-1;while(lo<=hi){const mid=(lo+hi)>>1;if(ts[mid]<=m.t+30000){i=mid;lo=mid+1}else hi=mid-1}
    if(i<0||m.t-ts[i]>150000)continue;sv+=vs[i].v;su+=m.u;sm+=m.m;n++}
  return n&&sv?{n,sv,su,sm,perMin:su/sv,msgK:sm/sv*1000}:null}
// Données des tableaux de la vue d'ensemble (affichés par React : app/src/components/overview/).
const who=c=>({c,color:colorOf(c),img:avUrl(c)});
// chat limité pendant la période : liste des modes actifs, ou '' si aucun
function chatLimitLbl(c,t0){const x=metaList(c).filter(x=>x.t>=t0&&limited(x.cs)).pop();return x?chatModeLbl(x.cs):''}
// Sur la période choisie : entre le premier et le dernier relevé de la période. « Aujourd'hui » et « Ce navigateur » : tous les relevés
// gardés, une journée ne porte presque jamais les 20 h demandées.
function followersData(q,R=longRows()){
  const long=period!=='today'&&isCloud(),t0=long?periodStart():0,V=new Map(),F=new Map();
  // viewers moyens des mêmes journées que la participation
  if(R)for(const r of R.rows){if(!r.live_snaps)continue;let o=V.get(r.c);if(!o)V.set(r.c,o={s:0,v:0});o.s+=+r.live_snaps;o.v+=+r.live_vsum}
  // les relevés d'état sont gardés 60 jours : au-delà, le premier vient du relevé par jour (daily_followers)
  const D=long&&(period==='90d'||period==='all')?sumRows('daily_followers','d,c,fol,t'):null;
  if(D)for(const r of D.rows){const o=F.get(r.c);if(r.fol!=null&&(!o||+r.t<o.t))F.set(r.c,{t:+r.t,fol:+r.fol})}
  let first=Infinity;
  const rows=shown().map(c=>{const L=metaLast(c);if(!L||L.fol==null)return null;
    const a=metaList(c).filter(x=>x.fol!=null&&x.t>=t0),o=F.get(c),f0=o&&!(a[0]&&a[0].t<=o.t)?o:a[0],span=f0?L.t-f0.t:0;
    if(f0&&f0.t<first)first=f0.t;
    const v=V.get(c),p=R?null:participationOnce(q,c);
    return {...who(c),fol:L.fol,avgV:v?v.v/v.s:p?p.avgV:null,grow:span>=20*HOUR?(L.fol-f0.fol)/span*DAY:null}}).filter(Boolean).sort((a,b)=>b.fol-a.fol);
  const depuis=long&&isFinite(first)?sinceLabel(dayKey(first)):'';
  return rows.map(r=>({...r,depuis}));
}
// null : aucun relevé d'état de chaîne (pas de section) ; [] : relevés, mais pas encore de chaîne comparable
function brandData(q){
  const R=chatRead();
  if(!R&&!Object.keys(DB.meta||{}).length)return null;
  // [minutes, viewers, auteurs, messages] : les journées résumées (ad_on, ad_off), puis le détail des journées qui ne le sont pas encore
  const from=R?R.from('ad_on'):0,d1=R?dayKey(from):'',by=new Map();
  if(R)for(const r of R.rows){if(!r.ad_on||!r.ad_off||r.d>=d1)continue;let o=by.get(r.c);if(!o)by.set(r.c,o=[[0,0,0,0],[0,0,0,0]]);
    for(let i=0;i<4;i++){o[0][i]+=+r.ad_on[i]||0;o[1][i]+=+r.ad_off[i]||0}}
  const rows=[];
  for(const c of shown()){if(!metaList(c).length&&!by.has(c))continue;
    const side=br=>{const x=partBy(q,c,m=>{if(m.t<from)return false;const e=metaAt(c,m.t);return !!e&&e.br===br}),o=by.get(c),s=o?o[br?0:1]:[0,0,0,0];
      return x?[s[0]+x.n,s[1]+x.sv,s[2]+x.su,s[3]+x.sm]:s};
    const A=side(1),B=side(0),d=x=>({msgK:x[3]/x[1]*1000,perMin:x[2]/x[1]});
    if(A[0]>=15&&B[0]>=15&&A[1]&&B[1])rows.push({...who(c),with:d(A),without:d(B)})}
  return rows;
}
// Participation du chat pendant les lives, par chaîne (onglet Chat, et événement de la Vue d'ensemble) : les journées de la période
// (dayRows), mêmes formules que partOf ; sans résumés, le détail (participation).
function partData(q,R=longRows()){
  if(!hasApi())return null;
  const S=shown(),T=talkDays(q),byTalk=new Map(),since=R?periodStart():q.t0;
  for(const r of T.rows){let l=byTalk.get(r.c);if(!l)byTalk.set(r.c,l=[]);l.push(r)}
  let list;
  if(R){
    const rows=R.rows.filter(r=>r.live_snaps!=null&&S.includes(r.c)),today=dayKey(Date.now());
    // « actifs de la période » : des personnes distinctes ne s'additionnent pas d'un jour à l'autre. Estimation sur les journées
    // terminées (period_reach), rapportée aux viewers moyens de ces mêmes journées.
    const U=sumReach(S,colFirst(rows,'live_snaps')),by=new Map();
    for(const r of rows){let o=by.get(r.c);if(!o)by.set(r.c,o={snaps:0,vsum:0,min:0,writers:0,msgs:0,us:0,uv:0});
      o.snaps+=+r.live_snaps;o.vsum+=+r.live_vsum;o.min+=+r.live_min;o.writers+=+r.live_writers;o.msgs+=+r.live_msgs;
      if(U&&r.d<today&&r.d>=U.from&&r.d<=U.to){o.us+=+r.live_snaps;o.uv+=+r.live_vsum}}
    list=S.map(c=>{const o=by.get(c);if(!o||!o.snaps||!(o.vsum>0))return null;const avgV=o.vsum/o.snaps,n=U&&U.n.get(c);
      return {c,p:{avgV,liveMin:o.min,perMin:o.writers/o.min/avgV,msgK:o.msgs/o.min/avgV*1000,uniq:n&&o.uv>0?n/(o.uv/o.us):null}}}).filter(Boolean)}
  else list=S.map(c=>({c,p:participationOnce(q,c)}));
  return list.filter(x=>x.p&&x.p.liveMin>=10).sort((a,b)=>b.p.avgV-a.p.avgV) // par viewers moyens : pas de classement par part qui écrit (D12-3)
    .map(({c,p})=>{const k=talkSum(byTalk.get(c)||[]).k,n=ktot(k);return {...who(c),limited:chatLimitLbl(c,since),avgV:p.avgV,perMin:p.perMin,msgK:p.msgK,uniq:p.uniq,react:n?ksum(k,REACT)/n:null,inter:n?ksum(k,INTER)/n:null}});
}
// « avec ou sans pub » demande les deux côtés : une journée ne les donne presque jamais, on garde alors tout le détail.
// brandDepuis : ce que couvrent les résumés ; absent : le détail.
function brandOf(q){
  let brand=brandData(q),brandWide=false;
  if(period==='today'&&brand&&!brand.length){brand=brandData(Q(true));brandWide=brand.length>0}
  const R=chatRead();
  return {brand,brandWide,brandDepuis:R?sinceLabel(colFirst(R.rows,'ad_on')||dayKey(R.from('ad_on'))):undefined};
}
const MOD_TYPES=['ban','timeout','clear','del'],isMod=e=>MOD_TYPES.includes(e.type);
// début du relevé : collecteur 1.6 pour les sanctions, 1.6.1 pour les messages supprimés (type del)
function modStart(types=MOD_TYPES){let t=Infinity;for(const e of DB.events)if(types.includes(e.type)&&e.t<t)t=e.t;return t}
// null : relevé pas encore commencé ; sinon lignes triées et noDel (messages supprimés pas encore relevés). Sur la période : sommes des
// colonnes mod_* des résumés, plus le détail des journées pas encore résumées (modPeriod) ; sans résumés, le détail seul.
function modData(q){
  const R=chatRead();if(R)return modPeriod(R);
  if(!isFinite(modStart()))return null;
  const tS=Math.max(q.t0,modStart(['ban','timeout','clear'])),tD=Math.max(q.t0,modStart(['del']));
  // nombre pour 1 000 messages, seulement depuis le début du relevé de ces types et à partir de 200 messages
  const rate=(c,ev,t1,types)=>{if(!isFinite(t1))return null;const msgs=q.mins.filter(m=>m.c===c&&m.t>=t1).reduce((s,m)=>s+m.m,0);
    return msgs>=200?ev.filter(e=>e.t>=t1&&types.includes(e.type)).reduce((s,e)=>s+e.n,0)/msgs*1000:null};
  const rows=shown().map(c=>{const ev=q.events.filter(e=>e.c===c&&isMod(e)),n=t=>ev.filter(e=>e.type===t).reduce((s,e)=>s+e.n,0);
    return {...who(c),limited:chatLimitLbl(c,q.t0),ban:n('ban'),to:n('timeout'),clr:n('clear'),del:n('del'),msgs:q.mins.some(m=>m.c===c),rate:rate(c,ev,tS,['ban','timeout']),drate:rate(c,ev,tD,['del'])}})
    .filter(r=>r.ban||r.to||r.clr||r.del||r.msgs);
  return {rows:modSort(rows),noDel:!isFinite(tD)};
}
const modSort=rows=>{const v=x=>x==null?-1:x;return rows.sort((a,b)=>v(b.rate)-v(a.rate)||(b.ban+b.to)-(a.ban+a.to)||v(b.drate)-v(a.drate))};
// Mêmes rapports que la base : sanctions ÷ mod_msgs, messages supprimés ÷ mod_del_msgs, à partir de 200 messages. null : compteur
// inconnu sur toute la période (jamais 0 à sa place). depuis, delDepuis : ce que couvrent les sanctions et les messages supprimés.
function modPeriod(R){
  const G=[['mod_ban',['ban','timeout','clear']],['mod_del',['del']]],by=new Map(),S=shown(),since=periodStart();
  const of=c=>{let o=by.get(c);if(!o)by.set(c,o={ban:null,to:null,clr:null,del:null,ms:0,md:0,msgs:false});return o};
  const firsts=G.map(([col,types],g)=>{
    const done=R.rows.filter(r=>r[col]!=null),start=modStart(types);if(!done.length&&!isFinite(start))return '';
    const from=R.from(col),d1=dayKey(from),t1=done.some(r=>r.d<d1)?from:Math.max(from,start); // messages comptés depuis le début du relevé
    for(const r of done){if(r.d>=d1)continue;const o=of(r.c);o.msgs=o.msgs||r.mod_msgs>0||r.mod_del_msgs>0;
      if(g){o.del+=+r.mod_del;o.md+=+r.mod_del_msgs||0}else{o.ban+=+r.mod_ban;o.to+=+r.mod_timeout||0;o.clr+=+r.mod_clear||0;o.ms+=+r.mod_msgs||0}}
    if(!isFinite(t1))return colFirst(done,col);
    const mins=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)mins.push(minuteRec(c,cm))}
    for(const m of mins)if(m.t>=t1&&S.includes(m.c)){const o=of(m.c);o.msgs=true;if(g){o.del+=0;o.md+=m.m}else{o.ban+=0;o.to+=0;o.clr+=0;o.ms+=m.m}}
    for(const e of DB.events)if(e.t>=from&&types.includes(e.type)&&S.includes(e.c)){const o=of(e.c);
      if(g)o.del+=e.n;else o[e.type==='ban'?'ban':e.type==='timeout'?'to':'clr']+=e.n}
    return colFirst(done,col)||dayKey(t1)});
  if(!firsts[0]&&!firsts[1])return null;
  const rate=(n,m)=>n!=null&&m>=200?n/m*1000:null;
  const rows=S.filter(c=>by.has(c)).map(c=>{const o=by.get(c);
    return {...who(c),limited:chatLimitLbl(c,since),ban:o.ban,to:o.to,clr:o.clr,del:o.del,msgs:o.msgs,rate:rate(o.ban==null?null:o.ban+o.to,o.ms),drate:rate(o.del,o.md)}})
    .filter(r=>r.ban||r.to||r.clr||r.del||r.msgs);
  const depuis=sinceLabel(firsts[0]||firsts[1]),del=firsts[1]?sinceLabel(firsts[1]):'';
  return {rows:modSort(rows),noDel:!firsts[1],depuis,delDepuis:del!==depuis?del:''};
}
function clipStats(q,chans){
  const byC={};for(const m of q.minsM)(byC[m.c]=byC[m.c]||[]).push(m);for(const c in byC)byC[c].sort((a,b)=>a.t-b.t);
  const out=[];
  for(const k of q.clips||[]){if(!chans.includes(k.c))continue;const a=byC[k.c]||[];
    const t0=Math.floor(k.ts/MIN)*MIN,t1=Math.floor((k.ts+k.d*1000)/MIN)*MIN;
    const during=a.filter(m=>m.t>=t0&&m.t<=t1);
    // minutes du clip, ou des 20 min d'avant, plus gardées : les chiffres notés par la base quand elles étaient toutes là (mêmes règles)
    if(k.cm!=null&&(!during.length||t0-20*MIN<q.tM)){const base=k.cb==null?NaN:+k.cb;
      out.push({...k,m:k.cm,base,score:isFinite(base)?k.cm/Math.max(base,1):NaN,va:k.cw==null?NaN:+k.cw});continue}
    if(!during.length){if(k.ts<q.tM)out.push({...k,m:null,base:NaN,score:NaN,va:NaN});continue} // minutes plus gardées : listé, sans chiffre du chat
    const prev=a.filter(m=>m.t<t0&&t0-m.t<=20*MIN).map(m=>m.m),peak=during.reduce((x,m)=>m.m>x.m?m:x,during[0]);
    const base=prev.length>=5?median(prev):NaN,kn=ktot(peak.k||{});
    out.push({...k,m:peak.m,base,score:isFinite(base)?peak.m/Math.max(base,1):NaN,va:kn?(peak.k.va||0)/kn:NaN})}
  return out}
/* ---------- moments à clipper ---------- */
function moments(mins,chans,limit=8){
  const out=[],by=new Map(); // groupé d'abord : une seule passe sur les minutes, même avec 7 jours de détail
  for(const m of mins){let a=by.get(m.c);if(!a)by.set(m.c,a=[]);a.push(m)}
  for(const c of chans){const a=(by.get(c)||[]).sort((x,y)=>x.t-y.t);
    for(let i=0;i<a.length;i++){if(a[i].m<10)continue; // sous le seuil : la médiane n'est pas calculée
      const prev=[];for(let j=i-1;j>=0&&a[i].t-a[j].t<=20*MIN;j--)prev.push(a[j].m);
      if(prev.length<5)continue;const base=median(prev),m=a[i].m;
      if(m<Math.max(10,2.5*base))continue;out.push({...a[i],base,score:m/Math.max(base,1)})}}
  out.sort((x,y)=>y.score-x.score);const sel=[];
  for(const o of out){if(sel.every(s=>s.c!==o.c||Math.abs(s.t-o.t)>=10*MIN))sel.push(o);if(sel.length>=limit)break}
  return sel;
}
function moodOf(m){const arr=[['rire',m.r],['hype',m.h],['negatif',m.n],['question',m.q]].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return arr.length&&arr[0][1]/(m.m||1)>=.2?MOODS.find(x=>x[0]===arr[0][0])[1]:''}
function vodLink(c,t){const v=(DB.vods[c]||[]).filter(v=>v.start<=t&&t-v.start<48*HOUR).sort((a,b)=>b.start-a.start)[0];if(!v)return '';
  const s=Math.max(0,Math.floor((t-v.start)/1000)-30);return `https://www.twitch.tv/videos/${v.id}?t=${Math.floor(s/3600)}h${Math.floor(s%3600/60)}m${s%60}s`}
/* ---------- changements de jeu ---------- */
function switchesOf(snaps,mins,chans){
  const out=[],W=20*MIN,avg=(a,f)=>a.length?a.reduce((x,y)=>x+f(y),0)/a.length:NaN;
  for(const c of chans){const s=snaps.filter(x=>x.c===c).sort((a,b)=>a.t-b.t),mc=mins.filter(m=>m.c===c);
    for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i];if(!a.live||!b.live||a.g===b.g||b.t-a.t>6*MIN)continue;const t=b.t;
      const vb=s.filter(x=>x.live&&x.t<t&&x.t>=t-W&&x.g===a.g),va=s.filter(x=>x.live&&x.t>=t&&x.t<=t+W&&x.g===b.g);
      const done=Date.now()-t>=W;
      // Le chat n'est rapporté qu'aux minutes de live relevées de chaque côté (20 au plus) : diviser toujours par 20 écrasait
      // la moyenne d'un live qui venait de commencer, ou qui s'arrêtait juste après le changement.
      let j=i-1;while(j>0&&s[j].t>t-W&&s[j-1].live&&s[j].t-s[j-1].t<=LIVE_GAP)j--;
      let k=i;while(k<s.length-1&&s[k].t<t+W&&s[k+1].live&&s[k+1].t-s[k].t<=LIVE_GAP)k++;
      const perMin=(t0,t1)=>{const n=Math.ceil(t1/MIN)-Math.ceil(t0/MIN);return n>0?mc.filter(m=>m.t>=t0&&m.t<t1).reduce((x,y)=>x+y.m,0)/n:NaN};
      out.push({c,t,from:a.g,to:b.g,vB:avg(vb,x=>x.v),vA:done&&va.length>=3?avg(va,x=>x.v):NaN,
        mB:vb.length>=3?perMin(Math.max(s[j].t,t-W),t):NaN,
        mA:done&&k-i>=2?perMin(t,Math.min(s[k].t,t+W)):NaN})}}
  return out.sort((a,b)=>b.t-a.t);
}
const rel=(a,b)=>isFinite(a)&&isFinite(b)&&b>0?a/b-1:NaN;

/* ---------- onglet Chat ---------- */
// La page Chat sur la période (2.21.0). Une seule lecture de daily_streamer_rollup pour l'ambiance, les types de messages, la pub et la
// modération. null : « Aujourd'hui », « Ce navigateur », lecture en cours ou en échec : chaque bloc garde alors le détail.
//   rows : journées terminées des chaînes affichées ; from(col) : minuit à partir duquel prendre « col » dans le détail (aujourd'hui, et
//   hier tant que la nuit ne l'a pas écrit).
function chatRead(){
  const R=sumRows('daily_streamer_rollup','d,c,kinds,moods,talk_n,ad_on,ad_off,mod_ban,mod_timeout,mod_clear,mod_msgs,mod_del,mod_del_msgs');
  if(!R)return null;
  const S=new Set(shown()),now=Date.now(),y=dayKey(yesterdayStart(now));
  return {rows:R.rows.filter(r=>S.has(r.c)),from:col=>R.rows.some(r=>r.d===y&&r[col]!=null)?parisMidnight(now):yesterdayStart(now)};
}
// Les journées de la période d'après les résumés (dayRows) ; null : « Aujourd'hui », « Ce navigateur » ou résumés pas (encore) lus.
const longRows=()=>{if(period==='today'||!isCloud())return null;const R=dayRows();return R.full?R:null};
// Au-delà des 30 jours de mots gardés : il faut les résumés (mot à mot : les cumuls par mois).
const beyondWords=()=>isCloud()&&(period==='90d'||period==='all');
// Messages analysés et triés par chaîne et par journée (talk_n, kinds, moods), aujourd'hui compris : les résumés, remplacés par les mots
// du jour tant qu'ils sont gardés (c'est leur source). full : la période est couverte ; label absent : le détail, avec son étiquette.
function talkDays(q){
  const S=new Set(shown()),d0=q.p0?dayKey(q.p0):'',R=chatRead(),M=new Map();
  if(R)for(const r of R.rows)if(r.talk_n!=null)M.set(r.d+'|'+r.c,r);
  for(const W of Object.values(DB.words))if(W.d>=d0&&S.has(W.c))M.set(W.d+'|'+W.c,{d:W.d,c:W.c,talk_n:W.n,kinds:W.k,moods:W.moods});
  const rows=[...M.values()],full=!beyondWords()||!!R,first=rows.reduce((a,r)=>!a||r.d<a?r.d:a,'');
  return {rows,first,full,label:!full||!isCloud()?undefined:first?sinceLabel(first):''}}
function talkSum(rows){
  const o={n:0,k:{},moods:{rire:0,hype:0,negatif:0,question:0}};
  for(const r of rows){o.n+=+r.talk_n||0;for(const x in r.kinds)o.k[x]=cnt(o.k,x)+(+r.kinds[x]||0);for(const x in o.moods)o.moods[x]+=r.moods&&+r.moods[x]||0}
  return o}
/* Mots et emotes de la période, par chaîne : les mots du jour (30 jours), et au-delà les cumuls par mois (monthly_words : journées jusqu'à
   « until », jamais comptées deux fois). Un mois est pris en entier : l'étiquette le dit quand il commence avant la période. */
function vocabRows(q){
  const S=new Set(shown()),d0=q.p0?dayKey(q.p0):'',t=beyondWords()?periodStart():0;
  const M=beyondWords()?sumRead('monthly_words?select=m,c,w,e,n,until'+(t?'&m=gte.'+dayKey(t).slice(0,7):'')+'&order=m.asc,c.asc').rows:null;
  const U=M?M.reduce((a,r)=>r.until>a?r.until:a,''):'',rows=M?M.filter(r=>S.has(r.c)):[];
  let month='';for(const r of rows)if(!month||r.m<month)month=r.m;
  let first='';
  for(const W of Object.values(DB.words))if(W.d>=d0&&W.d>U&&S.has(W.c)){rows.push(W);if(!first||W.d<first)first=W.d}
  let label;
  if(isCloud()&&(!beyondWords()||M)){
    if(month){const known=sumFirst('daily_streamer_rollup','&talk_n=not.is.null');first=month+'-01'>known?month+'-01':known}
    label=!first?'':t&&first<dayKey(t)?`du ${firstDay(first)} au ${firstDay(dayKey(Date.now()))}`:sinceLabel(first)}
  return {rows,label}}
const firstDay=d=>shortDay(d).replace(/^1 /,'1er ');
// Les courbes d'ambiance et de types au pas de la période : part d'une tranche = Σ ÷ Σ de ses heures ou de ses journées ; sous 5
// messages, la tranche n'est pas tracée. null : « Ce navigateur », ou 90 jours et Tout sans les résumés : tranches de 10 minutes.
function chatSteps(chans,T){
  if(period!=='today'&&(!isCloud()||!T.full))return null;
  const ax=stepAxis(T.first),S=new Set(chans),B=ax.T.map(()=>[]);
  if(ax.pas==='heure'){const all=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)all.push(minuteRec(c,cm))}
    for(const x of all){if(x.t<ax.t0||!S.has(x.c))continue;const i=ax.at(x.t);if(i<B.length)B[i].push({talk_n:x.m,kinds:x.k,moods:{rire:x.r,hype:x.h,negatif:x.n,question:x.q}})}}
  else for(const r of T.rows){if(!S.has(r.c))continue;const i=window.periodes.rangDe(ax.T,r.d);if(i>=0)B[i].push(r)}
  const sums=B.map(talkSum),deaf=ax.pas==='heure'?deafHours(ax,chans):[];
  return {mood:stepSpec(ax,MOODS.map(([key,name],i)=>({name,color:PAL[i],v:sums.map(o=>o.n>=5?o.moods[key]/o.n*100:null)})),{pct:true,yFloor:10},deaf),
    kind:stepSpec(ax,KIND_LINES.map(([keys,name,color])=>({name,color,v:sums.map(o=>{const n=ktot(o.k);return n>=5?ksum(o.k,keys)/n*100:null})})),{pct:true,yFloor:10,h:170},deaf)}}
const KIND_LINES=[[REACT,'Réactions','#d95926'],[INTER,'Interactions','#3987e5'],[['cm'],'Commentaires','#199e70']];
// Onglet « Chat » : l'ancien code calcule, React affiche (événement « legacy:chat », voir app/src/legacy/bridge.ts).
function renderChat(q){
  const chans=selChat==='*'?shown():[selChat],all=selChat==='*';$('t-chat').innerHTML='';
  const T=talkDays(q),perC=new Map();for(const r of T.rows){let l=perC.get(r.c);if(!l)perC.set(r.c,l=[]);l.push(r)}
  const agg=talkSum(T.rows.filter(r=>chans.includes(r.c))),N=agg.n,KA=agg.k,KN=ktot(KA),share=(k,x)=>KN?(k[x]||0)/KN:0;
  // types de messages par chaîne (toutes les chaînes, au moins 2 avec 20 messages triés), de la plus « conversation » à la plus « réaction »
  const byChan=shown().filter(c=>perC.has(c)).map(c=>({c,s:talkSum(perC.get(c))}));
  let kindRows=null;
  if(all&&KN){const rows=byChan.map(({c,s})=>({c,k:s.k,N:ktot(s.k)})).filter(r=>r.N>=20);
    if(rows.length>1)kindRows=rows.sort((a,b)=>ksum(b.k,INTER)/b.N-ksum(a.k,INTER)/a.N).map(r=>({...who(r.c),n:r.N,
      react:ksum(r.k,REACT)/r.N,wave:(r.k.va||0)/r.N,inter:ksum(r.k,INTER)/r.N,ad:(r.k.ad||0)/r.N,co:(r.k.co||0)/r.N,cm:(r.k.cm||0)/r.N,ct:(r.k.ct||0)/r.N}))}
  // emotes et mots : n, les messages des journées et des mois qui les portent
  const V=vocabRows(q),words={},emotes={},byE=new Map();let vn=0;
  for(const r of V.rows){let e=byE.get(r.c);if(!e)byE.set(r.c,e={});for(const k in r.e)e[k]=cnt(e,k)+(+r.e[k]||0);
    if(!chans.includes(r.c))continue;vn+=+r.n||0;for(const k in r.w)words[k]=cnt(words,k)+(+r.w[k]||0);for(const k in r.e)emotes[k]=cnt(emotes,k)+(+r.e[k]||0)}
  const top=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
  const moodRows=all&&byChan.length?byChan.map(({c,s})=>({...who(c),n:s.n,moods:MOODS.map(([k])=>s.n?s.moods[k]/s.n:0),emote:(top(byE.get(c)||{},1)[0]||[''])[0]})):null;
  const steps=chatSteps(chans,T),B=10*MIN,gp=steps?[]:listenGaps(chans,q.tM);
  const moodChart=steps?steps.mood:(()=>{const bk=new Map();for(const m of q.minsM){if(!chans.includes(m.c))continue;const t=Math.floor(m.t/B)*B;let o=bk.get(t);if(!o)bk.set(t,o={m:0,r:0,h:0,n:0,q:0});o.m+=m.m;o.r+=m.r||0;o.h+=m.h||0;o.n+=m.n||0;o.q+=m.q||0}
    const ts=[...bk.keys()].sort((a,b)=>a-b),ser=[['r','Rire',PAL[0]],['h','Hype',PAL[1]],['n','Négatif',PAL[2]],['q','Questions',PAL[3]]].map(([k,name,color])=>{const pts=[];let prev=null;
      for(const t of ts){const o=bk.get(t);if(prev!=null&&t-prev>B)pts.push([prev+B,null]);pts.push([t,o.m>=5?o[k]/o.m*100:null]);prev=t}return {name,color,pts}});
    return lineSpec(ser,{pct:true,yFloor:10,gaps:gp})})();
  const kindChart=!KN?null:steps?steps.kind:(()=>{const kb=new Map();for(const m of q.minsM){if(!chans.includes(m.c)||!m.k)continue;const t=Math.floor(m.t/B)*B;let o=kb.get(t);if(!o)kb.set(t,o={});for(const x in m.k)o[x]=cnt(o,x)+m.k[x]}
    const kt=[...kb.keys()].sort((a,b)=>a-b),kser=KIND_LINES.map(([keys,name,color])=>{const pts=[];let prev=null;
      for(const t of kt){const o=kb.get(t),n=ktot(o);if(prev!=null&&t-prev>B)pts.push([prev+B,null]);pts.push([t,n>=5?ksum(o,keys)/n*100:null]);prev=t}return {name,color,pts}});
    return lineSpec(kser,{pct:true,yFloor:10,h:170,gaps:gp})})();
  const R=longRows(),part=partData(q);
  window.dispatchEvent(new CustomEvent('legacy:chat',{detail:{
    all,ch:all?null:chHead(selChat),
    list:liveFirst(shown()).map(x=>({...who(x),live:!!(info[x]&&info[x].live)})),
    n:N,moods:MOODS.map(([k,l])=>({key:k,label:l,share:N?agg.moods[k]/N:null})),
    kinds:KN?{n:KN,react:ksum(KA,REACT)/KN,wave:share(KA,'va'),inter:ksum(KA,INTER)/KN,ad:share(KA,'ad'),co:share(KA,'co'),cm:share(KA,'cm'),
      parts:KINDS.map(([k,l,d,col])=>({key:k,label:l,desc:d,color:col,share:share(KA,k)}))}:null,
    kindRows,moodRows,
    emotes:top(emotes,15).map(([k,v])=>({k,v,share:vn?v/vn:null})),
    words:top(words,20).map(([k,v])=>({k,v})),
    moodChart,kindChart,talkDepuis:T.label,wordsDepuis:V.label,
    partDepuis:R?sinceLabel(colFirst(R.rows.filter(r=>shown().includes(r.c)),'live_snaps')):undefined,
    part,...brandOf(q),mod:modData(q)}})); // participation, pub déclarée, modération : venus de la Vue d'ensemble (2.x)
}

/* ---------- onglet Clip ---------- */
/* ---------- Clip sur la période (2.21.0) ---------- */
// Moments de la période : les minutes gardées, plus les 3 plus forts de chaque chaîne et de chaque jour (daily_moments) pour le reste.
// Un moment (chaîne, minute) n'est pris qu'une fois ; le classement et l'écart de 10 min restent ceux de moments().
// since : undefined tant que la base n'est pas lue (le bloc garde l'étiquette des minutes).
function periodMoments(q,chans,limit){
  const R=period==='today'?null:sumRows('daily_moments','c,t,d,m,base,g,kt,va,r,h,n,q,e',{order:'d.asc,c.asc,t.asc'});
  if(!R||!R.first)return {list:moments(q.minsM,chans,limit)};
  const S=new Set(chans),M=new Map();
  for(const r of R.rows)if(S.has(r.c))M.set(r.c+'|'+r.t,{c:r.c,t:+r.t,m:r.m,g:r.g,r:r.r,h:r.h,n:r.n,q:r.q,k:{va:r.va,autres:r.kt-r.va},e:r.e?[[r.e]]:[],score:r.m/Math.max(+r.base,1)});
  for(const p of moments(q.minsM,chans,limit*4))if(!M.has(p.c+'|'+p.t))M.set(p.c+'|'+p.t,p);
  const list=[];for(const o of [...M.values()].sort((a,b)=>b.score-a.score)){if(list.every(s=>s.c!==o.c||Math.abs(s.t-o.t)>=10*MIN))list.push(o);if(list.length>=limit)break}
  const m=firstMin();
  return {list,since:sinceLabel(isFinite(m)&&dayKey(m)<R.first?dayKey(m):R.first)}}
// Moments à clipper et clips, sortis des onglets Chat et Par chaîne (événement « legacy:clip »).
function renderClip(q){
  const all=selClip==='*'||!cfg.chans.includes(selClip),chans=all?shown():[selClip];$('t-clip').innerHTML='';
  const M=periodMoments(q,chans,all?12:10);
  window.dispatchEvent(new CustomEvent('legacy:clip',{detail:{
    all,ch:all?null:chHead(selClip),
    list:liveFirst(shown()).map(x=>({...who(x),live:!!(info[x]&&info[x].live)})),
    moments:momentsData(M.list),momentsSince:M.since,clips:clipsData(q,chans)}}));
}

/* ---------- onglet Carte ---------- */
function communities(nodes,edges){
  const lab=new Map(nodes.map((n,i)=>[n.id,i])),adj=new Map(nodes.map(n=>[n.id,[]]));
  for(const e of edges){adj.get(e.a).push([e.b,e.j]);adj.get(e.b).push([e.a,e.j])}
  for(let it=0;it<20;it++){let ch=false;
    for(const n of nodes){const w=new Map();for(const [o,j] of adj.get(n.id))w.set(lab.get(o),(w.get(lab.get(o))||0)+j);
      if(!w.size)continue;let best=lab.get(n.id),bw=w.get(best)||0;for(const [l,v] of w)if(v>bw+1e-9||(Math.abs(v-bw)<1e-9&&l<best)){best=l;bw=v}
      if(best!==lab.get(n.id)){lab.set(n.id,best);ch=true}}
    if(!ch)break}
  return lab;
}
// Disposition pensée pour être la plus lisible possible :
// 1. chaque groupe reçoit un secteur autour du logo, à la mesure de sa taille, et les groupes qui partagent le plus de
//    viewers sont mis côte à côte (leurs liens restent courts) ;
// 2. les ronds se repoussent en comptant la place de leur nom ; les liens forts sont plus courts que les faibles ; chaque
//    groupe reste serré, avec de l'air entre les groupes ; toute la surface du cadre sert, en largeur comme en hauteur,
//    sans toucher le logo, le bandeau « RADAR » ni les boutons ;
// 3. on échange deux chaînes d'un même groupe tant que ça diminue le nombre de liens qui se croisent (puis leur longueur) ;
// 4. le tout est fait à partir de 4 départs différents, et on garde la disposition la mieux notée (croisements, groupes mélangés).
// Sur une vraie carte de 53 chaînes : 84 % des voisins proches d'une chaîne sont de son groupe (59 % avant ce réglage) et
// 171 croisements au lieu de 213, sans nom masqué ; environ 200 ms de calcul, faits une seule fois.
// Le calcul est entièrement déterminé par les données : mêmes chaînes et mêmes liens, même dessin. Liens changés : léger
// réajustement à partir des places précédentes. Calcul complet pour une chaîne nouvelle ou avec le bouton « Réorganiser ».
// Places gardées en fraction du cadre (mapPos), pour suivre un changement de largeur.
// Chaque vue de la carte (toutes les chaînes, groupes, sélection) garde sa propre disposition (mapLayouts[vue]).
let mapRelayout=false;const mapLayouts={};
// Rayon de la planète Twitch au centre de la carte (zoom 1, plus petite sur téléphone) ; mapLogo : place gardée libre
// autour d'elle (diamètre), pour la disposition comme pour le dessin.
// 2.1.2 (D9-16, DESIGN.md §6) : planète Twitch agrandie (28/38 → 34/48 px) et sans halo ni liseré ; la place gardée autour
// d'elle passe de 1,75 à 1,45 fois son diamètre (le halo de 2,1 rayons n'est plus là), soit presque la même place qu'avant.
const mapTwR=W=>W<600?34:48,mapLogo=W=>2*mapTwR(W)*1.45;
function layoutMap(nodes,edges,gl,R,LW,W,H,full,view){
  const st=mapLayouts[view]||(mapLayouts[view]={pos:new Map(),key:''}),mapPos=st.pos;
  const n=nodes.length,ids=nodes.map(nd=>nd.id),idx=new Map(ids.map((c,i)=>[c,i]));
  const key=ids.join(',')+'|'+edges.map(e=>e.a+'>'+e.b).sort().join(',')+'|'+(W/H).toFixed(1); // cadre de proportions différentes : réajusté
  const fresh=full||ids.some(c=>!mapPos.has(c));
  if(!fresh&&key===st.key)return ids.map(c=>({x:mapPos.get(c).x*W,y:mapPos.get(c).y*H}));
  st.key=key;
  const mj=maxOf(edges,e=>e.j)||1,E=edges.map(e=>({i:idx.get(e.a),j:idx.get(e.b),w:e.j/mj}));
  const grp=new Int32Array(n);gl.forEach((m,g)=>m.forEach(nd=>{grp[idx.get(nd.id)]=g}));
  const big=Uint8Array.from(ids,(c,i)=>gl[grp[i]].length>1?1:0); // chaîne d'un vrai groupe (pas isolée)
  const lw=LW.map(w=>Math.min(w,130)),rho=R.map((r,i)=>r+8+.42*lw[i]); // place d'un rond avec son nom
  const CX=W/2,CY=H/2,s=Math.sqrt(W*H*.45/n),LOGO=mapLogo(W),btnH=Object.keys(cfg.mapPins||{}).length?230:194;
  const K={rep:.3,cut:2.5,sep:2.8,sepK:1,coh:.5,grav:.03,spr:.4,sprW:1.2,l0:.5,l1:.9,starts:4}; // réglages choisis en comparant plusieurs variantes sur une vraie carte de 53 chaînes
  const ideal=E.map(e=>Math.max(rho[e.i]+rho[e.j]+6,s*(K.l0+K.l1*(1-e.w)))); // longueur visée d'un lien : plus court s'il est fort
  const lo=R.map((r,i)=>r+10+.35*lw[i]),top=R.map(r=>(W<600?60:36)+r),bot=R.map(r=>H-r-14); // en haut : sous le bandeau « CARTE » (sur deux lignes sur téléphone)
  const nbW=ids.map(()=>[]);E.forEach(e=>{nbW[e.i].push([e.j,e.w]);nbW[e.j].push([e.i,e.w])});
  // Places de départ : un secteur par groupe autour du logo, à la mesure de sa taille. L'ordre des groupes autour du
  // centre est celui qui rapproche le plus les groupes qui partagent des viewers (toutes les possibilités essayées
  // jusqu'à 8 groupes). Les chaînes isolées partent à côté de la chaîne avec qui elles partagent le plus.
  const bigG=gl.map((m,g)=>g).filter(g=>gl[g].length>1),area=gl.map(m=>m.reduce((t,nd)=>t+rho[idx.get(nd.id)]**2,0));
  const link=gl.map(()=>new Float64Array(gl.length));for(const e of E){const a=grp[e.i],b=grp[e.j];if(a!==b){link[a][b]+=e.w;link[b][a]+=e.w}}
  const angles=order=>{const tot=order.reduce((t,g)=>t+area[g],0)||1,A={};let a=0;for(const g of order){A[g]=a+Math.PI*area[g]/tot;a+=2*Math.PI*area[g]/tot}return A};
  const orderCost=order=>{const A=angles(order);let c=0;for(const g of order)for(const h of order)if(g<h&&link[g][h]){let d=Math.abs(A[g]-A[h]);d=Math.min(d,2*Math.PI-d);c+=link[g][h]*d}return c};
  let bestOrder=bigG.slice();
  if(bigG.length>2&&bigG.length<=8){let bc=Infinity;const rest=bigG.slice(1);
    const perm=(a,k)=>{if(k===a.length){const o=[bigG[0],...a],c=orderCost(o);if(c<bc-1e-9){bc=c;bestOrder=o}return}
      for(let i=k;i<a.length;i++){[a[k],a[i]]=[a[i],a[k]];perm(a,k+1);[a[k],a[i]]=[a[i],a[k]]}};perm(rest,0)}
  const initial=(a0,flip)=>{const order=flip&&bestOrder.length?[bestOrder[0],...bestOrder.slice(1).reverse()]:bestOrder,A=angles(order),P=new Array(n);
    for(const g of order){const am=a0+A[g],ax=order.length>1?CX+Math.cos(am)*(W/2-40)*.55:CX,ay=order.length>1?CY+Math.sin(am)*(H/2-30)*.55:CY;
      gl[g].forEach((nd,k)=>{const r=Math.sqrt(k)*s*.55,t=k*2.39996+am;P[idx.get(nd.id)]={x:ax+Math.cos(t)*r,y:ay+Math.sin(t)*r}})}
    let ring=0;const solo=ids.map((c,i)=>i).filter(i=>!big[i]).sort((a,b)=>nbW[b].length-nbW[a].length);
    for(const i of solo){const near=nbW[i].filter(([j])=>P[j]).sort((a,b)=>b[1]-a[1])[0];
      if(near){const q=P[near[0]],dx=q.x-CX,dy=q.y-CY,d=Math.hypot(dx,dy)||1;P[i]={x:q.x+dx/d*s*.7+(ring%2?8:-8),y:q.y+dy/d*s*.7};ring++}
      else{const t=a0+(ring++)*2.39996;P[i]={x:CX+Math.cos(t)*(W/2-60),y:CY+Math.sin(t)*(H/2-40)}}}
    return P};
  let P=fresh?null:ids.map(c=>({x:mapPos.get(c).x*W,y:mapPos.get(c).y*H}));
  const relax=(iters,T0)=>{
    for(let it=0;it<iters;it++){const T=T0*(1-it/iters)+.3,Dx=new Float64Array(n),Dy=new Float64Array(n);
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let dx=P[i].x-P[j].x,dy=P[i].y-P[j].y,d=Math.hypot(dx,dy);if(d<.01){dx=.01*(i-j);dy=.01;d=Math.hypot(dx,dy)}
        const m=rho[i]+rho[j]+6;let f=d<s*K.cut?s*s*K.rep/d:0; // répulsion entre voisins proches : les ronds se répartissent
        if(big[i]&&big[j]&&grp[i]!==grp[j]&&d<s*K.sep)f+=(s*K.sep-d)*K.sepK; // deux groupes différents : de l'air entre eux
        if(d<m)f+=(m-d)*2;                                 // ronds et noms qui se chevauchent : forte poussée
        Dx[i]+=dx/d*f;Dy[i]+=dy/d*f;Dx[j]-=dx/d*f;Dy[j]-=dy/d*f}
      for(let k=0;k<E.length;k++){const e=E[k],dx=P[e.j].x-P[e.i].x,dy=P[e.j].y-P[e.i].y,d=Math.hypot(dx,dy)||.01,f=(d-ideal[k])*(K.spr+K.sprW*e.w);
        Dx[e.i]+=dx/d*f;Dy[e.i]+=dy/d*f;Dx[e.j]-=dx/d*f;Dy[e.j]-=dy/d*f}
      const gx=new Float64Array(gl.length),gy=new Float64Array(gl.length);
      for(let i=0;i<n;i++){gx[grp[i]]+=P[i].x/gl[grp[i]].length;gy[grp[i]]+=P[i].y/gl[grp[i]].length}
      for(let i=0;i<n;i++){const p=P[i];
        if(big[i]){Dx[i]+=(gx[grp[i]]-p.x)*K.coh;Dy[i]+=(gy[grp[i]]-p.y)*K.coh} // le groupe reste groupé
        Dx[i]+=(CX-p.x)*K.grav;Dy[i]+=(CY-p.y)*K.grav; // rappel vers le centre : pas de chaînes collées aux bords
        if(p.x<lo[i])Dx[i]+=(lo[i]-p.x)*3;if(p.x>W-lo[i])Dx[i]-=(p.x-W+lo[i])*3; // bords du cadre
        if(p.y<top[i])Dy[i]+=(top[i]-p.y)*3;if(p.y>bot[i])Dy[i]-=(p.y-bot[i])*3;
        const lx=p.x-CX,ly=p.y-CY,ld=Math.hypot(lx,ly)||.01,lm=R[i]+LOGO/2+14;if(ld<lm){Dx[i]+=lx/ld*(lm-ld)*3;Dy[i]+=ly/ld*(lm-ld)*3} // logo
        if(p.x>W-56-R[i]&&p.y<btnH+R[i])Dy[i]+=(btnH+R[i]-p.y)*2} // boutons + − ⤢
      for(let i=0;i<n;i++){const d=Math.hypot(Dx[i],Dy[i]);if(d>0){const k=Math.min(d,T)/d;P[i].x+=Dx[i]*k;P[i].y+=Dy[i]*k}}}
    for(let i=0;i<n;i++){P[i].x=Math.max(R[i]+6,Math.min(W-R[i]-6,P[i].x));P[i].y=Math.max(top[i]-6,Math.min(bot[i],P[i].y))}};
  const ccw=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const crosses=(k,l)=>{const a=E[k],b=E[l];if(a.i===b.i||a.i===b.j||a.j===b.i||a.j===b.j)return false;
    const p=P[a.i],q=P[a.j],r=P[b.i],t=P[b.j];return ccw(p,q,r)*ccw(p,q,t)<0&&ccw(r,t,p)*ccw(r,t,q)<0};
  const inc=ids.map(()=>[]);E.forEach((e,k)=>{inc[e.i].push(k);inc[e.j].push(k)});
  // Note d'une disposition (plus bas = mieux) : liens qui se croisent, plus chaque chaîne d'un groupe dont un des 3 voisins
  // les plus proches est d'un autre groupe (c'est ce qui donne l'impression de groupes mélangés).
  const score=()=>{let c=0;for(let k=0;k<E.length;k++)for(let l=k+1;l<E.length;l++)if(crosses(k,l))c++;
    let mix=0;for(let i=0;i<n;i++){if(!big[i])continue;const d=[];for(let j=0;j<n;j++)if(j!==i)d.push([Math.hypot(P[i].x-P[j].x,P[i].y-P[j].y),j]);
      d.sort((a,b)=>a[0]-b[0]);for(let q=0;q<3&&q<d.length;q++)if(grp[d[q][1]]!==grp[i])mix++}
    return c+3*mix};
  // moins de croisements : échanger deux chaînes d'un même groupe si ça en enlève (ou, à égalité, raccourcit leurs liens)
  const swaps=()=>{const cost=(i,j)=>{let c=0,len=0;for(const k of new Set([...inc[i],...inc[j]])){for(let l=0;l<E.length;l++)if(l!==k&&crosses(k,l))c++;
      len+=Math.hypot(P[E[k].i].x-P[E[k].j].x,P[E[k].i].y-P[E[k].j].y)*(.5+E[k].w)}return c*1e4+len};
    for(let pass=0;pass<3;pass++){let better=false;
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(grp[i]!==grp[j]||!inc[i].length&&!inc[j].length)continue;
        const before=cost(i,j);[P[i],P[j]]=[P[j],P[i]];if(cost(i,j)<before-1)better=true;else [P[i],P[j]]=[P[j],P[i]]}
      if(!better)break}};
  if(fresh){ // plusieurs départs (groupes tournés d'un quart de tour, ordre inversé) : on garde la disposition la mieux notée
    let best=null,bs=Infinity;
    for(let v=0;v<K.starts;v++){P=initial(-Math.PI/2+(v>>1)*Math.PI/2,v%2===1);relax(500,s*.6);swaps();relax(150,s*.12);
      const sc=score();if(sc<bs){bs=sc;best=P}}
    P=best}
  else relax(60,s*.08);
  // Remplir le cadre : les forces donnent un nuage rond et serré au milieu ; on l'agrandit depuis le centre jusqu'aux bords
  // (ronds et noms compris), au plus 2 fois, et pas plus de 35 % de plus dans un sens que dans l'autre (la forme reste).
  let sx=2,sy=2;
  for(let i=0;i<n;i++){const dx=P[i].x-CX,dy=P[i].y-CY;
    if(Math.abs(dx)>1)sx=Math.min(sx,((dx>0?W-lo[i]-10:lo[i]+10)-CX)/dx);
    if(Math.abs(dy)>1)sy=Math.min(sy,((dy>0?bot[i]-4:top[i]+4)-CY)/dy)}
  sx=Math.max(sx,1);sy=Math.max(sy,1);const sm=Math.min(sx,sy)*1.35;sx=Math.min(sx,sm);sy=Math.min(sy,sm);
  if(sx>1.02||sy>1.02)for(let i=0;i<n;i++){const p=P[i];p.x=CX+(p.x-CX)*sx;p.y=CY+(p.y-CY)*sy;
    if(p.x>W-56-R[i]&&p.y<btnH+R[i])p.y=btnH+R[i]} // pas sous les boutons + − ⤢
  ids.forEach((c,i)=>mapPos.set(c,{x:P[i].x/W,y:P[i].y/H}));
  return P.map(p=>({x:p.x,y:p.y}));
}
// Vue de la carte (zoom, déplacement, chaîne ou groupe mis en avant). Gardée quand la page se redessine toute seule :
// le rafraîchissement automatique ne remet pas la carte à zéro sous les yeux de quelqu'un qui l'explore.
// rot : rotation autour du centre du radar (radians). grp : numéro du groupe mis en avant dans le dessin en cours ;
// grpId : une chaîne de ce groupe, qui sert à le retrouver après un rafraîchissement (les numéros peuvent changer d'ordre).
const mapView={k:1,tx:0,ty:0,rot:0,q:[1,0,0,0],w:0,sel:null,grp:null,grpId:null,touched:0,pair:null}; // pair (2.3.0) : les deux chaînes du fait marquant choisi
// Mouvement des planètes, gardé quand la carte se redessine (rien ne saute à un rafraîchissement) :
// mapAng : angle parcouru par chaque système (ou chaîne seule) autour de la planète Twitch, chacun à sa vitesse ;
// mapKep : où en est chaque planète sur son ellipse (anomalie moyenne, en radians) ; mapRing : planètes de chaque anneau
// (si elles changent, elles sont de nouveau espacées régulièrement) ; mapOff : petit écart d'une chaîne à sa place quand
// deux se croisent ; mapSysOff : écart d'un système entier quand deux systèmes se croisent.
const mapAng=new Map(),mapKep=new Map(),mapRing=new Map(),mapOff=new Map(),mapSysOff=new Map();
let radarRaf=0; // animation du balayage radar (une seule à la fois, arrêtée hors de l'onglet Carte)
const mapSeenEv=new Set(); // abonnements, bits et raids déjà montrés sur la carte (chacun une seule fois)
const mapSeenPass=new Set(); // passages en direct d'un chat à l'autre déjà montrés (viewer|de|vers|jour)
let mapViewChecked=false; // la vue « Ma sélection » est vérifiée une fois à l'ouverture (voir renderMap)
let mapGlobeOn=false;delete cfg.mapGlobe;delete cfg.mapPause;delete cfg.mapLive;/* ancien réglage « En live », coupé par défaut : oublié, le direct est la règle */ // la pause non plus n'est pas gardée : une carte qui rouvre figée sans le dire paraît cassée (critique du 25/11/2026)
// mode Globe (glisser = tourner l'univers en 3D) : gardé tant que la page reste ouverte, jamais d'une visite à l'autre (l'ancien réglage enregistré est oublié)
const mapPassLog=[]; // les 5 derniers passages vus sur la carte (gardés quand la carte se redessine), affichés dans le menu
let mapIntroKey='',mapIntroAt=-1e9; // filtres du dernier tracé des liens à l'apparition (vidé à l'ouverture de l'onglet Carte), et son heure
// Dessin de la Carte (2.15.0, design/oads/REFERENCE-VISUELLE-C.md §4 octies) : ciel de nuit dans les deux thèmes (SUIVI.md D24-3), donc
// des couleurs fixes, posées sur ce ciel. lien : trait au repos ; vif : ce qui est mis en avant ; bord : liseré sombre des traits et des flèches.
const MAP_CIEL={lien:'#bc9eff',bord:'#180c4e',vif:'#c08cff',neutre:'#f3ecff',plaque:'#b678ff',onde:'#e9dcff',or:'#ffd04a',orbite:'rgba(190,160,255,.26)'};
// Vue Groupes : une couleur par groupe, les huit plus gros ; au-delà, un gris violet commun
const MAP_TEINTES=['#8b37f5','#f0a400','#ef3f86','#2f7df0','#12a67c','#ef6a2a','#b0568f','#5f6fd8'],MAP_AUTRE='#8f82bd';
// ✦ devant le nom d'une étoile (chaîne au centre de son système), dans un carré de 16
const MAP_ETOILE='M8 .8 9.9 6.1 15.2 8 9.9 9.9 8 15.2 6.1 9.9.8 8 6.1 6.1Z';
// Menu de la carte : ouvert d'office sur ordinateur, fermé sur téléphone (il passe alors par-dessus la carte) ; choix gardé
// Ma Constellation (2.2.0) : chaînes choisies encore suivies, sans doublon, 3 au plus (celles qui ne sont plus suivies sont ignorées)
const starsOk=l=>[...new Set(l)].filter(c=>cfg.chans.includes(c)).slice(0,3),mapStarsList=()=>starsOk(cfg.mapStars||[]);
let mapStarsHook=null; // posé par le moteur de la carte en place : relit les chaînes choisies et redessine
const mapSideOpen=()=>cfg.mapSide==null?(window.innerWidth||1200)>760:!!cfg.mapSide;
// Actions du menu de la carte (React, app/src/components/map/) : menu replié, vue, filtres, chaînes cochées, disposition
function mapAction(a,v,on){
  if(a==='side'){cfg.mapSide=!mapSideOpen();saveCfg();render();return}
  if(a==='game'){cfg.mapGame=v;saveCfg();mapView.sel=null;render();return} // jeu principal (« * » : tous)
  if(a==='view'){cfg.mapMode=v;saveCfg();mapView.sel=null;render();return}
  if(a==='live'){cfg.mapSleep=v!=='live';saveCfg();mapView.sel=null;render();return} // en direct seulement (défaut), ou hors ligne comprises
  if(a==='min'){cfg.mapMin=+v||0;saveCfg();mapView.sel=null;render();return} // audience minimale (viewers en direct ; 0 : aucune)
  if(a==='reset'){cfg.mapSleep=false;cfg.mapGame='*';cfg.mapMin=0;saveCfg();mapView.sel=null;render();return} // tous les filtres d'un coup
  // 2.2.0, Ma Constellation : 1 à 3 chaînes suivies, gardées d'une visite à l'autre ; un calque de surbrillance, pas un filtre :
  // la carte n'est pas redessinée, le moteur en place change seulement ce qu'il met en avant (mapStarsHook)
  if(a==='stars'){cfg.mapStars=starsOk([].concat(v||[]));saveCfg();if(mapStarsHook)mapStarsHook();return}
  if(a==='facts'){cfg.mapFacts=!!v;saveCfg();return} // 2.3.0 : bandeau des faits marquants déplié (défaut) ou replié ; rien à redessiner
  if(a==='pick'){const S=new Set(cfg.mapSel||[]);for(const c of [].concat(v))on?S.add(c):S.delete(c);cfg.mapSel=[...S];saveCfg();mapIntroKey='';render();return}
  if(a==='pins'){delete cfg.mapPins;saveCfg();mapView.touched=Date.now();render();return} // chaînes déplacées remises à leur place calculée
  if(a==='relayout'){delete cfg.mapPins;saveCfg();mapRelayout=true;[mapAng,mapKep,mapRing,mapOff,mapSysOff].forEach(m=>m.clear());/* orbites reprises au début */Object.assign(mapView,{k:1,tx:0,ty:0,rot:0,q:[1,0,0,0]});mapIntroKey='';mapView.touched=Date.now();render();return} // tout recalculé, vue d'ensemble, liens retracés
}
let measureCtx=null;
function textWidth(s,weight=500,family=getComputedStyle(document.body).fontFamily,size=12){const c=measureCtx||(measureCtx=document.createElement('canvas').getContext('2d'));
  c.font=`${weight} ${size}px ${family}`;return c.measureText(s).width}
// ---------- Planètes des chaînes ----------
// La planète d'une chaîne, pour un rayon 1 (placée et mise à l'échelle par le moteur à chaque image) : une figurine d'argile à sa
// couleur, sa photo imprimée dessus, l'anneau d'or des trois plus fortes (window.figurines, playful/planete-carte.ts). L'image ne reçoit
// aucun clic : le rond .h les prend. Son adresse est posée par « figurine », dans renderMap, et changée seule quand l'état change.
function planetSvg(){const c=window.figurines?window.figurines.cote:3.1;return `<g class="pl"><image class="pn-img" x="${-c/2}" y="${-c/2}" width="${c}" height="${c}"/></g>`}
function renderMap(q){
  lastMap=Date.now();hideTip();cancelAnimationFrame(radarRaf);radarRaf=0;$('t-map').innerHTML='';
  // Règle des deux temps (26/11/2026). La planète dit le présent : par défaut seulement les chaînes en direct, taille =
  // viewers en direct. Les liens et les groupes disent la relation : viewers actifs communs, sur tout le détail disponible
  // (q = Q(true), sans période). Vues : « Toutes les chaînes » (liens d'une seule couleur) ; « Groupes » (chaînes d'au moins
  // 5 viewers actifs, une couleur par groupe détecté) ; « Ma sélection » (les chaînes cochées).
  // la vue choisie est gardée d'une visite à l'autre ; mais « Ma sélection » sans au moins 2 chaînes encore suivies ouvrait une carte
  // vide (critique du 25/11/2026) : à l'ouverture, on revient alors à « Toutes ». Un clic volontaire sur « Ma sélection » n'est pas touché.
  if(!mapViewChecked){mapViewChecked=true;if(cfg.mapMode==='sel'&&(cfg.mapSel||[]).filter(c=>cfg.chans.includes(c)).length<2){cfg.mapMode='all';saveCfg()}}
  const view=['all','groups','sel'].includes(cfg.mapMode)?cfg.mapMode:'all',grouped=view==='groups',picked=new Set(cfg.mapSel||[]);
  // Les chaînes hors ligne ne sont montrées que sur demande (cfg.mapSleep), en petites planètes endormies
  const showOff=!!cfg.mapSleep,isLive=c=>!!(info[c]&&info[c].live),liveV=c=>isLive(c)?Math.max(0,+info[c].v||0):0,vis=c=>showOff||isLive(c);
  const by=usersBy(q.pres,p=>p.c),pool=view==='sel'?cfg.chans.filter(c=>picked.has(c)):shown();
  // ce que la carte peut montrer : en direct (même sans viewer actif relevé, hors vue Groupes) ou avec assez de viewers actifs
  const has=c=>grouped?!!by.get(c)&&by.get(c).size>=5:isLive(c)||!!by.get(c);
  for(const c of cfg.chans)if(isLive(c)&&!by.has(c))by.set(c,new Set());
  const base=pool.filter(has),activeAll0=base.filter(vis);
  // Filtre « Audience minimale » : seuil sur les viewers en direct. On ne propose que les seuils qui laissent au moins 3 chaînes
  // (une carte en demande 3) et qui en écartent vraiment ; le seuil choisi reste affiché même s'il ne convient plus, pour pouvoir le quitter.
  const minSel=[50,200,1000].includes(cfg.mapMin)?cfg.mapMin:0,minN=t=>activeAll0.filter(c=>liveV(c)>=t).length;
  const minsPanel=[50,200,1000].filter(t=>t===minSel||(minN(t)>=3&&minN(t)<activeAll0.length));
  const activeAll=activeAll0.filter(c=>liveV(c)>=minSel);
  // Filtre « Jeu en cours » : le jeu du live en ce moment (une chaîne hors ligne n'en a pas). On propose les 8 jeux les plus
  // présents parmi les chaînes affichées ; un jeu que plus personne ne joue revient à « Tous » sans effacer le choix.
  const gameOf=c=>isLive(c)?info[c].g:null;
  const gameN=new Map();for(const c of activeAll){const g=gameOf(c);if(g)gameN.set(g,(gameN.get(g)||0)+1)}
  const gamesTop=[...gameN].sort((a,b)=>b[1]-a[1]).slice(0,8),gameSel=gameN.has(cfg.mapGame)?cfg.mapGame:'*';
  const gamesPanel=gameN.size>1?[{key:'*',label:'Tous',count:activeAll.length,on:gameSel==='*'},...(gamesTop.some(([g])=>g===gameSel)||gameSel==='*'?gamesTop:[...gamesTop,[gameSel,gameN.get(gameSel)]]).map(([g,n])=>({key:g,label:g,count:n,on:g===gameSel}))]:null;
  const passes=c=>liveV(c)>=minSel&&(gameSel==='*'||gameOf(c)===gameSel);
  const active=activeAll.filter(passes),liveN=base.filter(c=>passes(c)&&isLive(c)).length;
  const nodes=active.map(c=>({id:c,size:by.get(c).size}));
  const since=q.t0?new Date(q.t0).toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'Europe/Paris'}):'';
  // ---------- menu de gauche (React) : vue, chaînes cochées, recherche, groupes ----------
  const panel={open:mapSideOpen(),view,status:{game:gameSel==='*'?'':gameSel,gameOf},picked:picked.size,live:{on:!showOff,count:liveN,total:base.filter(passes).length},since,wake:false,
    mins:minsPanel.length?[{key:'0',label:'Toutes',count:activeAll0.length,on:minSel===0},...minsPanel.map(t=>({key:String(t),label:t+'+',count:minN(t),on:t===minSel}))]:null,
    games:gamesPanel,
    pick:view==='sel'?[...cfg.chans].sort((a,b)=>a.localeCompare(b)).map(c=>({...who(c),langs:langsOf(c),n:by.get(c)?by.get(c).size:0,on:picked.has(c)})):null,
    pins:Object.keys(cfg.mapPins||{}).length,empty:'',find:[],places:[],groups:null,solo:[],mount:null,
    // Ma Constellation (2.2.0) : chaînes choisies, chaînes suivies (recherche), et jour de début des liens (fenêtre des recommandations)
    stars:mapStarsList(),chans:[...cfg.chans].sort((a,b)=>a.localeCompare(b)).map(who),sinceDay:q.t0?dayKey(q.t0):'',
    facts:cfg.mapFacts!==false}; // 2.3.0 : bandeau des faits marquants déplié
  const send=()=>window.dispatchEvent(new CustomEvent('legacy:map',{detail:panel}));
  // pas assez de chaînes : dire pourquoi (sélection vide, filtres trop serrés, personne en direct ou pas encore de données)
  const need=view==='sel'?2:3;
  if(nodes.length<need){const n=nodes.length;
    if(view==='sel'&&picked.size<need)panel.empty='Coche au moins 2 chaînes pour les voir seules sur la carte. Tu les retrouveras ici à chaque visite.';
    else if((gameSel!=='*'||minSel>0)&&activeAll0.length>=need)panel.empty=`Les filtres Jeu en cours et Audience minimale ne laissent que ${n} chaîne${n>1?'s':''} : il en faut au moins ${need} pour une carte. Élargis-les dans le Menu, ou réinitialise les filtres.`;
    else if(!showOff&&base.length>=need){panel.wake=true;panel.empty=(n?`Seulement ${n} chaîne${n>1?'s':''} en direct en ce moment`:"Aucune chaîne de cette vue n'est en direct en ce moment")+` : il en faut au moins ${need} pour une carte.`}
    else panel.empty=grouped?'Il faut au moins 3 chaînes avec 5 viewers actifs ou plus. Le plus parlant : suivre 20 à 50 chaînes (onglet Par jeu → « Suivre le top 20 ») et laisser tourner plusieurs soirées.'
      :`Il faut au moins ${need} chaînes en direct ou avec un viewer actif relevé.`;
    send();return}
  const all=[];for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const A=by.get(nodes[i].id),B=by.get(nodes[j].id),s=sharedCount(A,B);if(s>=2)all.push({a:nodes[i].id,b:nodes[j].id,n:s,j:s/(A.size+B.size-s)})}
  const perNode=view==='sel'?6:4; // liens gardés par chaîne : les plus forts (un peu plus quand on a choisi peu de chaînes)
  const keep=new Set();for(const nd of nodes)all.filter(e=>e.a===nd.id||e.b===nd.id).sort((x,y)=>y.j-x.j).slice(0,perNode).forEach(e=>keep.add(e));
  const edges=[...keep],lab=communities(nodes,edges);
  const groups=new Map();for(const nd of nodes){const l=lab.get(nd.id);if(!groups.has(l))groups.set(l,[]);groups.get(l).push(nd)}
  const gl=[...groups.values()].map(m=>m.sort((a,b)=>b.size-a.size)).sort((a,b)=>b.reduce((s,x)=>s+x.size,0)-a.reduce((s,x)=>s+x.size,0));
  // hors de la vue Groupes, les groupes servent seulement à ranger la carte : une seule couleur pour les ronds et pour les liens
  const gcol=new Map(),gnum=new Map();gl.forEach((m,i)=>m.forEach(nd=>{gcol.set(nd.id,m.length>1&&i<8?MAP_TEINTES[i]:MAP_AUTRE);gnum.set(nd.id,m.length>1?i+1:0)}));
  // couleur d'un lien : celle du groupe quand ses deux chaînes en sont (vue Groupes), la même pour tous sinon
  const lcol=e=>grouped&&gnum.get(e.a)&&gnum.get(e.a)===gnum.get(e.b)?gcol.get(e.a):MAP_CIEL.lien;
  const n=nodes.length,ids=nodes.map(nd=>nd.id),idx=new Map(ids.map((c,i)=>[c,i]));
  const nb=ids.map(()=>new Set());for(const e of edges){nb[idx.get(e.a)].add(e.b);nb[idx.get(e.b)].add(e.a)} // voisins = liens tracés
  // passages mesurés sur la période (même règle que les migrations d'Audiences : quelqu'un écrit chez A, puis chez B moins de 3 h après)
  const pass=new Map();for(const f of flowsOf(q.pres,q.sw).flows)if(idx.has(f.a)&&idx.has(f.b))pass.set(f.a+'>'+f.b,f.n);
  const passN=(a,b)=>pass.get(a+'>'+b)||0;
  // sens dominant d'un trait (1 : de a vers b, −1 : de b vers a, 0 : aucun) : au moins 10 passages, dont 60 % dans un sens
  const EDIR=edges.map(e=>{const ab=passN(e.a,e.b),ba=passN(e.b,e.a),t=ab+ba;return t>=10&&Math.max(ab,ba)/t>=.6?(ab>ba?1:-1):0});
  if(!grouped){mapView.grp=null;mapView.grpId=null}
  else{ // le groupe mis en avant est celui qui contient toujours la même chaîne, quel que soit son nouveau numéro
    const g=mapView.grpId==null?-1:gl.findIndex(m=>m.length>1&&m.some(x=>x.id===mapView.grpId));
    mapView.grp=g<0?null:g;if(g<0)mapView.grpId=null}
  if(mapView.sel&&!idx.has(mapView.sel))mapView.sel=null;

  panel.find=[...ids].sort();
  // « Aller à » (menu de la Carte) : les chaînes de la carte, de la plus regardée à la moins regardée ; et : l'étoile d'un système
  const etoiles=new Set(gl.filter(m=>m.length>1).map(m=>m[0].id));
  panel.places=nodes.map(nd=>({...who(nd.id),v:liveV(nd.id),live:isLive(nd.id),et:etoiles.has(nd.id),n:nd.size})).sort((a,b)=>b.v-a.v||b.n-a.n);
  if(grouped){panel.groups=gl.map((m,i)=>m.length<2?null:{i,color:i<8?MAP_TEINTES[i]:MAP_AUTRE,members:m.map(nd=>who(nd.id)),viewers:new Set(m.flatMap(nd=>[...by.get(nd.id)])).size}).filter(Boolean);
    panel.solo=gl.filter(m=>m.length<2).flat().map(nd=>who(nd.id))}
  // ---------- la carte : dessinée par ce moteur dans les éléments fournis par React (els : stage, radar, box) ----------
  // React appelle mount(els) une fois la page en place ; le moteur lui renvoie ses commandes (api) et le prévient par
  // els.notify({info, pins, grp}) quand la chaîne choisie ou le groupe mis en avant changent.
  panel.mount=els=>{const notify=els.notify;let lastHidden=null;
  // ---------- positions de base (zoom 1), en pixels du cadre ----------
  // le cadre fait toute la place laissée par le menu, sur toute la hauteur de la fenêtre
  const {box,stage}=els,W=Math.max(box.clientWidth||900,300),H=Math.max(stage.clientHeight||600,360);
  // Taille d'une planète = viewers en direct (racine, par rapport à la chaîne la plus regardée de la carte) : de 16 à 68 px
  // de rayon (2.1.2, D9-16 : planètes agrandies, les plus grosses deux fois plus que le premier essai à 34 ; avant 2.1.2, de 12
  // à 26). Sur téléphone, rScale (0,7) garde le même rapport. Hors ligne : 11 px (avant 8,5), plus petite que toute
  // chaîne en direct, et éteinte (classe « asleep », voir draw). Seule la taille change : la disposition reste la même.
  // Carte très chargée : si les ronds prennent plus de 11,4 % du cadre, ils rapetissent d'autant (dens), chacun jamais sous sa taille
  // d'avant 2.1.2 (r1 : 12 à 26 px, 8,5 hors ligne) ; mesuré en démo à 100 chaînes : sans cette réduction, des planètes se
  // recouvraient et sortaient du cadre (avec un plancher dens ≥ 0,75, encore 11 à 20 recouvrements une fois le plafond à 68 px).
  const rScale=Math.max(Math.min(1,W/900),.7);
  const liveR=()=>{const mv=Math.max(1,...ids.map(liveV)),k=c=>Math.sqrt(liveV(c)/mv),r0=ids.map(c=>(isLive(c)?16+52*k(c):11)*rScale),
    r1=ids.map(c=>(isLive(c)?12+14*k(c):8.5)*rScale),dens=Math.min(1,Math.sqrt(.114*W*H/(r0.reduce((s,r)=>s+Math.PI*r*r,0)||1)));return r0.map((r,i)=>Math.max(r1[i],r*dens))};
  const R=liveR();
  // police des noms et unité de la page (--u), lues sur le cadre (.mapbox, playful.css) : les noms suivent la taille de la fenêtre
  const css=getComputedStyle(box),FS=parseFloat(css.fontSize)||13,U=parseFloat(css.lineHeight)||15,FAM=css.fontFamily;
  // un nom : pastille du groupe (vue Groupes), ✦ d'une étoile, puis le nom ; largeur du texte seul (LW)
  const LW=ids.map(c=>textWidth(c,800,FAM,FS)),NH=Math.max(24,1.65*U),NP=.62*U,NE=.82*U,NI=.3*U;
  const B=layoutMap(nodes,edges,gl,R,LW,W,H,mapRelayout,view);mapRelayout=false;
  const spread=(fixed=[])=>{for(let it=0;it<80;it++){let moved=false; // deux ronds ne se recouvrent jamais (fixed : ronds à ne pas bouger)
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(fixed[i]&&fixed[j])continue;const dx=B[j].x-B[i].x,dy=B[j].y-B[i].y,d=Math.hypot(dx,dy)||.01,m=R[i]+R[j]+16;
      if(d<m){const f=(m-d)/d,wi=fixed[i]?0:fixed[j]?1:.5,wj=1-wi;B[i].x-=dx*f*wi;B[i].y-=dy*f*wi;B[j].x+=dx*f*wj;B[j].y+=dy*f*wj;moved=true}}
    for(let i=0;i<n;i++){if(fixed[i])continue;const dx=B[i].x-W/2,dy=B[i].y-H/2,d=Math.hypot(dx,dy)||.01,m=R[i]+mapLogo(W)/2+10; // un rond ne touche pas la planète Twitch du centre
      if(d<m){B[i].x=W/2+dx/d*m;B[i].y=H/2+dy/d*m;moved=true}}
    if(!moved)break}};
  spread();
  // chaînes déplacées à la main (clic droit) : leur place est gardée dans ce navigateur, en fraction du cadre ;
  // les autres s'écartent si besoin, les chaînes déplacées ne bougent pas
  const pins=cfg.mapPins||{},fixed=ids.map(c=>!!pins[c]);
  if(fixed.some(Boolean)){ids.forEach((c,i)=>{if(pins[c])B[i]={x:pins[c].x*W,y:pins[c].y*H}});spread(fixed)}
  // ---------- systèmes planétaires ----------
  // Chaque groupe de chaînes qui partagent leurs viewers actifs devient un système solaire. Son étoile : la chaîne qui a le
  // plus de viewers actifs (l'origine de la communauté). Les autres sont ses planètes : elles tournent autour d'elle sur des
  // orbites, de la plus proche (la plus grande part de ses viewers actifs vue aussi chez l'étoile) à la plus lointaine.
  // Des anneaux (autant de planètes que la circonférence en laisse passer) donnent la place que prend le système.
  // Les planètes tournent sur des cercles (KE = 0) : la distance à l'étoile ne varie pas, c'est elle qui dit la part
  // partagée. Le tour dure d'autant moins que l'orbite est petite (durée ∝ rayon^1,5 : 4 min pour 60 px, loi de Képler)
  // et que l'étoile a de viewers actifs (sa masse, comparée aux autres étoiles de la carte), jamais moins de 90 s. La
  // régularité du partage d'un jour à l'autre (KI) n'allonge plus l'orbite : la fiche la dit en mots. Les chaînes sans
  // groupe restent seules. (KE, KW et kepE restent en place : une ellipse se remettrait en changeant KE.)
  // sysOf[i] : numéro du système de la chaîne i (−1 : seule) ; RR : demi-grand axe de son ellipse, TH : angle de
  // départ ; KE, KW, NM : allongement de l'ellipse, son orientation, vitesse angulaire moyenne (rad/s) ;
  // KI : irrégularité de la part partagée (0 stable, 1 très variable ; NaN : pas assez de jours pour la mesurer).
  const sysOf=new Int16Array(n).fill(-1),RR=new Float32Array(n),TH=new Float32Array(n),isStar=new Uint8Array(n),SYS=[];
  const KE=new Float32Array(n),KW=new Float32Array(n),NM=new Float32Array(n),KI=new Float32Array(n).fill(NaN);
  // empreinte d'un nom : sert à tirer l'orientation d'une ellipse, toujours la même pour une chaîne
  const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
  // viewers actifs de chaque chaîne, jour par jour (pour la régularité du partage)
  let dayU=null;const daily=()=>{if(dayU)return dayU;dayU=new Map();
    for(const p of q.pres){let m=dayU.get(p.c);if(!m)dayU.set(p.c,m=new Map());let s=m.get(p.d);if(!s)m.set(p.d,s=new Set());s.add(p.u)}return dayU};
  // irrégularité de la part des viewers actifs de la planète i qu'on voit aussi chez l'étoile s, d'un jour à l'autre :
  // écart type rapporté à la moyenne, sur les jours où la planète a au moins 5 viewers actifs (il en faut au moins 2)
  const irregular=(i,s)=>{const P=daily().get(ids[i]),S=daily().get(ids[s]),sh=[];if(!P)return NaN;
    for(const [d,u] of P){if(u.size<5)continue;const su=S&&S.get(d);sh.push(su?sharedCount(u,su)/u.size:0)}
    if(sh.length<2)return NaN;const mu=sh.reduce((a,b)=>a+b,0)/sh.length,sd=Math.sqrt(sh.reduce((a,b)=>a+(b-mu)**2,0)/sh.length);return mu>0?Math.min(1,sd/mu):1};
  const kepE=(M,e)=>{M=((M+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;let E=M+e*Math.sin(M);for(let k=0;k<5;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E}; // équation de Képler
  for(const m of gl){if(m.length<2)continue;
    const I=m.map(nd=>idx.get(nd.id)),s=I.reduce((a,b)=>by.get(ids[b]).size>by.get(ids[a]).size?b:a),A=by.get(ids[s]);
    const pl=I.filter(i=>i!==s).map(i=>({i,share:sharedCount(by.get(ids[i]),A)/by.get(ids[i]).size})).sort((a,b)=>b.share-a.share);
    const Rm=Math.max(...pl.map(p=>R[p.i]));let r=R[s]+14+Rm,k=0;const rings=[];
    while(k<pl.length){const cap=Math.max(1,Math.floor(2*Math.PI*r/(2*Rm+16)));rings.push({r,m:pl.slice(k,k+cap).map(p=>p.i)});k+=cap;r+=2*Rm+14}
    SYS.push({s,Rm,rings,share:new Map(pl.map(p=>[p.i,p.share]))});isStar[s]=1}
  // Trop de place au total pour le cadre : les anneaux se resserrent (les icônes gardent leur taille)
  const sysR=S=>S.rings[S.rings.length-1].r+S.Rm+8;
  const inSys=new Set(SYS.flatMap(S=>[S.s,...S.rings.flatMap(g=>g.m)]));
  const area=SYS.reduce((a,S)=>a+Math.PI*sysR(S)**2,0)+ids.reduce((a,c,i)=>a+(inSys.has(i)?0:Math.PI*(R[i]+10)**2),0);
  const squeeze=Math.min(1,Math.sqrt(.42*W*H/(area||1)));
  // masse d'une étoile = ses viewers actifs, comparés à la moyenne (géométrique) des étoiles de la carte ; la vitesse suit
  // la racine de la masse (Képler), bornée pour que les systèmes restent lisibles
  const mRef=SYS.length?Math.exp(SYS.reduce((a,S)=>a+Math.log(by.get(ids[S.s]).size),0)/SYS.length):1;
  // Chaque planète a sa propre distance (demi-grand axe), de la plus liée à l'étoile (au plus près) à la moins liée,
  // réparties dans la place que prenaient les anneaux (un peu plus large pour un système d'un seul anneau) : la plus proche
  // tourne plus vite (Képler). Deux voisines finissent par se doubler : elles s'écartent un peu en se croisant.
  SYS.forEach((S,si)=>{const s=S.s;sysOf[s]=si;const mf=Math.min(1.4,Math.max(.7,Math.sqrt(by.get(ids[s]).size/mRef))),gap=(2*S.Rm+14)*squeeze;
    S.rings.forEach(g=>{g.r=R[s]+(g.r-R[s])*squeeze});
    const pl=S.rings.flatMap(g=>g.m),N=pl.length,r0=S.rings[0].r,rL=S.rings[S.rings.length-1].r,span=S.rings.length>1?rL-r0:N>1?S.Rm*1.2*squeeze:0;
    // départ : la plus liée là où la disposition l'avait mise, les suivantes décalées de l'angle d'or (137,5°), pour que
    // deux planètes de distances voisines partent loin l'une de l'autre
    const a0=Math.atan2(B[pl[0]].y-B[s].y,B[pl[0]].x-B[s].x);let ext=0;
    pl.forEach((i,k)=>{const sh=j=>S.share.get(j)??0,rank=N>1?k/(N-1):0,shareMin=sh(pl[N-1]),shareMax=sh(pl[0]),shareRank=shareMax-shareMin>1e-6?(shareMax-sh(i))/(shareMax-shareMin):rank;
      // Le partage réel rapproche la planète de l'étoile ; le rang garde un espacement minimum lisible.
      const a=r0+span*(.6*rank+.4*shareRank);sysOf[i]=si;RR[i]=a;TH[i]=a0+k*2.39996;
      NM[i]=2*Math.PI/Math.max(90,240*Math.pow(a/60,1.5)/mf);
      KI[i]=irregular(i,s);KW[i]=hash(ids[i]+'~')/4294967296*2*Math.PI;
      // orbite circulaire : une ellipse faisait varier la distance à l'étoile d'un instant à l'autre, et c'est cette
      // distance qui dit la part partagée ; la régularité du partage (KI) est dite dans la fiche, plus dans la forme
      KE[i]=0;ext=Math.max(ext,a)});
    // planètes du système changées (ou nouvelles) : elles repartent de leurs places de départ (l'angle compte l'orientation
    // de l'ellipse, pour que ce soient leurs positions, et pas seulement leurs horloges, qui soient espacées) ; sinon elles
    // continuent là où elles en étaient
    const key=pl.map(i=>ids[i]).join(',');
    if(mapRing.get(ids[s])!==key||pl.some(i=>!mapKep.has(ids[i]))){mapRing.set(ids[s],key);pl.forEach(i=>mapKep.set(ids[i],TH[i]-KW[i]))}
    S.R=Math.max(sysR(S),ext+S.Rm+8)});
  // Les systèmes (et les chaînes seules) s'écartent les uns des autres, du logo et des bords ; ceux qu'on a placés à la
  // main (épinglés) ne bougent pas.
  {const bodies=[...SYS.map(S=>({i:S.s,R:S.R})),...ids.map((c,i)=>i).filter(i=>sysOf[i]<0).map(i=>({i,R:R[i]+10}))],LG=mapLogo(W)/2+10;
    for(let it=0;it<160;it++){let moved=false;
      for(let a=0;a<bodies.length;a++)for(let b=a+1;b<bodies.length;b++){const p=B[bodies[a].i],q=B[bodies[b].i],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.01,m=bodies[a].R+bodies[b].R+8;
        if(d<m){const fa=fixed[bodies[a].i],fb=fixed[bodies[b].i];if(fa&&fb)continue;const f=(m-d)/d*.5,wa=fa?0:fb?2:1,wb=fb?0:fa?2:1;p.x-=dx*f*wa;p.y-=dy*f*wa;q.x+=dx*f*wb;q.y+=dy*f*wb;moved=true}}
      for(const o of bodies){if(fixed[o.i])continue;const p=B[o.i],dx=p.x-W/2,dy=p.y-H/2,d=Math.hypot(dx,dy)||.01,m=o.R+LG;
        if(d<m){p.x=W/2+dx/d*m;p.y=H/2+dy/d*m;moved=true}
        // dans l'ellipse du cadre où il tient en tournant autour du logo (la carte tourne d'un bloc, voir home)
        const u=(p.x-W/2)/(W/2),v=(p.y-H/2)/(H/2),r=Math.hypot(u,v),mx=Math.max(.15,1-(o.R+12)/(Math.min(W,H)/2));if(r>mx){p.x=W/2+u*mx/r*W/2;p.y=H/2+v*mx/r*H/2;moved=true}}
      if(!moved)break}}
  if(mapView.w!==W){mapView.k=1;mapView.tx=0;mapView.ty=0;mapView.rot=0;mapView.q=[1,0,0,0];mapView.w=W;mapView.auto=true} // largeur changée : on repart de la vue d'ensemble (auto : 2.1.2, voir fitView)
  // Le logo Twitch est le centre de la carte (CX,CY dans la carte de base) : il suit le zoom et le déplacement, et toute la
  // carte tourne autour de lui. Il est à l'écran en logoAt() = (tx + k·CX, ty + k·CY) ; un point b de la carte est à
  // logoAt() + rotation(k·(b − centre)).
  const CX=W/2,CY=H/2;
  const rotV=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return {x:x*c-y*s,y:x*s+y*c}}; // un vecteur (déplacement), sans pivot
  const logoAt=()=>({x:mapView.tx+mapView.k*CX,y:mapView.ty+mapView.k*CY});
  const toScreen=b=>{const L=logoAt(),v=rotV(mapView.k*(b.x-CX),mapView.k*(b.y-CY),mapView.rot);return {x:L.x+v.x,y:L.y+v.y}};
  const toBase=p=>{const L=logoAt(),v=rotV(p.x-L.x,p.y-L.y,-mapView.rot);return {x:CX+v.x/mapView.k,y:CY+v.y/mapView.k}};
  // déplacement (tx,ty) qui met le point b de la carte à l'écran en (sx,sy), avec le zoom k et la rotation rot
  const txFor=(b,sx,sy,k,rot=mapView.rot)=>{const v=rotV(k*(b.x-CX),k*(b.y-CY),rot);return {tx:sx-v.x-k*CX,ty:sy-v.y-k*CY}};
  // Univers en 3D, centré sur la planète Twitch. Repère « normalisé » : x et y de −1 à 1 d'un bord du cadre à l'autre,
  // z vers soi (devant). Pour que les mouvements se lisent d'un coup d'œil, tout tourne dans UN seul plan, celui de la
  // galaxie, et dans le même sens (inverse des aiguilles d'une montre) : les systèmes (et chaînes seules) autour de
  // Twitch, les planètes autour de leur étoile. Ce plan est un peu incliné vers soi (TILT) : le bas de la carte est un peu
  // plus près (icônes un peu plus grandes), le haut un peu plus loin ; rien ne passe devant ni derrière Twitch, aucun
  // chemin n'en coupe un autre. Les systèmes sont rangés en ceintures autour de Twitch (voir lanes) : chaque ceinture
  // tourne d'un bloc, celles du centre plus vite que celles du bord (comme les étoiles d'une galaxie, voir omegaOf).
  // L'univers entier tourne ensuite comme on l'a tourné à la main (mapView.q, quaternion), puis il est vu en perspective
  // (PERS) : ce qui est devant est un peu plus grand et plus écarté du centre, ce qui est derrière plus petit et plus pâle.
  // off[i] : petit écart quand deux icônes se croisent ; sof[i] : écart d'un système entier (ou d'une chaîne seule) quand
  // deux systèmes se croisent. Pos(i) = où elle est vue dans la carte de base ;
  // DZ[i] = sa profondeur (−1 au fond, 1 devant) ; DP[i] = son grossissement de perspective.
  const qMul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
  const qNorm=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)},qConj=q=>[q[0],-q[1],-q[2],-q[3]];
  const qRot=(q,v)=>{const [w,x,y,z]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);
    return [v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
  const qSlerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(x=>-x);d=-d}
    if(d>.9995)return qNorm(a.map((x,i)=>x+(b[i]-x)*t));const th=Math.acos(d),s=Math.sin(th),wa=Math.sin((1-t)*th)/s,wb=Math.sin(t*th)/s;return a.map((x,i)=>x*wa+b[i]*wb)};
  if(!mapView.q)mapView.q=[1,0,0,0];
  const keep=(M,c)=>{let o=M.get(c);if(!o)M.set(c,o={x:0,y:0});return o};
  const off=ids.map(c=>keep(mapOff,c)),sof=ids.map(c=>keep(mapSysOff,c)); // modifiés sur place (Object.assign), jamais remplacés
  const DZ=new Float32Array(n),DP=new Float32Array(n).fill(1),PERS=.3;
  const planet=i=>sysOf[i]>=0&&!isStar[i],starOf=i=>SYS[sysOf[i]].s;
  // angle parcouru autour de Twitch par un système ou une chaîne seule (une nouvelle venue part de sa place)
  const angOf=i=>{const a=mapAng.get(ids[i]);return a==null?0:a};
  // Vitesse de rotation autour de Twitch, selon la distance r au centre (repère normalisé) : celle d'une galaxie dont la
  // vitesse en pixels par seconde monte vite au cœur puis reste presque la même jusqu'au bord ; un tour en 16 min à mi-chemin
  // du bord (r = 0,6), environ 8 min tout près du centre et 24 min au bord. Le cœur (RCORE) est large : les écarts de
  // vitesse restent doux, les systèmes se doublent lentement.
  const RCORE=.25,vfl=r=>r/Math.sqrt(r*r+RCORE*RCORE),omegaOf=r=>{r=Math.max(r,.05);return 2*Math.PI/960*(vfl(r)/r)/(vfl(.6)/.6)};
  // Plan de la galaxie : incliné de TILT autour de l'axe horizontal (le bas vient vers soi). Un point (u, v) du plan est en
  // (u, v·cos, v·sin) dans le repère normalisé.
  const TILT=16*Math.PI/180,cT=Math.cos(TILT),sT=Math.sin(TILT);
  // Place de départ, ramenée dans la plus grande ellipse du cadre où le système (ou la chaîne seule) tient en tournant
  // (un peu en retrait : vu de près, le bas du plan grossit un peu).
  const bodyR=i=>sysOf[i]>=0?SYS[sysOf[i]].R:R[i]+6;
  const home=i=>{const b=B[i];let u=(b.x-CX)/(W/2),v=(b.y-CY)/(H/2);const r=Math.hypot(u,v),m=Math.max(.15,(1-(bodyR(i)+6)/(Math.min(W,H)/2))*.93);
    if(r>m){u*=m/r;v*=m/r}return {u,v}};
  // point de son orbite en ce moment (repère normalisé, avant la rotation à la main) : sa place, tournée de son angle dans le plan
  const body3=i=>{const {u,v}=home(i),a=angOf(i),c=Math.cos(a),s=Math.sin(a),y=v*c+u*s;return [u*c-v*s,y*cT,y*sT]};
  // planète : sur son ellipse autour de son étoile (un foyer), dans le plan de la galaxie (en pixels, ramené au repère
  // normalisé). L'ellipse ne tourne pas avec le système autour de Twitch : comme dans le ciel, elle garde son orientation.
  const sat3=i=>{const s=starOf(i),P=pt3(s),e=KE[i],a=RR[i],E=kepE(mapKep.get(ids[i])||0,e);
    const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),cw=Math.cos(KW[i]),sw=Math.sin(KW[i]),X=(x*cw-y*sw)/(W/2),Y=(x*sw+y*cw)/(H/2);
    return [P[0]+X,P[1]+Y*cT,P[2]+Y*sT]};
  // Ceintures : on range les systèmes (et chaînes seules) selon leur distance à Twitch ; ceux dont les chemins se
  // recouvriraient (bandes de distance qui se chevauchent, taille du système comprise) forment une même ceinture, qui
  // tourne d'un bloc à la vitesse de sa distance moyenne : ils gardent leurs écarts et ne se rattrapent jamais. Deux
  // ceintures séparées tournent chacune à sa vitesse, sans jamais se toucher. Sur une carte chargée, tout peut former une
  // seule ceinture (rotation d'un bloc). laneW[i] : vitesse de la ceinture de i (rad/s).
  const BODY=ids.map((c,i)=>i).filter(i=>!planet(i)),laneW=new Float32Array(n);
  const lanes=()=>{const m2=Math.min(W,H)/2,L=BODY.map(i=>{const {u,v}=home(i),r=Math.hypot(u,v),hw=(bodyR(i)+6)*1.12/m2;return {i,r,lo:r-hw,hi:r+hw}}).sort((a,b)=>a.lo-b.lo);
    let cur=[],hi=-Infinity;const flush=()=>{if(!cur.length)return;const w=omegaOf(cur.reduce((t,x)=>t+x.r,0)/cur.length);cur.forEach(x=>{laneW[x.i]=w});cur=[]};
    for(const x of L){if(x.lo>hi)flush();cur.push(x);hi=Math.max(hi,x.hi)}flush()};
  lanes();
  // points calculés une fois par image (Pos est appelé très souvent) : pv change dès que le temps avance ou qu'une place change
  let pv=0,P3v=-1,drawnSig='';const P3=new Array(n); // drawnSig : l'état de la dernière image dessinée (voir la boucle : en pause, rien n'est repeint tant qu'il ne change pas)
  const pt3=i=>{if(P3v!==pv){P3v=pv;P3.fill(null)}return P3[i]||(P3[i]=planet(i)?sat3(i):body3(i))};
  // repère normalisé -> vu à l'écran (carte de base) : rotation à la main (q), puis perspective
  const ID=[1,0,0,0];
  const view3=(p,q=mapView.q)=>{const r=qRot(q,p),f=1/(1-PERS*r[2]);return {x:CX+r[0]*W/2*f,y:CY+r[1]*H/2*f,z:r[2],f}};
  // Les écarts (off : deux icônes qui se croisent ; sof : deux systèmes qui se croisent) sont mesurés en pixels sur la vue
  // « de face » (globe non tourné), puis posés dans le plan de la galaxie : ils font partie de l'univers. Quand on fait
  // tourner le globe ou la carte, seul le point de vue change : aucune planète ne bouge, les orbites continuent sans être
  // dérangées (des icônes peuvent alors se recouvrir à l'écran ou sortir du cadre, comme des objets vus sous un autre angle).
  const at3=i=>{const p=pt3(i),o=off[i],s=sof[planet(i)?starOf(i):i],x=(o.x+s.x)/(W/2),y=(o.y+s.y)/(H/2);return [p[0]+x,p[1]+y,p[2]+y*sT/cT]};
  const Pos=i=>{const p=view3(at3(i));DZ[i]=p.z;DP[i]=p.f;return {x:p.x,y:p.y}};
  // position vue de face : c'est là que les chaînes s'écartent les unes des autres, de Twitch et des bords du cadre
  const Can=i=>view3(at3(i),ID);
  // Inverse, pour le clic droit : la chaîne i (étoile ou seule) est posée au point t de la carte vue. On cherche le point
  // du plan de la galaxie, tourné comme on l'a tourné à la main, qui se voit en t (perspective comprise), puis sa place
  // de départ en défaisant l'angle qu'elle a parcouru autour de Twitch. Sa ceinture est recalculée.
  const place=(i,t)=>{const U=(t.x-CX)/(W/2),V=(t.y-CY)/(H/2),N=qRot(mapView.q,[0,-sT,cT]),nz=Math.abs(N[2])<.15?(N[2]<0?-.15:.15):N[2];
    const D=U*N[0]+V*N[1],f=1-PERS*D/nz,qx=U/f,qy=V/f,qz=-(qx*N[0]+qy*N[1])/nz,p=qRot(qConj(mapView.q),[qx,qy,qz]),pu=p[0],pv2=p[1]*cT+p[2]*sT,a=angOf(i),c=Math.cos(a),s=Math.sin(a);
    B[i]={x:CX+(pu*c+pv2*s)*W/2,y:CY+(-pu*s+pv2*c)*H/2};pins[ids[i]]=Object.assign(pins[ids[i]]||{},{f:1});lanes();pv++};

  // Au centre de l'univers, pivot de la rotation : la planète repère, une figurine (bulle de chat, anneau d'or) et son halo violet, avec
  // son nom dessous. Dessinée pour un rayon 1 ; placée et mise à l'échelle à chaque dessin (draw) : elle suit la carte quand on la
  // déplace ou la zoome. Elle est rangée parmi les planètes selon la profondeur (z = 0). Aucun lien n'y mène.
  const OBJ=window.figurines?window.figurines.objets:null;
  const twG=`<g class="tw"><circle r="2.3" fill="url(#maptw)"/>${OBJ?`<image x="-1.95" y="-1.95" width="3.9" height="3.9" href="${OBJ.repere.src}"/>`:'<circle r="1" fill="#8b37f5"/>'}</g>`;
  // ---------- éléments SVG, créés une fois puis déplacés à chaque zoom ----------
  const shareOf=e=>e.n/Math.max(1,Math.min(by.get(e.a).size,by.get(e.b).size)),wAbs=sh=>Math.min(1,sh/.5);
  const foc=box.contains(document.activeElement)?document.activeElement.dataset.c||'*':null; // la carte se redessine (rafraîchissement) : le focus y est rendu
  const lueur=(id,rgb,a,stops)=>`<radialGradient id="${id}">${stops.map(([o,f])=>`<stop offset="${o}" stop-color="${rgb}" stop-opacity="${(a*f).toFixed(3)}"/>`).join('')}</radialGradient>`;
  const teinteSys=S=>grouped&&gnum.get(ids[S.s])?gcol.get(ids[S.s]):null; // voile et orbites d'un système à la couleur de son groupe (vue Groupes)
  box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" class="mapsvg" role="img" aria-label="Carte des chaînes selon leurs viewers actifs communs"><defs>`
    // halos : étoile (or), planète repère (violet), voile d'un système (violet, ou couleur du groupe) ; lueur des passages mesurés
    +lueur('mapor','#ffce50',.42,[[.457,1],[1,0]])+lueur('maptw','#a05aff',.6,[[.348,1],[1,0]])+lueur('mapvo','#9668ff',.26,[[.1,1],[.6,.5],[1,0]])
    +[...MAP_TEINTES,MAP_AUTRE].map((c,i)=>lueur('mapvo'+i,c,.44,[[.1,1],[.72,.53],[1,0]])).join('')
    +'<linearGradient id="mapon" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#9040f6"/><stop offset="1" stop-color="#7520e6"/></linearGradient>'
    +'<radialGradient id="mapdot"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#e6e1ff" stop-opacity="0"/></radialGradient></defs>'
    // systèmes : un voile et l'orbite de chaque planète, posés d'un seul transform par système (sysDraw)
    +'<g class="msy">'+SYS.map(S=>{const c=teinteSys(S);return `<g><circle r="${(S.R*1.08).toFixed(1)}" fill="url(#mapvo${c?[...MAP_TEINTES,MAP_AUTRE].indexOf(c):''})"/>`
      +S.rings.flatMap(g=>g.m).map(i=>`<circle class="orb" r="${RR[i].toFixed(1)}" stroke="${c||MAP_CIEL.orbite}" stroke-width="${c?1.8:1.3}" stroke-opacity="${c?.55:.9}"/>`).join('')+'</g>'}).join('')+'</g>'
    // un lien : liseré sombre (.mec), trait (.me), reflet clair (.mev), puis la flèche du sens dominant (.mar)
    +'<g class="mec" stroke="'+MAP_CIEL.bord+'">'+edges.map(()=>'<path/>').join('')+'</g>'
    +'<g class="me">'+edges.map(()=>'<path/>').join('')+'</g>'
    +'<g class="mev" stroke="#fff">'+edges.map(()=>'<path/>').join('')+'</g>'
    +'<g class="mar">'+edges.map((e,i)=>EDIR[i]?'<path d="M1.25 0L-.8 -1L-.35 0L-.8 1Z"/>':'').join('')+'</g><g class="mfx"></g><g class="mn">'+twG
    // une planète : halo d'or si c'est une étoile, zone de clic (.h), anneau de mise en avant (.ab liseré, .aa trait), figurine
    +nodes.map((nd,i)=>`<g data-n="${esc(nd.id)}" class="mapn${isStar[i]?' star':''}">${isStar[i]?'<circle class="glow" fill="url(#mapor)"/>':''}<circle class="h"/>`+planetSvg()+'<circle class="ab"/><circle class="aa"/></g>').join('')
    // noms : pilule, pastille de groupe, ✦, texte, part (.mapc, quand elle ne tient pas sur le trait), et un trait fin (.mll) vers la planète quand le nom est posé à l'écart
    +'</g><g class="mel"></g><g class="ml"><text class="mapt" text-anchor="middle">Twitch</text>'+ids.map((c,i)=>{const p=grouped&&gnum.get(c),x0=NP+(p?.62*U+NI:0),x1=x0+(isStar[i]?NE+NI:0),cy=NH/2;
      return `<g class="mlg" visibility="hidden"><line class="mll" visibility="hidden"/><g class="mlp"><rect class="lp" height="${NH.toFixed(1)}" rx="${(NH/2).toFixed(1)}"/>`
        +(p?`<circle cx="${(NP+.31*U).toFixed(1)}" cy="${cy.toFixed(1)}" r="${(.31*U).toFixed(1)}" fill="${gcol.get(c)}"/>`:'')
        +(isStar[i]?`<path class="mst" d="${MAP_ETOILE}" transform="translate(${x0.toFixed(1)} ${(cy-NE/2).toFixed(1)}) scale(${(NE/16).toFixed(3)})"/>`:'')
        +`<text class="mapl" x="${x1.toFixed(1)}" y="${(cy+FS*.35).toFixed(1)}">${esc(c)}</text><text class="mapc" x="${(x1+LW[i]+NI).toFixed(1)}" y="${(cy+FS*.35).toFixed(1)}"></text></g></g>`}).join('')+'</g><g class="mtop"></g></svg>'
    // la carte se parcourt aussi au clavier : un bouton par chaîne, invisible ; celui qui a le focus met sa planète en avant (voir plus bas)
    +'<div class="mapk" role="group" aria-label="Chaînes de la carte">'+[...ids.keys()].sort((a,b)=>liveV(ids[b])-liveV(ids[a])||nodes[b].size-nodes[a].size).map((i,k)=>`<button type="button" data-c="${esc(ids[i])}" tabindex="${k?-1:0}">${esc(ids[i])}${isLive(ids[i])?', '+fmt(liveV(ids[i]))+' viewers en direct':', hors ligne'}</button>`).join('')+'</div>';
  const NW=ids.map((c,i)=>NP*2+(grouped&&gnum.get(c)?.62*U+NI:0)+(isStar[i]?NE+NI:0)+LW[i]); // largeur de la pilule d'un nom
  const svg=box.querySelector('svg'),lines=[...svg.querySelectorAll('.me path')],cases=[...svg.querySelectorAll('.mec path')],reflets=[...svg.querySelectorAll('.mev path')],G=[...svg.querySelectorAll('g.mapn')],LG=[...svg.querySelectorAll('.ml .mlg')],elab=svg.querySelector('.mel'),twEl=svg.querySelector('.tw'),twNom=svg.querySelector('.mapt'),sysG=[...svg.querySelectorAll('.msy > g')];
  const arrows=[];{const l=[...svg.querySelectorAll('.mar path')];EDIR.forEach((d,i)=>{if(d)arrows[i]=l.shift()})}
  const parts=G.map(g=>({glow:g.querySelector('.glow'),h:g.querySelector('.h'),pl:g.querySelector('.pl'),im:g.querySelector('image'),ab:g.querySelector('.ab'),aa:g.querySelector('.aa')}));
  const NM_=LG.map(g=>({fil:g.querySelector('.mll'),pos:g.querySelector('.mlp'),fond:g.querySelector('.lp'),nom:g.querySelector('.mapl'),part:g.querySelector('.mapc')}));
  const setA=(e,o)=>{if(e)for(const k in o)e.setAttribute(k,o[k])};
  // même chose sans réécrire une valeur déjà posée (le dessin repasse trente fois par seconde)
  const setQ=(e,o)=>{const m=e.__v||(e.__v={});for(const k in o)if(m[k]!==o[k]){m[k]=o[k];e.setAttribute(k,o[k])}};
  // figurine de la chaîne i, redemandée seulement quand son état change (hors ligne, anneau, photo, passage à la grande image en zoomant)
  const FK=new Array(n).fill(''),DPR=Math.min(2,window.devicePixelRatio||1);
  const figurine=(i,r)=>{if(!window.figurines)return;const c=ids[i],e={dort:!isLive(c),anneau:ringOf(c),grande:FK[i][0]==='g'||r*DPR>76},u=avUrl(c),k=(e.grande?'g':'p')+(e.dort?1:0)+(e.anneau?1:0)+u;
    if(FK[i]===k)return;const la=FK[i]!==''&&FK[i].slice(1)===k.slice(1);FK[i]=k;window.figurines.planete(c,colorOf(c),u,e,src=>{if(FK[i]===k&&!(la&&src.startsWith('data:image/svg')))parts[i].im.setAttribute('href',src)})}; // la : seule la définition change, l'ancienne image reste jusqu'à la nouvelle
  // Liens courbes, bombés vers l'extérieur du radar (moins de croisements au centre). EC : extrémités et point de contrôle
  // à l'écran ; EB : lien concerné par la mise en avant ; SC : chat partagé probable (pointillé rond).
  const eIdx=new Map();edges.forEach((e,i)=>{eIdx.set(e.a+'>'+e.b,i);eIdx.set(e.b+'>'+e.a,i)});
  const EC=new Array(edges.length),EB=new Uint8Array(edges.length).fill(1),SC=new Uint8Array(edges.length),SG=new Float32Array(edges.length).fill(NaN);
  const bz=(c,t)=>{const u=1-t;return {x:u*u*c.ax+2*u*t*c.cx+t*t*c.bx,y:u*u*c.ay+2*u*t*c.cy+t*t*c.by}}; // point de la courbe (t de 0 à 1)
  const along=(ei,from,t)=>bz(EC[ei],edges[ei].a===from?t:1-t); // même point, en partant de la chaîne « from »
  // Épaisseur d'un lien : la part de viewers actifs en commun (de la plus petite des deux chaînes, ou de la chaîne mise en avant), pleine
  // à 50 % ; elle suit un peu le zoom, et une carte chargée (plus de 30 chaînes) a des traits plus fins.
  const EW=edges.map(e=>wAbs(shareOf(e))),ELC=edges.map(lcol);
  const edgeW=(i,f,rk)=>{const e=edges[i];return (1.6+9*(f?wAbs(e.n/Math.max(1,by.get(f).size)):EW[i]))*Math.max(.62,Math.min(1.5,rk))};
  const TWR=mapTwR(W),LOGO=mapLogo(W); // rayon de la planète Twitch au centre (zoom 1) ; LOGO : place gardée libre autour d'elle
  const HUD=`Carte · ${n} chaînes${view==='sel'?' · sélection':grouped?' · groupes':''}${gameSel!=='*'?' · '+gameSel:''}${showOff?' · hors ligne comprises':' · en direct'}${since?' · liens depuis le '+since:''}`; // lu par React dans le bandeau « radar », qui n'est plus affiché
  let hover=null,zOrder='';const S=new Array(n),LP=new Array(n).fill(null); // LP : place du nom choisie au dessin précédent ; zOrder : icônes de la plus au fond à la plus devant

  // chaînes mises en avant : celle choisie (sinon celle survolée) et ses voisines, sinon le groupe choisi ; survoler une autre
  // chaîne quand une est choisie ne change ni ses traits ni ses noms (la bulle et le nom survolé suffisent)
  // 2.2.0, Ma Constellation : sans chaîne choisie au clic, survolée ni groupe mis en avant, les chaînes de la constellation (ST) et
  // leurs voisines reliées par un trait (STS) restent en avant, le reste atténué ; st : seuls leurs traits s'allument
  let ST=new Set(),STS=new Set(),starV=0;
  const readStars=()=>{ST=new Set(mapStarsList().filter(c=>idx.has(c)));STS=new Set([...ST].flatMap(c=>[c,...nb[idx.get(c)]]));starV++};
  readStars();
  // 2.3.0, Faits marquants : les deux chaînes d'un fait choisi dans le bandeau (mapView.pair, gardé si la carte est redessinée) restent
  // en avant, avec le seul trait qui les relie s'il existe ; un clic sur la carte, un groupe ou Échap l'effacent
  let PR=null;const readPair=()=>{const l=(mapView.pair||[]).filter(c=>idx.has(c));PR=l.length?new Set(l):null};
  readPair();
  function focusSet(){const f=mapView.sel||hover;if(f)return {f,s:new Set([f,...nb[idx.get(f)]])};
    if(PR)return {f:null,s:PR};
    if(mapView.grp!=null)return {f:null,s:new Set(gl[mapView.grp].map(x=>x.id))};
    if(ST.size)return {f:null,s:STS,st:ST};return null}
  // opacité d'une chaîne hors de ce qui est mis en avant : atténuée, jamais masquée (un peu moins sous une constellation, qui dure)
  const dimOf=F=>F&&F.st?.3:.2;
  // systèmes : le voile et les orbites d'une étoile sont des cercles du plan de la galaxie ; un seul transform les pose tels qu'on voit ce
  // plan (globe, rotation à plat et zoom compris), autour de l'étoile là où elle est.
  function sysDraw(F){SYS.forEach((S,k)=>{const P=pt3(S.s),o=sof[S.s],r=S.R,at=(x,y)=>toScreen(view3([P[0]+(x+o.x)/(W/2),P[1]+(y*cT+o.y)/(H/2),P[2]+(y*sT+o.y*sT/cT)/(H/2)]));
    const c=at(0,0),a=at(r,0),a2=at(-r,0),b=at(0,r),b2=at(0,-r),m=v=>(v/2/r).toFixed(4);
    const on=!F||F.s.has(ids[S.s])||S.rings.some(g=>g.m.some(i=>F.s.has(ids[i])));
    setQ(sysG[k],{transform:`matrix(${m(a.x-a2.x)} ${m(a.y-a2.y)} ${m(b.x-b2.x)} ${m(b.y-b2.y)} ${c.x.toFixed(1)} ${c.y.toFixed(1)})`,opacity:on?1:.35})})}
  let intro=null; // tracé des liens à l'apparition (voir plus bas)
  function draw(){
    const k=mapView.k,rk=rkOf(k),F=focusSet();
    if(els.view)els.view({k,tx:mapView.tx,ty:mapView.ty,rot:mapView.rot,q:mapView.q}); // le fond en volume suit le globe, le zoom et le déplacement (galaxy.tsx)
    const cap=els.radar.querySelector('.cap');
    if(cap){const d=Math.round(((mapView.rot*180/Math.PI)%360+360)%360)%360,g=Math.round(2*Math.acos(Math.min(1,Math.abs(mapView.q[0])))*180/Math.PI);
      cap.textContent=(cfg.mapPause?' · en pause':'')+(mapGlobeOn?' · mode Globe':'')+(d?` · rotation ${String(d).padStart(3,'0')}°`:'')+(g?` · globe ${String(g).padStart(3,'0')}°`:'')}
    const Lg=logoAt(); // la planète repère et son nom suivent la carte
    setQ(twEl,{transform:`translate(${Lg.x.toFixed(1)},${Lg.y.toFixed(1)}) scale(${(TWR*rk).toFixed(3)})`,opacity:F?.55:1});
    setQ(twNom,{x:Lg.x.toFixed(1),y:(Lg.y+TWR*rk*1.02+FS*1.15).toFixed(1),opacity:F?.6:1});
    sysDraw(F);
    // face arrière du globe : icône plus petite (80 % tout au fond, 130 % tout devant : effet de profondeur adouci) et plus pâle ; dessinée derrière celles de devant
    // de face, la taille ne dit que les viewers en direct ; l'effet de profondeur revient à mesure qu'on tourne le globe (20° pour tout)
    const turn=Math.min(1,2*Math.acos(Math.min(1,Math.abs(mapView.q[0])))/(20*Math.PI/180));
    for(let i=0;i<n;i++){const {x,y}=toScreen(Pos(i)),z=DZ[i];S[i]={x,y,z,r:R[i]*rk*Math.pow(DP[i],.8*turn),al:z>=-.3?1:Math.max(.28,1+1.2*(z+.3)), /* le haut du plan incliné reste net ; seul le dos du globe tourné à la main pâlit */a:(Math.atan2(x-W/2,H/2-y)*180/Math.PI+360)%360}} // a : cap vu du centre du radar
    // de la plus au fond à la plus devant ; la planète Twitch (profondeur 0) entre celles de derrière et celles de devant
    const depth=[...ids.keys()].sort((a,b)=>S[a].z-S[b].z),cut=depth.findIndex(i=>S[i].z>0),key=depth.join(',')+'|'+cut;
    if(key!==zOrder){zOrder=key;const mn=twEl.parentNode;depth.forEach((i,j)=>{if(j===cut)mn.appendChild(twEl);mn.appendChild(G[i])});if(cut<0)mn.appendChild(twEl)}
    edges.forEach((e,i)=>{const a=S[idx.get(e.a)],b=S[idx.get(e.b)],on=!F||(F.f?e.a===F.f||e.b===F.f:F.st?F.st.has(e.a)||F.st.has(e.b):F.s.has(e.a)&&F.s.has(e.b));
      // sens de la courbe choisi sur la carte de base (il ne change pas en zoomant) : vers l'extérieur du radar, sauf si
      // elle sortait du cadre ; dans ce cas vers l'intérieur, ou à peine bombée si aucun des deux ne tient. Les icônes
      // tournent autour du logo : quand le sens change, la courbe passe en douceur de l'un à l'autre (SG), sans sauter.
      const p0=Pos(idx.get(e.a)),p1=Pos(idx.get(e.b)),bl=Math.hypot(p1.x-p0.x,p1.y-p0.y)||1,bnx=-(p1.y-p0.y)/bl,bny=(p1.x-p0.x)/bl,bmx=(p0.x+p1.x)/2,bmy=(p0.y+p1.y)/2,bb=Math.min(bl*.18,80);
      const inF=t=>{const x=bmx+bnx*bb*t,y=bmy+bny*bb*t;return x>4&&x<W-4&&y>4&&y<H-4};
      let sg=(bnx*(bmx-CX)+bny*(bmy-CY))<0?-1:1;if(!inF(sg))sg=inF(-sg)?-sg:sg*.3;
      sg=SG[i]=isNaN(SG[i])?sg:SG[i]+(sg-SG[i])*.06;
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,
        bend=bb*sg*len/bl,c=EC[i]={ax:a.x,ay:a.y,bx:b.x,by:b.y,cx:mx+nx*bend,cy:my+ny*bend};
      const d=`M${c.ax.toFixed(1)} ${c.ay.toFixed(1)}Q${c.cx.toFixed(1)} ${c.cy.toFixed(1)} ${c.bx.toFixed(1)} ${c.by.toFixed(1)}`;
      // mis en avant (chaîne choisie ou survolée, constellation, paire, groupe) : violet vif et plein ; hors de la mise en avant : à peine visible
      const fort=!!(F&&on),f=F&&F.f&&on?F.f:null,lw=edgeW(i,f,rk)*(n>30&&!fort?.72:1),al=(on?1:.12)*Math.min(a.al,b.al),col=fort?MAP_CIEL.vif:ELC[i],w2=lw.toFixed(2);EB[i]=on?1:0;
      setQ(cases[i],{d,'stroke-width':(lw+3.2).toFixed(2),'stroke-opacity':(al*(fort?.72:.48)).toFixed(3)});
      setQ(lines[i],{d,stroke:col,'stroke-width':w2,'stroke-opacity':(al*(fort?1:F?.62:n>30?.5:.58)).toFixed(3)});
      setQ(reflets[i],{d,'stroke-width':Math.max(.8,lw*.22).toFixed(2),transform:`translate(0 ${(-lw*.2).toFixed(2)})`,'stroke-opacity':SC[i]?'0':(al*.3*(fort?.9:.7)).toFixed(3)});
      if(SC[i]&&!intro)setQ(lines[i],{'stroke-dasharray':`.1 ${(lw*1.9+3).toFixed(1)}`});
      if(EDIR[i]){const m=bz(c,.5),an=Math.atan2(c.by-c.ay,c.bx-c.ax)*180/Math.PI+(EDIR[i]<0?180:0),room=len-a.r-b.r>46,z=4.2+lw*.55; // au milieu d'une courbe de Bézier, la tangente est parallèle à a→b
        setQ(arrows[i],{transform:`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${an.toFixed(1)}) scale(${z.toFixed(2)})`,fill:col,opacity:room?(al*(fort?1:.85)).toFixed(3):'0'})}});
    parts.forEach((p,i)=>{const {x,y,r}=S[i],X=x.toFixed(1),Y=y.toFixed(1),id=ids[i],sel=id===mapView.sel,co=ST.has(id)||!!(PR&&PR.has(id)),anneau=sel||co||id===hover;
      if(p.glow)setQ(p.glow,{cx:X,cy:Y,r:(r*1.75).toFixed(1)});
      setQ(p.h,{cx:X,cy:Y,r:Math.max(r+4.5,18).toFixed(1)}); // au moins 36 px à viser
      setQ(p.pl,{transform:`translate(${X} ${Y}) scale(${r.toFixed(2)})`}); // planète : placée et mise à l'échelle d'un coup
      figurine(i,r);
      setQ(p.ab,{visibility:anneau?'inherit':'hidden'});setQ(p.aa,{visibility:anneau?'inherit':'hidden'});
      if(anneau){const w=sel?4.2:3,R1=(r+6).toFixed(1);setQ(p.ab,{cx:X,cy:Y,r:R1,'stroke-width':w+2.6});setQ(p.aa,{cx:X,cy:Y,r:R1,'stroke-width':w,stroke:sel||co?MAP_CIEL.vif:MAP_CIEL.neutre})}
      G[i].style.opacity=((!F||F.s.has(id)?1:dimOf(F))*S[i].al).toFixed(3);G[i].classList.toggle('sel',sel);G[i].classList.toggle('asleep',!isLive(id))});
    placeLabels(F);
  }
  // Noms : chacun à la première place libre autour de sa planète (dessous, à droite, à gauche, dessus, en diagonale),
  // sans toucher un autre nom, une autre planète ni un panneau. Sans place libre, le nom est masqué : il apparaît en zoomant ou au survol.
  const NAMES_ALL=30,PFS=Math.max(12,.84*U),PH=Math.max(20,1.55*U),PFAM=css.getPropertyValue('--pi-titre')||FAM;
  function placeLabels(F){
    const Lg=logoAt(),tr=TWR*rkOf(mapView.k),tw=textWidth('Twitch',800,PFAM,FS)+8;
    const placed=[{x:Lg.x-tw/2,y:Lg.y+tr*1.02,w:tw,h:FS*1.4}, // le nom de la planète repère
      // zones mesurées des panneaux (état, commandes, légende, fiche affichée…) et, chaîne choisie, la place de la fiche
      ...zones(),...(mapView.sel?[(b=>({x:0,y:H-b.h,w:b.w,h:b.h}))(sheetBox())]:[])],rank=i=>(ids[i]===mapView.sel||ids[i]===hover?3:ST.has(ids[i])||(PR&&PR.has(ids[i]))?2:F&&F.s.has(ids[i])?1:0); // 2 : chaîne de la constellation ou d'un fait marquant (son nom reste affiché)
    const order=[...ids.keys()].sort((a,b)=>rank(b)-rank(a)||isStar[b]-isStar[a]||nodes[b].size-nodes[a].size);let hidden=0;
    const back=i=>S[i].z<-.45; // au fond de l'univers (globe tourné à la main) : pas de nom (sauf survolée ou choisie), et les noms de devant peuvent passer dessus
    const pres=(s,r,x,y,w,h)=>{const cx=Math.max(x,Math.min(s.x,x+w)),cy=Math.max(y,Math.min(s.y,y+h));return Math.hypot(s.x-cx,s.y-cy)<r};
    const hitsNode=(x,y,w,h,self)=>pres(Lg,tr,x,y,w,h)||S.some((s,j)=>j!==self&&!back(j)&&pres(s,s.r*.9+2,x,y,w,h));
    const hitsLab=(x,y,w,h)=>placed.some(p=>x<p.x+p.w+4&&x+w+4>p.x&&y<p.y+p.h&&y+h>p.y);
    // Sur les liens de la chaîne mise en avant : part de ses viewers actifs qu'on voit aussi chez l'autre, posée sur le trait (au milieu ou
    // un peu à côté) s'il y a la place ; sinon à la fin du nom de l'autre chaîne (PC).
    const PC=new Map();
    const edgeLabels=()=>{let eh='';if(!F||!F.f)return eh;const i=idx.get(F.f),A=by.get(F.f);
      for(const o of nb[i]){const ei=eIdx.get(F.f+'>'+o),txt=pct(sharedCount(A,by.get(o))/Math.max(1,A.size)),w=textWidth(txt,800,PFAM,PFS)+U,h=PH;
        const pos=[.5,.42,.58,.34,.66,.72].map(t=>{const p=along(ei,F.f,t);return [p.x-w/2,p.y-h/2]}).find(([x,y])=>x>=2&&y>=2&&x+w<=W-2&&y+h<=H-2&&!hitsLab(x,y,w,h)&&!hitsNode(x,y,w,h,-1));
        if(!pos){PC.set(o,txt);continue}placed.push({x:pos[0],y:pos[1],w,h});eh+=`<rect class="lp" x="${pos[0].toFixed(1)}" y="${pos[1].toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h/2).toFixed(1)}"/><text x="${(pos[0]+w/2).toFixed(1)}" y="${(pos[1]+h/2+PFS*.35).toFixed(1)}" text-anchor="middle" class="mapel">${txt}</text>`}
      return eh};
    let edgesDone=false;const poserParts=()=>{const eh=edgeLabels();if(elab.__h!==eh){elab.__h=eh;elab.innerHTML=eh}edgesDone=true};
    for(const i of order){
      if(!edgesDone&&rank(i)<3)poserParts();
      const N=NM_[i],r3=rank(i);
      // noms affichés sans survol : jusqu'à NAMES_ALL chaînes, tous ceux qui trouvent une place libre (dans l'ordre : chaîne survolée ou
      // choisie, ses voisines, les étoiles, puis les plus grosses) ; au-delà, seulement les étoiles, la chaîne survolée ou choisie et ses
      // voisines, les autres gardant leur nom pour le survol (une carte de 100 noms ne se lit plus)
      if(!(r3>0||isStar[i]||n<=NAMES_ALL)||(back(i)&&r3<2)){setQ(LG[i],{visibility:'hidden'});LP[i]=null;continue}
      const {x,y,r}=S[i],part=PC.get(ids[i])||'',w=NW[i]+(part?textWidth(part,800,PFAM,PFS)+NI:0),h=NH;
      if(N.txt!==part){N.txt=part;N.part.textContent=part}
      // huit places près de la planète (la première mord un peu sur son bas), puis les mêmes plus à l'écart (à 20 puis 38 px), reliées à la
      // planète par un trait fin (.mll) ; la chaîne survolée ou choisie ne passe sur une planète qu'en tout dernier recours
      const ring=g=>{const d=r+g,dd=r*.7+g*.7,dv=r*.7+g*.4;return [[x-w/2,y+(g>9?d:Math.max(r*.72,r-8))],[x+d,y-h/2],[x-d-w,y-h/2],[x-w/2,y-d-h],[x+dd,y+dv],[x-dd-w,y+dv],[x+dd,y-dv-h],[x-dd-w,y-dv-h]]};
      const C=[...ring(5),...ring(20),...ring(38)];
      const inView=([cx,cy])=>cx>=4&&cy>=2&&cx+w<=W-4&&cy+h<=H-2;
      // la place prise au dessin précédent d'abord : les planètes bougent, le nom ne saute pas d'un côté à l'autre sans raison
      const free=c=>inView(c)&&!hitsLab(c[0],c[1],w,h)&&!hitsNode(c[0],c[1],w,h,i);
      let pos=LP[i]!=null&&free(C[LP[i]])?C[LP[i]]:C.find(free);LP[i]=pos?C.indexOf(pos):null;
      // la chaîne survolée ou choisie garde toujours son nom : sans place libre, il peut passer sur une planète, pas sur un autre nom
      if(!pos&&r3>=2)pos=C.find(c=>inView(c)&&!hitsLab(c[0],c[1],w,h))||C.find(inView)||C[0];
      if(!pos){setQ(LG[i],{visibility:'hidden'});if(x+r>0&&x-r<W&&y+r>0&&y-r<H&&(!F||F.s.has(ids[i])))hidden++;continue}
      placed.push({x:pos[0],y:pos[1],w,h});
      setQ(N.pos,{transform:`translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)})`});setQ(N.fond,{width:w.toFixed(1)});
      // trait vers la planète pour un nom posé à l'écart : du bord de la planète au point de la pilule le plus proche
      if(C.indexOf(pos)>=8){const px=Math.max(pos[0],Math.min(x,pos[0]+w)),py=Math.max(pos[1],Math.min(y,pos[1]+h)),a=Math.atan2(py-y,px-x);
        setQ(N.fil,{x1:(x+Math.cos(a)*(r+2)).toFixed(1),y1:(y+Math.sin(a)*(r+2)).toFixed(1),x2:px.toFixed(1),y2:py.toFixed(1),visibility:'inherit'})} // inherit : caché avec son nom
      else setQ(N.fil,{visibility:'hidden'});
      const sel=ids[i]===mapView.sel;
      setQ(LG[i],{visibility:'visible',class:'mlg'+(sel?' on':r3===2?' co':'')+(isLive(ids[i])?'':' dort'),opacity:!F||F.s.has(ids[i])?1:dimOf(F)+.1})}
    if(!edgesDone)poserParts();
    // noms masqués : dits dans le bandeau (« · 4 noms masqués »), l'explication en infobulle
    if(hidden!==lastHidden){lastHidden=hidden;const hid=els.radar.querySelector('.hid'),hud=els.radar.querySelector('.radar-hud');
      if(hid)hid.textContent=hidden?` · ${hidden} nom${hidden>1?'s':''} masqué${hidden>1?'s':''}`:'';
      if(hud)hud.title=hidden?`Noms masqués pour ne pas se chevaucher : zoome ou survole pour ${hidden>1?'les':'le'} voir`:''}
  }

  // ---------- zoom et déplacements ----------
  let anim=0;
  // élan du globe : lâché en mouvement, il continue de tourner sur sa lancée et ralentit en deux secondes environ
  // (spin : vitesse de rotation autour des axes de l'écran, en radians par seconde ; arrêté par un clic ou une vue animée)
  let spin=null;
  const spinGlobe=(gx,gy)=>{const a=Math.hypot(gx,gy);if(a<1e-6)return;const s=Math.sin(a/2)/a;mapView.q=qNorm(qMul([Math.cos(a/2),-gy*s,gx*s,0],mapView.q))};
  const touch=()=>{mapView.touched=Date.now();mapView.auto=mapView.centre=false}; // 2.1.2 : auto à false (la vue n'est plus la vue d'ensemble)
  // 2.1.2 : grossissement des ronds selon le zoom k. Au-dessus de 1, comme avant (racine, au plus 2,2) ; en dessous (vue d'ensemble
  // réduite dans le cadre utile, ou dézoom), comme les distances (k) : sinon deux ronds écartés à la bonne distance dans la carte de
  // base se recouvraient une fois la carte réduite (mesuré : 1 à 11 recouvrements à 100 chaînes).
  const rkOf=k=>k<1?k:Math.min(Math.sqrt(k),2.2);
  function zoomAt(px,py,f){cancelAnimationFrame(anim);const k=Math.min(Math.max(mapView.k*f,.5),8),q=toBase({x:px,y:py}); // le point sous la souris ne bouge pas
    Object.assign(mapView,txFor(q,px,py,k),{k});touch();draw()}
  // Déplacement vu à l'écran (le logo suit la souris), limité : quand toute la carte tient dans le cadre, elle ne peut pas
  // en sortir ; quand elle est plus grande (zoom), on ne peut pas la tirer au-delà de ses bords. Si elle déborde déjà (après
  // un zoom ou une rotation), on peut toujours la ramener, jamais l'éloigner davantage.
  function panBy(dx,dy){const rk=rkOf(mapView.k),L=logoAt();
    let x0=L.x-LOGO,x1=L.x+LOGO,y0=L.y-LOGO,y1=L.y+LOGO;
    for(let i=0;i<n;i++){const s=toScreen(Pos(i)),r=R[i]*rk+10;x0=Math.min(x0,s.x-r);x1=Math.max(x1,s.x+r);y0=Math.min(y0,s.y-r);y1=Math.max(y1,s.y+r)}
    // les bords de la carte vont jusqu'au cadre, ou jusqu'à la place que les panneaux laissent libre : ce qu'un panneau couvre peut toujours en sortir
    const f=aire(!!mapView.sel),lim=(d,a0,a1,...B)=>{let lo=0,hi=0;for(const [b0,b1] of B){const u=b0-a0,v=b1-a1;lo=Math.min(lo,u,v);hi=Math.max(hi,u,v)}return Math.min(Math.max(d,lo),hi)};
    mapView.tx+=lim(dx,x0,x1,[8,W-8],[f.x0,f.x1]);mapView.ty+=lim(dy,y0,y1,[8,H-8],[f.y0,f.y1]);touch();draw()}
  function animateTo(k,tx,ty,rot=mapView.rot,q=mapView.q){cancelAnimationFrame(anim);spin=null;touch();const a={k:mapView.k,tx:mapView.tx,ty:mapView.ty,rot:mapView.rot,q:mapView.q},t0=performance.now(),D=matchMedia('(prefers-reduced-motion: reduce)').matches?0:q===mapView.q?300:600;
    let dr=((rot-a.rot)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI; // tourne par le plus court chemin (le globe aussi)
    const step=now=>{const u=D?Math.min((now-t0)/D,1):1,e=1-Math.pow(1-u,3);mapView.k=a.k+(k-a.k)*e;mapView.tx=a.tx+(tx-a.tx)*e;mapView.ty=a.ty+(ty-a.ty)*e;mapView.rot=a.rot+dr*e;mapView.q=qSlerp(a.q,q,e);draw();if(u<1)anim=requestAnimationFrame(step)};
    anim=requestAnimationFrame(step)}
  // Cadre un ensemble de chaînes en gardant la rotation : les dimensions sont mesurées telles qu'on les voit à l'écran
  // (après rotation), les ronds et les noms ajoutés en pixels fixes, et on peut dézoomer (jusqu'à 0,5) si le groupe est grand.
  // vue d'ensemble : carte à plat, de face, sans rotation, réduite dans le cadre utile (2.1.2 : hors HUD, et hors fiche si ouverte)
  function fitIds(list,kmax=4){if(!list){const f=fitView(!!mapView.sel);animateTo(f.k,f.tx,f.ty,0,[1,0,0,0]);mapView.auto=true;return}
    const I=list.map(c=>idx.get(c)).filter(i=>i!=null);if(!I.length)return;
    const P=[];for(const i of I)P[i]=Pos(i); // là où elles sont sur leur orbite en ce moment
    const c0={x:I.reduce((s,i)=>s+P[i].x,0)/I.length,y:I.reduce((s,i)=>s+P[i].y,0)/I.length};
    let bx0=Infinity,bx1=-Infinity,by0=Infinity,by1=-Infinity,mL=0,mR=0,mT=0;
    for(const i of I){const v=rotV(P[i].x-c0.x,P[i].y-c0.y,mapView.rot);bx0=Math.min(bx0,v.x);bx1=Math.max(bx1,v.x);by0=Math.min(by0,v.y);by1=Math.max(by1,v.y);
      mL=Math.max(mL,R[i]+12);mR=Math.max(mR,R[i]+LW[i]+18);mT=Math.max(mT,R[i]+14)}
    const f=aire(!!mapView.sel,(bx1-bx0)||1,(by1-by0)||1,mL+mR,2*mT); // un groupe se cadre dans la place que les panneaux laissent libre
    const k=Math.min(Math.max(Math.min((f.x1-f.x0-mL-mR)/((bx1-bx0)||1),(f.y1-f.y0-2*mT)/((by1-by0)||1)),.5),kmax);
    // milieu du contenu (ronds + noms) placé au centre du cadre utile ; o = décalage vu à l'écran, ramené dans le repère non tourné
    const o={x:(k*bx0-mL+k*bx1+mR)/2,y:k*(by0+by1)/2},t=txFor(c0,f.cx-o.x,f.cy-o.y,k);
    animateTo(k,t.tx,t.ty)}
  // La fiche de la chaîne choisie (React, sheet.tsx) couvre le bas à gauche : on garde la chaîne choisie hors de cette zone. Sa place est
  // mesurée quand elle est affichée, estimée juste avant.
  const sheetBox=()=>{const z=zones().find(z=>z.k==='sheet'&&z.w>0);return z?{w:Math.min(W,z.x+z.w+8),h:Math.min(H,H-z.y+8)}:{w:Math.min(W,26*U+8),h:Math.min(H-70,23*U)+8}};
  // Rien ne se chevauche : zones occupées par les panneaux de React (els.zones : état, commandes, constellation, faits, légende, menu,
  // fiche affichée), en pixels du cadre ; relues au plus toutes les 500 ms (une mesure force la mise en page).
  let zc=null,zt=-1e9;const zones=()=>{const t=performance.now();if(!zc||t-zt>500){zc=els.zones?els.zones():[];zt=t}return zc};
  // « stars-over » : recommandations dépliées par-dessus la carte, sur téléphone ; la fiche est comptée à part (withSheet)
  const panneaux=withSheet=>{const l=zones().filter(z=>z.k!=='sheet'&&z.k!=='stars-over'&&z.w>0&&z.h>0);if(withSheet){const b=sheetBox();l.push({x:0,y:H-b.h,w:b.w,h:b.h})}return l};
  // Vue d'ensemble : toutes les chaînes tournent dans une ellipse aux proportions du cadre (home), qui laisse ses coins libres. On cherche
  // la plus grande qui ne touche aucun panneau, au milieu de l'écran en largeur : elle ne s'en écarte que si elle y gagne beaucoup (menu ou
  // fiche ouverts, pas les petits panneaux des coins). Jamais agrandie : la disposition ne change pas, elle rapetisse. Renvoie l'échelle k et le
  // déplacement (tx,ty).
  const ELL=.97,DEV=PERS*sT; // DEV : le bas du plan incliné vient vers soi, il s'écarte un peu plus que le haut (view3)
  // échelle à laquelle le bord de l'ellipse passe par un point (x, y), compté du centre en demi-cadres
  const bord=(x,y)=>Math.hypot(x,y/cT)-DEV*y/cT;
  function fitView(withSheet){const O=panneaux(withSheet),hw=W/2,hh=H/2;let b={k:.3,cx:hw,cy:hh},bs=-1;
    for(let i=0;i<=30;i++)for(let j=0;j<=48;j++){const cx=W*(.2+.6*i/30),cy=H*(.2+.6*j/48);let k=Math.min(ELL,(cx-4)/hw,(W-4-cx)/hw,bord(0,(4-cy)/hh),bord(0,(H-4-cy)/hh));
      for(const o of O){const x=Math.max(o.x-cx,0,cx-o.x-o.w)/hw;k=Math.min(k,bord(x,Math.min(Math.max(DEV*x*cT,(o.y-cy)/hh),(o.y+o.h-cy)/hh)))}
      const s=k-.45*Math.abs(cx-hw)/hw-.02*Math.abs(cy-hh)/hh;if(s>bs){bs=s;b={k:Math.max(.3,Math.min(1,k/ELL)),cx,cy}}}
    return {...b,tx:b.cx-b.k*CX,ty:b.cy-b.k*CY}}
  // Le rectangle sans panneau où un contenu de bw × bh (pixels de la carte de base) et ses marges (mx, my) tiennent le plus grand
  function aire(withSheet,bw=1,bh=1,mx=0,my=0){const O=panneaux(withSheet),u=(a,l)=>[...new Set([a,...l].map(Math.round))];let b={x0:8,x1:W-8,y0:8,y1:H-8},bs=-Infinity;
    for(const x0 of u(8,O.filter(o=>o.x<W*.4).map(o=>o.x+o.w+8)))for(const x1 of u(W-8,O.filter(o=>o.x+o.w>W*.6).map(o=>o.x-8)))
      for(const y0 of u(8,O.filter(o=>o.y<H*.4).map(o=>o.y+o.h+8)))for(const y1 of u(H-8,O.filter(o=>o.y+o.h>H*.6).map(o=>o.y-8))){
        if(x1-x0<100||y1-y0<60||O.some(o=>x0<o.x+o.w-1&&x1>o.x+1&&y0<o.y+o.h-1&&y1>o.y+1))continue;
        const s=Math.min((x1-x0-mx)/bw,(y1-y0-my)/bh)+(x1-x0)*(y1-y0)*1e-8;if(s>bs){bs=s;b={x0,x1,y0,y1}}}
    return {...b,cx:(b.x0+b.x1)/2,cy:(b.y0+b.y1)/2}}
  function freeCenter(){const f=aire(true);return {x:f.cx,y:f.cy}} // milieu de la plus grande place libre, fiche comprise
  function centerOn(id){const i=idx.get(id),k=Math.max(mapView.k,1.6),fc=freeCenter(),t=txFor(Pos(i),fc.x,fc.y,k);animateTo(k,t.tx,t.ty);mapView.centre=true} // centre : la chaîne choisie est au milieu (recentrée si la place change)
  // chaîne choisie d'un clic sur la carte (sans recentrage) : si la fiche va la couvrir, on décale la vue du minimum
  function reveal(id){const b=sheetBox(),i=idx.get(id);if(!b||i==null||!S[i])return;
    const s=S[i],r=s.r+14,hit=s.x-r<b.w&&s.y+r>H-b.h;if(!hit)return;
    const right=b.w+r-s.x,up=s.y+r-(H-b.h),nx=right<=up?s.x+right:s.x,ny=right<=up?s.y:s.y-up,t=txFor(Pos(i),nx,ny,mapView.k);animateTo(mapView.k,t.tx,t.ty)}
  // 2.1.2 : dans la vue d'ensemble (auto), ouvrir la fiche recadre les chaînes là où elles sont (le mouvement s'arrête tant qu'une
  // chaîne est choisie) dans le cadre utile hors fiche, sans grossir plus que la vue d'ensemble ; quand la fiche ne laisse qu'une bande
  // (téléphone), la chaîne choisie vient en son milieu ; la fermer rend la vue d'ensemble
  function cadre(){const id=mapView.sel;if(!id)return fitIds(null);const k=fitView(false).k,f=aire(true);
    if(f.y1-f.y0<200){const t=txFor(Pos(idx.get(id)),f.cx,f.cy,k);animateTo(k,t.tx,t.ty)}else fitIds(ids,k);mapView.auto=true}
  function select(id,center){dropPair();const auto=mapView.auto;mapView.sel=id||null;touch();if(id&&center)centerOn(id);
    else if(auto){cadre();mapView.auto=true}else{draw();if(id)reveal(id)}renderInfo()}
  const markGroups=()=>notify({grp:mapView.grp});
  // 2.3.0, Faits marquants : met en avant et cadre les deux chaînes d'un fait (celles qui sont sur la carte ; aucune : rien ne bouge).
  // Ferme la fiche et le groupe mis en avant ; renvoie les chaînes trouvées sur la carte. null : efface la paire.
  function dropPair(){if(!mapView.pair)return;mapView.pair=null;PR=null;notify({pair:null})}
  function pair(list){if(!list){if(mapView.pair){dropPair();draw()}return []}
    const on=[...new Set(list)].filter(c=>idx.has(c));if(!on.length){dropPair();draw();return on}
    mapView.sel=null;hover=null;if(mapView.grp!=null){mapView.grp=null;mapView.grpId=null;markGroups()}
    mapView.pair=[...list];readPair();renderInfo();notify({pair:mapView.pair});fitIds(on,1.6);return on} // 1,6 au plus : le zoom de « Recentrer »
  function setGroup(g){dropPair();mapView.grp=g;mapView.grpId=g==null?null:gl[g][0].id;mapView.sel=null;renderInfo();markGroups();fitIds(g==null?null:gl[g].map(x=>x.id))}
  // Recentrer (toujours possible) : la chaîne choisie revient au centre (zoom gardé, au moins 1,6) ; sinon le groupe mis en
  // avant est recadré ; sinon le centre de la carte (logo) revient au milieu de l'écran, zoom et rotation gardés
  function recenter(){if(mapView.sel&&idx.has(mapView.sel))centerOn(mapView.sel);else if(mapView.grp!=null)fitIds(gl[mapView.grp].map(x=>x.id));
    else if(mapView.auto)fitIds(null);else{const k=mapView.k,f=fitView(false);animateTo(k,f.cx-k*CX,f.cy-k*CY)}} // centre de la vue d'ensemble
  // fiche de la chaîne choisie (affichée par React) : ses voisines, avec la part de ses viewers actifs qu'on voit aussi chez elles
  // place dans les systèmes : étoile (et combien de planètes), planète (et de quelle étoile), ou seule
  const roleTxt=id=>{const i=idx.get(id);if(sysOf[i]<0)return 'seule';const Sy=SYS[sysOf[i]],np=Sy.rings.reduce((a,g)=>a+g.m.length,0);
    if(isStar[i])return `étoile · ${np} planète${np>1?'s':''}`;
    // planète : régularité, d'un jour à l'autre, de la part de ses viewers actifs qu'on voit aussi chez l'étoile
    const k=KI[i];
    return 'planète '+deC(ids[Sy.s])+(isNaN(k)?'':k<.25?' · partage régulier':k<.55?' · partage variable':' · partage irrégulier')};
  // voisines d'une chaîne : celles qui lui sont reliées par un trait, de la plus partagée à la moins partagée
  // (pour une chaîne donnée, la part partagée suit le nombre de viewers communs)
  const neighbours=id=>{const A=by.get(id);return [...nb[idx.get(id)]].map(o=>({o,n:sharedCount(A,by.get(o))})).sort((a,b)=>b.n-a.n)};
  // 2.1.2 (D9-18, fiche à trois informations) : v, viewers en direct (0 hors ligne) ; near, la chaîne la plus proche = son lien le plus
  // épais (shareOf : communs ÷ la plus petite des deux), dont la fiche donne la part de la chaîne choisie (communs ÷ ses viewers
  // actifs, le chiffre de l'étiquette du lien, voir edgeLabels : une seule convention à l'écran) ; spark, les relevés de
  // viewers du jour déjà chargés (DB.snaps depuis minuit à Paris, viewerSeries), pour la micro-courbe. Aucun calcul ni requête neufs.
  const nearest=id=>{let best=null,bs=-1;for(const e of edges)if(e.a===id||e.b===id){const s=shareOf(e);if(s>bs){bs=s;best=e}}
    return best?{...who(best.a===id?best.b:best.a),share:best.n/by.get(id).size,n:best.n}:null};
  function renderInfo(){const id=mapView.sel;box.querySelectorAll('.mapk button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===id));if(!id){notify({info:null});return}
    const A=by.get(id),links=neighbours(id).slice(0,6),d0=parisMidnight(Date.now());
    notify({info:{...who(id),v:liveV(id),live:isLive(id),role:roleTxt(id)+(grouped?' · '+(gnum.get(id)?'groupe '+gnum.get(id):'isolée'):''),near:nearest(id),spark:viewerSeries(DB.snaps.filter(s=>s.c===id&&s.t>=d0),id),sub:roleTxt(id)+' · '+(grouped?(gnum.get(id)?'groupe '+gnum.get(id):'isolée')+' · ':'')+(liveV(id)?fmt(liveV(id))+' en live · ':'hors live · ')+fmt(A.size)+' viewers actifs',
      links:links.map(l=>({...who(l.o),share:l.n/A.size,n:l.n,out:passN(id,l.o),inn:passN(l.o,id)}))}})}
  // bulle au survol : ce que la chaîne partage avec ses trois plus proches voisines, et les passages mesurés dans chaque sens (la fiche de
  // la chaîne choisie le dit déjà : la bulle ne le répète pas)
  const tipHtml=id=>{const A=by.get(id),links=id===mapView.sel?[]:neighbours(id).slice(0,3),im=parts[idx.get(id)].im.getAttribute('href')||'';
    return `<div class="pi-mb"><div class="pi-mb-t"><img src="${esc(im)}" alt=""><div><b>${esc(id)}</b><small>${roleTxt(id)}${grouped?' · '+(gnum.get(id)?'groupe '+gnum.get(id):'isolée'):''}</small></div></div>`
      +`<p>${isLive(id)?`<b>${fmt(liveV(id))}</b> viewers en live`:'Hors ligne'} · <b>${fmt(A.size)}</b> viewers actifs</p>`
      +(links.length?`<table><thead><tr><th>En commun avec</th><th>part</th><th>pers.</th><th>vers / depuis</th></tr></thead><tbody>${links.map(({o,n})=>`<tr><td>${esc(o)}</td><td>${pct(n/Math.max(1,A.size))}</td><td>${fmt(n)}</td><td>${fmt(passN(id,o))} / ${fmt(passN(o,id))}</td></tr>`).join('')}</tbody></table>`
        :id===mapView.sel?'':'<p>Aucun viewer actif en commun avec les chaînes de la carte.</p>')+'</div>'};
  // « de » devant un nom de chaîne, élidé devant une voyelle (« d'etoiles »)
  function deC(c){return (/^[aeiouyhàâéèêëîïôöûü]/i.test(c)?"d'":'de ')+c}

  // Souris : clic gauche glissé = faire tourner le globe dans tous les sens, comme une boule qu'on fait rouler sous la main ;
  // Maj + clic gauche glissé = faire tourner la carte à plat autour du logo ; clic droit glissé sur une icône = déplacer
  // cette chaîne, sur un espace vide = déplacer la carte (bouton du milieu aussi) ; clic gauche sans bouger = choisir.
  // Doigt : un doigt fait tourner le globe, deux doigts zooment et déplacent.
  const toLocal=e=>{const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}};
  const nodeOf=e=>{const g=e.target.closest&&e.target.closest('g[data-n]');return g?g.dataset.n:null};
  // angle de la souris vu du logo : un tour de souris autour du logo = un tour complet (360°) de la carte
  const ang=p=>{const L=logoAt();return Math.atan2(p.y-L.y,p.x-L.x)},ROT_SPEED=1;
  const pts=new Map();let drag=null,pinch=null;
  svg.addEventListener('contextmenu',e=>e.preventDefault()); // le clic droit sert à déplacer, pas au menu du navigateur
  svg.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()}); // pas de défilement automatique au bouton du milieu
  svg.addEventListener('pointerdown',e=>{if(e.button>2)return;try{svg.setPointerCapture(e.pointerId)}catch(_){}
    const p=toLocal(e),node=nodeOf(e);pts.set(e.pointerId,p);spin=null; // un clic arrête l'élan du globe
    if(pts.size===1){
      const mode=e.pointerType==='mouse'&&e.button===2?(node?'node':'pan'):e.button===1?'pan':e.shiftKey?'rot':(mapGlobeOn||e.altKey)?'globe':'pan';
      // clic droit sur une planète ou une étoile : c'est tout le système qu'on déplace (on tient son étoile) ; sur une chaîne
      // seule, elle seule. ti : la chaîne tenue ; b : où elle est vue, et sur quelle face, avant qu'on la prenne
      const ni=mode==='node'?idx.get(node):-1,ti=ni<0?-1:planet(ni)?starOf(ni):ni;
      if(ti>=0)Object.assign(off[ti],{x:0,y:0});
      const b=ti<0?null:Pos(ti);if(ti>=0)Object.assign(sof[ti],{x:0,y:0}); // l'écart du système entre dans sa nouvelle place (place(), plus bas)
      drag={p,last:p,mode,node,ti,btn:e.button,moved:false,aLast:ang(p)};
      // prise en main : sa place devient celle d'où elle est (sur la même face du globe), sans écart
      if(ti>=0){const q=toBase(p);place(ti,b);drag.off={x:b.x-q.x,y:b.y-q.y}}}
    else if(pts.size===2){const [a,b]=[...pts.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:mapView.k,mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};drag=null}});
  svg.addEventListener('pointermove',e=>{const p=toLocal(e);
    if(pts.has(e.pointerId)){pts.set(e.pointerId,p);
      if(pinch&&pts.size===2){const [a,b]=[...pts.values()],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        zoomAt(mid.x,mid.y,pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d/mapView.k);panBy(mid.x-pinch.mid.x,mid.y-pinch.mid.y);pinch.mid=mid;return}
      if(drag){const dx=p.x-drag.p.x,dy=p.y-drag.p.y;
        if(!drag.moved&&Math.hypot(dx,dy)>4){drag.moved=true;hideTip();cancelAnimationFrame(anim);svg.classList.add(drag.mode==='node'?'moving':'grab');
          if(drag.mode!=='node')hover=null} // tourner ou déplacer la vue ne met pas les orbites en pause (même commencé sur une planète)
        if(drag.moved){
          // Rotation autour du logo, qui suit l'angle parcouru par la souris autour de lui. On cumule de petits pas,
          // ramenés entre −180° et 180°, pour ne pas sauter quand la souris passe à gauche du logo. Trop près du logo,
          // l'angle n'a pas de sens : on attend que la souris s'en éloigne.
          if(drag.mode==='rot'){const L=logoAt();if(Math.hypot(p.x-L.x,p.y-L.y)>12){const a=ang(p),d=((a-drag.aLast)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;
            drag.aLast=a;mapView.rot+=d*ROT_SPEED;touch();draw()}}
          // Globe : le point sous la souris suit la souris. Le geste vu à l'écran est ramené dans le repère de la carte (sans
          // la rotation à plat ni le zoom), puis en angle : traverser la moitié du cadre fait tourner le globe d'un radian.
          // Glisser à droite fait tourner autour de l'axe vertical, glisser vers le bas autour de l'axe horizontal.
          else if(drag.mode==='globe'){const v=rotV(p.x-drag.last.x,p.y-drag.last.y,-mapView.rot),gx=v.x/(mapView.k*W/2),gy=v.y/(mapView.k*H/2);
            // vitesse du geste (lissée), reprise au lâcher pour l'élan
            const now=performance.now(),dt=Math.max(.008,(now-(drag.lt||now-16))/1000);drag.lt=now;
            drag.vg={x:gx/dt*.6+(drag.vg?drag.vg.x*.4:0),y:gy/dt*.6+(drag.vg?drag.vg.y*.4:0)};
            if(Math.hypot(gx,gy)>1e-6){spinGlobe(gx,gy);touch();draw()}}
          else if(drag.mode==='pan')panBy(p.x-drag.last.x,p.y-drag.last.y);
          else{const i=drag.ti,q=toBase(p),s=toScreen({x:q.x+drag.off.x,y:q.y+drag.off.y}),m=R[i]*rkOf(mapView.k)+6,
              cl=(v,a,b)=>Math.min(Math.max(v,a),b); // une chaîne déplacée reste dans la partie visible de la carte
            place(i,toBase({x:cl(s.x,m,W-m),y:cl(s.y,m,H-m)}));touch();draw()}
          drag.last=p}
        return}}
    if(e.pointerType!=='mouse')return;
    const id=nodeOf(e);if(id!==hover){hover=id;draw()}
    if(id)showTip(e,tipHtml(id));else hideTip()});
  let clic={id:null,t:-1e9};
  const end=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(pts.size<2)pinch=null;
    // globe lâché en mouvement (dernier déplacement il y a moins de 90 ms) : il garde son élan (pas si l'on a demandé moins d'animations)
    if(drag&&e.type==='pointerup'&&drag.mode==='globe'&&drag.moved&&drag.vg&&performance.now()-drag.lt<90&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const v=Math.hypot(drag.vg.x,drag.vg.y),m=Math.min(1,6/(v||1));if(v>.15)spin={x:drag.vg.x*m,y:drag.vg.y*m}} // au plus 6 rad/s
    if(drag&&e.type==='pointerup'){
      if(!drag.moved&&drag.btn===0){const id=drag.node;if(e.timeStamp-clic.t>500)clic={id,t:e.timeStamp};select(id&&id!==mapView.sel?id:null,false)}
      else if(drag.moved&&drag.mode==='node'){const i=drag.ti; // place gardée pour les prochaines fois (celle de l'étoile pour un système)
        cfg.mapPins=cfg.mapPins||{};cfg.mapPins[ids[i]]={x:+(B[i].x/W).toFixed(4),y:+(B[i].y/H).toFixed(4),f:1};saveCfg(); // f : déplacé à la main (toutes les orbites sont désormais dans le plan de la galaxie ; gardé pour les anciennes places)
        notify({pins:Object.keys(cfg.mapPins).length});draw()}}
    if(!pts.size){drag=null;svg.classList.remove('grab','moving')}};
  svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
  // geste interrompu (capture perdue, fenêtre quittée en plein glisser) : on relâche tout, le geste suivant repart propre
  svg.addEventListener('lostpointercapture',end);
  const onBlur=()=>{if(!svg.isConnected){removeEventListener('blur',onBlur);return}if(!pts.size&&!drag)return;pts.clear();pinch=null;drag=null;svg.classList.remove('grab','moving')};
  addEventListener('blur',onBlur);
  svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&hover&&!pts.size){hover=null;draw()}hideTip()});
  // double-clic : la chaîne du premier clic, même si la carte s'est recadrée entre les deux
  svg.addEventListener('dblclick',e=>{const id=clic.id||nodeOf(e);if(id){hideTip();selChan=id;showTab('channel');return}const p=toLocal(e);zoomAt(p.x,p.y,1.8)});
  // la carte remplit la page, qui ne défile plus : la molette zoome directement (avec ou sans Ctrl, pincement du trackpad compris)
  svg.addEventListener('wheel',e=>{
    e.preventDefault();const p=toLocal(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*(e.deltaMode?.05:.0025)))},{passive:false});
  svg.addEventListener('keydown',e=>{const k=e.key;let done=true;
    if(k==='+'||k==='=')zoomAt(W/2,H/2,1.4);else if(k==='-'||k==='_')zoomAt(W/2,H/2,1/1.4);else if(k==='0')fitIds(null);else if(k==='c'||k==='C')recenter();
    else if(k.startsWith('Arrow'))panBy(k==='ArrowLeft'?60:k==='ArrowRight'?-60:0,k==='ArrowUp'?60:k==='ArrowDown'?-60:0);
    else if(k==='Escape'&&(mapView.sel||mapView.grp!=null||mapView.pair)){if(mapView.sel)select(null);else if(mapView.grp!=null)setGroup(null);else pair(null)}
    else if(k==='p'||k==='P'||k===' ')togglePause();else if(k==='g'||k==='G')toggleGlobe();else done=false;
    if(done)e.preventDefault()});
  // Au clavier, planète par planète : Tabulation entre dans la liste, les flèches passent à la chaîne suivante (de la plus regardée à la
  // moins regardée), Entrée ouvre sa fiche. Celle qui a le focus est entourée sur la carte et porte son nom, comme au survol.
  const touches=[...box.querySelectorAll('.mapk button')],liste=box.querySelector('.mapk');
  const viser=b=>{touches.forEach(t=>{t.tabIndex=t===b?0:-1});b.focus({preventScroll:true})};
  liste.addEventListener('keydown',e=>{const k=touches.indexOf(document.activeElement),d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(k<0)return;
    const b=d?touches[(k+d+touches.length)%touches.length]:e.key==='Home'?touches[0]:e.key==='End'?touches[touches.length-1]:null;if(b){viser(b);e.preventDefault();e.stopPropagation()}});
  liste.addEventListener('focusin',e=>{hover=e.target.dataset.c||null;draw()});
  liste.addEventListener('focusout',()=>{hover=null;draw()});
  liste.addEventListener('click',e=>{const c=e.target.dataset.c;if(c)select(c===mapView.sel?null:c,false)});
  if(foc)(touches.find(b=>b.dataset.c===foc)||svg).focus({preventScroll:true});
  // commandes appelées par React : boutons + − ⤢ ◎, « Aller à une chaîne », groupes, fiche
  // Lecture / pause du mouvement des orbites (bouton ⏯ ou touche P / Espace) ; le choix est gardé d'une visite à l'autre
  const togglePause=()=>{cfg.mapPause=!cfg.mapPause;draw();notify({paused:!!cfg.mapPause})}; // draw : le bandeau dit « en pause »
  // mode Globe : glisser fait tourner l'univers en 3D au lieu de déplacer la vue (gardé d'une visite à l'autre)
  const toggleGlobe=()=>{mapGlobeOn=!mapGlobeOn;svg.classList.toggle('globe',mapGlobeOn);notify({globe:mapGlobeOn});draw()};
  // 2.4.0, « Partager cette vue » : la scène que la carte montre à cet instant, pour l'image que React compose (lib/share-image.ts).
  // Positions vues de face à l'échelle 1 (globe et rotation à plat compris, ni zoom ni déplacement), rayons, couleurs, liens et leurs
  // viewers actifs en commun, ce qui est mis en avant (même ordre que focusSet, sans le survol). Ni photo, ni adresse, ni code.
  // Paire d'un fait marquant sans trait sur la carte (lien hors des plus forts de chaque chaîne) : ses communs sont ajoutés, pour
  // que l'image dise le vrai chiffre (ou son absence) ; les garde-fous (10 en commun, chat partagé) s'appliquent ensuite.
  function shareScene(){const turn=Math.min(1,2*Math.acos(Math.min(1,Math.abs(mapView.q[0])))/(20*Math.PI/180));
    const planets=ids.map((c,i)=>{const p=Pos(i),v=rotV(p.x-CX,p.y-CY,mapView.rot);
      return {name:c,x:CX+v.x,y:CY+v.y,r:R[i]*Math.pow(DP[i],.8*turn),color:colorOf(c),viewers:liveV(c),live:isLive(c),active:by.get(c).size,star:!!isStar[i]}});
    const links=edges.map(e=>({a:e.a,b:e.b,n:e.n})),sel=mapView.sel&&idx.has(mapView.sel)?mapView.sel:null;
    if(!sel&&PR&&PR.size===2){const [a,b]=[...PR];if(!eIdx.has(a+'>'+b))links.push({a,b,n:sharedCount(by.get(a),by.get(b))})}
    const focus=sel?{kind:'chaine',core:[sel],set:[sel,...nb[idx.get(sel)]]}
      :PR?{kind:'paire',core:[...PR],set:[...PR]}
      :mapView.grp!=null&&gl[mapView.grp]?{kind:'groupe',core:[gl[mapView.grp][0].id],set:gl[mapView.grp].map(x=>x.id)}
      :ST.size?{kind:'constellation',core:[...ST],set:[...STS]}
      :{kind:'carte',core:[],set:[...ids]};
    return {w:W,h:H,view,live:!showOff,game:gameSel==='*'?'':gameSel,since,planets,links,focus}}
  const api={scene:shareScene,togglePause,toggleGlobe,zoomIn:()=>zoomAt(W/2,H/2,1.5),zoomOut:()=>zoomAt(W/2,H/2,1/1.5),fit:()=>fitIds(mapView.grp==null?null:gl[mapView.grp].map(x=>x.id)),recenter,
    select:id=>select(id||null,true),find:id=>{mapView.grp=null;mapView.grpId=null;markGroups();select(id,true)},group:g=>setGroup(g),pair,
    // 2.2.0 : le HUD a changé de taille (Ma Constellation) : zones relues, et la vue d'ensemble recadrée dans le cadre utile
    zonesChanged:()=>{zt=-1e9;if(mapView.auto)cadre();else if(mapView.centre&&mapView.sel)centerOn(mapView.sel)},
    // 2.5.1 : paires au chat partagé probable (clés « a b », noms triés, calculées en React : lib/use-shared-chat.ts) : trait en pointillé
    sharedChat:keys=>{const K=new Set(keys);edges.forEach((e,i)=>{SC[i]=K.has(e.a<e.b?e.a+' '+e.b:e.b+' '+e.a)?1:0;if(!SC[i]&&!intro){lines[i].removeAttribute('stroke-dasharray');if(lines[i].__v)delete lines[i].__v['stroke-dasharray']}});draw()},
    stop:()=>{cancelAnimationFrame(radarRaf);radarRaf=0;cancelAnimationFrame(anim);if(mapStarsHook===starsHook)mapStarsHook=null}};
  const starsHook=()=>{readStars();draw()};mapStarsHook=starsHook;
  if(mapView.auto)Object.assign(mapView,(f=>({k:f.k,tx:f.tx,ty:f.ty}))(fitView(!!mapView.sel))); // 2.1.2 : vue d'ensemble dans le cadre utile
  svg.classList.toggle('globe',mapGlobeOn);markGroups();draw();renderInfo();notify({paused:!!cfg.mapPause,globe:mapGlobeOn,log:mapPassLog.map(x=>({...x})),pair:mapView.pair||null});
  // Largeur des noms mesurée avec la police de la page : si Roboto n'est pas encore chargée, on redessine une fois qu'elle l'est,
  // sinon les noms seraient placés avec la largeur d'une autre police et pourraient se toucher.
  if(document.fonts&&document.fonts.status!=='loaded'&&!renderMap.fontWait){renderMap.fontWait=true;
    document.fonts.ready.then(()=>{renderMap.fontWait=false;if(tab==='map'&&svg.isConnected)render()})}

  // ---------- fond radar : écran fixe, la carte bouge par-dessus ----------
  const rad=els.radar,cx=W/2,cy=H/2; // pas de hauteur fixée ici : le voile du radar suit la scène (CSS), sinon une couture apparaît quand elle grandit
  // bandeau « radar » en haut à gauche, et juste dessous le journal : le dernier abonnement, don de bits ou raid, quelques secondes
  rad.innerHTML=`<div class="radar-hud"><i></i>${esc(HUD)}<span class="act"></span><span class="hid"></span><span class="cap"></span></div><div class="radar-log" role="status"></div>`;
  {const hud=rad.querySelector('.radar-hud'),lg=rad.querySelector('.radar-log');if(hud&&lg)lg.style.top=(hud.offsetTop+hud.offsetHeight+6)+'px'}
  draw(); // affiche la rotation dans l'incrustation, maintenant qu'elle existe
  // ---------- activité en direct : la carte bat au rythme réel des chats ----------
  // Toutes les 10 s, l'animation relit la base, qui continue d'être mise à jour même quand la carte ne se redessine pas :
  // messages des 6 dernières minutes, viewers qui ont écrit, nouveaux venus, abonnements, bits et raids. Les signaux
  // restent discrets :
  // - un message dans le chat : le halo de la chaîne respire un peu et une onde fine s'étend à peine (pas de saut). Une
  //   grosse chaîne en reçoit des centaines par minute : le rythme suit la racine du débit, plafonné, pour que les petites
  //   restent visibles à côté des grosses. Tant que le chat est animé, le halo d'une étoile reste plus vif ;
  // - un vrai passage, à l'instant : quelqu'un qui écrivait chez A dans les 3 dernières heures écrit pour la première fois
  //   de la journée chez B ; un petit personnage marche sur le trait de A vers B (un arc s'ils ne sont pas reliés), une onde s'ouvre à
  //   l'arrivée, et le journal l'écrit (« Passage · A → B », regroupé s'il en arrive plusieurs) ;
  // - le trafic mesuré : de petites lueurs glissent le long des traits, dans chaque sens, d'autant plus souvent
  //   qu'il y a eu de passages mesurés dans ce sens (rejouées en continu, sans prétendre au moment ; arrêtées par la pause) ;
  // - quelqu'un qui écrit pour la première fois de la journée chez cette chaîne : un grain de lumière arrive en spirale
  //   et se fond dans la planète ;
  // - abonnement, subs offerts, bits, raid (chacun une seule fois, quand il arrive) : une figurine s'élève au-dessus de la chaîne (étoile,
  //   cadeau, gemme, fusée), avec le nombre ou le montant ; un raid arrive d'abord en fusée depuis la chaîne qui raide si elle est sur la
  //   carte, sinon depuis le bord. Le journal le reprend.
  const ACT_WIN=6*MIN,fxG=svg.querySelector('.mfx'),fxTop=svg.querySelector('.mtop'),actEl=rad.querySelector('.act');
  function readActivity(){
    const now=Date.now(),t0=now-ACT_WIN,msg=new Map(),rec=new Map(),fresh=new Map(),newU=new Map(); // newU : viewer -> présences toutes neuves (2 min)
    for(const m of Object.values(DB.minutes))if(m.t>=t0&&idx.has(m.c))msg.set(m.c,(msg.get(m.c)||0)+m.m);
    for(const c in curMin){const cm=curMin[c];if(cm&&cm.mt>=t0&&idx.has(c))msg.set(c,(msg.get(c)||0)+cm.m)} // minute en cours (mode « Ce navigateur »)
    for(const p of Object.values(DB.presence)){if(p.l<t0||!idx.has(p.c))continue;
      let s=rec.get(p.c);if(!s)rec.set(p.c,s=new Set());s.add(p.u);
      if(p.f>=t0){let f=fresh.get(p.c);if(!f)fresh.set(p.c,f=new Set());f.add(p.u)}
      if(p.f>=now-2*MIN){let a=newU.get(p.u);if(!a)newU.set(p.u,a=[]);a.push(p)}}
    // passages en direct : pour chaque première apparition récente chez B, la présence chez A qui la précède (même règle que flowsOf)
    const passes=[];if(newU.size){const prev=new Map();
      for(const p of Object.values(DB.presence))if(newU.has(p.u)&&idx.has(p.c)&&p.l>=now-3*HOUR-10*MIN){let a=prev.get(p.u);if(!a)prev.set(p.u,a=[]);a.push(p)}
      for(const [u,fresh2] of newU)for(const b of fresh2){if(!idx.has(b.c))continue;
        let best=null;for(const a of prev.get(u)||[]){if(a.c===b.c||a.f>=b.f)continue;const gap=b.f-a.l;if(gap<-10*MIN||gap>3*HOUR)continue;if(!best||a.l>best.l)best=a}
        if(!best)continue;const key=u+'|'+best.c+'|'+b.c+'|'+b.d;if(mapSeenPass.has(key))continue;passes.push({key,from:best.c,to:b.c})}}
    let total=0,sum=0;
    const ch=ids.map((c,i)=>{const perMin=(msg.get(c)||0)/(ACT_WIN/MIN),R=rec.get(c),nu=R?R.size:0;total+=perMin;
      const rate=perMin>0?Math.min(1.4,.12*Math.sqrt(perMin)):0;sum+=rate; // pulsations par seconde
      return {rate,pNew:nu?Math.min(.5,(fresh.has(c)?fresh.get(c).size:0)/nu):0}});
    if(sum>5)ch.forEach(x=>x.rate*=5/sum); // pas plus de 5 pulsations par seconde sur toute la carte
    const evs=(DB.events||[]).filter(e=>e.t>=now-2*MIN&&idx.has(e.c)&&/^(sub|gift|bits|raid)$/.test(e.type)&&!mapSeenEv.has(e.t+'|'+e.c+'|'+e.type));
    if(actEl)actEl.textContent=total>=.5?` · ${fmt(total)} msg/min`:' · calme';
    return {ch,evs,passes};
  }
  let act=readActivity(),actAt=performance.now(),Rt=liveR(),lastDraw=0; // Rt : taille visée de chaque icône (viewers en direct)
  // ---------- systèmes : les planètes tournent autour de leur étoile, les systèmes autour de Twitch ----------
  // Survoler une icône arrête toute la carte ; le système tenu à la main suit la souris. Les ceintures empêchent les
  // systèmes de se rattraper ; si deux se recouvrent quand même (déplacés à la main, cadre étroit), ils se contournent
  // d'un bloc, puis reviennent sur leur orbite ; deux icônes qui se croisent s'écartent un peu, puis reviennent sur leur
  // ellipse. Aucune ne passe sur le logo ni ne sort du cadre.
  function orbitStep(dt){
    // survolée, ou étoile (ou chaîne seule) tenue à la main : elle ne bouge pas, ce sont les autres qui la contournent
    const held=i=>ids[i]===hover||!!(drag&&drag.mode==='node'&&drag.ti===i),e=Math.min(1,dt*3),relax=Math.max(0,1-dt*.6);
    if(hover==null&&!mapView.sel&&!cfg.mapPause){ // sens inverse des aiguilles d'une montre, chaque ceinture à sa vitesse
      for(const i of BODY)mapAng.set(ids[i],angOf(i)-laneW[i]*dt);
      for(let i=0;i<n;i++)if(planet(i))mapKep.set(ids[i],(mapKep.get(ids[i])||0)-NM[i]*dt);
      pv++}
    // systèmes entiers : leur écart se résorbe lentement ; deux qui se recouvrent (à la même profondeur) s'écartent d'un bloc
    const relaxS=Math.max(0,1-dt*.35),eS=Math.min(1,dt*2);
    for(const i of BODY)if(!held(i)){sof[i].x*=relaxS;sof[i].y*=relaxS}
    const C=BODY.map(i=>{const p=view3(pt3(i),ID);return {i,x:p.x+sof[i].x,y:p.y+sof[i].y,z:p.z,r:bodyR(i)}}); // vue de face, quel que soit le globe
    // un système tenu à la main, puis un système placé à la main (épinglé), reste où il est : c'est l'autre qui s'écarte
    const fixd=i=>held(i)?2:pins[ids[i]]?1:0;
    for(let a=0;a<C.length;a++)for(let b=a+1;b<C.length;b++){const A=C[a],Bb=C[b],dx=Bb.x-A.x,dy=Bb.y-A.y,d=Math.hypot(dx,dy)||.01,m=A.r+Bb.r+8;
      if(d>=m||Math.abs(A.z-Bb.z)>.2)continue;
      const fa=fixd(A.i),fb=fixd(Bb.i),f=(m-d)*eS/d,wa=fa>fb?0:fb>fa?1:fa===2?0:.5,wb=fb>fa?0:fa>fb?1:fb===2?0:.5;
      sof[A.i].x-=dx*f*wa;sof[A.i].y-=dy*f*wa;sof[Bb.i].x+=dx*f*wb;sof[Bb.i].y+=dy*f*wb}
    for(let i=0;i<n;i++)if(!held(i)){off[i].x*=relax;off[i].y*=relax} // les écarts se résorbent : chacune revient sur son orbite
    // icônes : sur la vue de face (CP), jamais sur la vue tournée à la main
    const CP=ids.map((c,i)=>Can(i));
    for(let i=0;i<n;i++){const p=CP[i];
      for(let j=i+1;j<n;j++){const q=CP[j],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.01,m=R[i]+R[j]+6;if(d>=m||Math.abs(p.z-q.z)>.2)continue; // l'une devant l'autre : elles se croisent sans se gêner
        const f=(m-d)*e/d,wi=held(i)?0:held(j)?1:.5,wj=1-wi;off[i].x-=dx*f*wi;off[i].y-=dy*f*wi;off[j].x+=dx*f*wj;off[j].y+=dy*f*wj}
      if(held(i))continue;
      const lx=p.x-CX,ly=p.y-CY,ld=Math.hypot(lx,ly)||.01,lm=R[i]+LOGO/2+12;if(ld<lm&&Math.abs(p.z)<.2){/* nettement devant ou derrière la planète Twitch, elle passe devant ou derrière elle */off[i].x+=lx/ld*(lm-ld)*e;off[i].y+=ly/ld*(lm-ld)*e}
      // bords : ceux de l'ellipse de la vue d'ensemble (fitView), pas les coins du cadre, où sont posés les panneaux
      const u=bord(lx/(W/2),ly/(H/2)),mx=Math.max(.15,ELL-(R[i]+4)/(Math.min(W,H)/2));if(u>mx){off[i].x+=lx*(mx/u-1)*e;off[i].y+=ly*(mx/u-1)*e}}
  }

  // Tracé à l'apparition : quand on ouvre l'onglet ou qu'on change de filtre (pas aux rafraîchissements
  // automatiques), les liens se dessinent du centre de la carte vers l'extérieur, puis leur reflet et leur flèche paraissent.
  // (un tracé en cours est repris si la carte se redessine pendant ce temps, par exemple une fois la police chargée)
  const introKey=view+(showOff?'|off':'')+'|'+gameSel+'|'+(view==='sel'?[...picked].sort().join(','):''),introOn=introKey!==mapIntroKey||performance.now()-mapIntroAt<2600;mapIntroKey=introKey;if(introOn)mapIntroAt=performance.now();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return api;
  if(introOn){const far=Math.hypot(W,H)/2;intro={t0:null,delay:EC.map(c=>Math.min(1,Math.hypot((c.ax+c.bx)/2-CX,(c.ay+c.by)/2-CY)/far)*.9)};
    [...lines,...cases,...reflets].forEach(l=>l.setAttribute('opacity',0));svg.querySelector('.mar').setAttribute('opacity',0)}
  const items=[],queue=[],vis=i=>+(G[i].style.opacity||1);
  const mkEl=(tag,attrs,parent)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);setA(e,attrs);parent.appendChild(e);return e};
  const f1=v=>v.toFixed(1);
  // halo de chaque étoile : plus vif tant que son chat est animé, et un peu plus à chaque signal (hb, qui s'éteint en une seconde environ)
  const hb=new Float32Array(n),halo=parts.map(p=>p.glow),haloV=new Float32Array(n).fill(-1);
  const slots=ids.map(()=>new Set()); // places des figurines au-dessus de chaque chaîne (une nouvelle se pose au-dessus des autres)
  // onde autour d'une chaîne
  const wave=(i,now,col,R0,dur,al)=>{const c=mkEl('circle',{fill:'none',stroke:col},fxG);
    items.push({el:c,t0:now,dur,upd:u=>{const s=S[i];setA(c,{cx:f1(s.x),cy:f1(s.y),r:f1(s.r+3+u*R0),'stroke-width':(2.6*(1-u)+.8).toFixed(2),'stroke-opacity':(al*(1-u)*vis(i)).toFixed(3)})}})};
  // figurine qui suit un chemin (t de 0 à 1 -> point à l'écran), avec une courte traînée jaune ; bonds : elle marche en sautillant.
  // de, vers : part du chemin cachée par la planète de départ et celle d'arrivée
  const voyage=(now,dur,path,nom,h,bonds,de,vers,op,end)=>{if(!OBJ){if(end)end(now);return}const o=OBJ[nom],w=h*o.rapport,g=mkEl('g',{},fxTop),tr=[];
    for(let k=1;k<9;k++)tr.push([mkEl('circle',{r:f1((4.6-k*.4)*U/16),fill:'#ffc41e','fill-opacity':(.5*(1-k/9)).toFixed(2)},g),k]);
    const im=mkEl('image',{href:o.src,x:f1(-w/2),y:f1(bonds?-h*.94:-h/2),width:f1(w),height:f1(h)},g);
    items.push({el:g,t0:now,dur,end,upd:u=>{const a=de(),b=1-vers(),t=a+(b-a)*u,p=path(t),q=path(Math.min(1,t+.02));
      for(const [c,k] of tr){const z=path(Math.max(a,t-k*.018));setA(c,{cx:f1(z.x),cy:f1(z.y)})}
      setA(im,{transform:`translate(${f1(p.x)} ${f1(p.y-(bonds?Math.abs(Math.sin(u*dur/150))*.13*h:0))})${q.x<p.x?' scale(-1 1)':''}`});
      g.setAttribute('opacity',(Math.min(1,u*8,(1-u)*8)*op()).toFixed(3))}})};
  // chemin direct de la chaîne j à la chaîne i, en arc (pas de trait entre elles)
  const arc=(j,i,b)=>t=>{const A=S[j],B=S[i],dx=B.x-A.x,dy=B.y-A.y;return bz({ax:A.x,ay:A.y,bx:B.x,by:B.y,cx:(A.x+B.x)/2-dy*b,cy:(A.y+B.y)/2+dx*b},t)};
  const ecart=(i,j)=>Math.hypot(S[i].x-S[j].x,S[i].y-S[j].y)||1,bordDe=(i,j)=>()=>Math.min(.4,S[i].r/ecart(i,j)*.8);
  // Lueur : petit point doux qui glisse le long d'un trait, dans le sens d'un passage (back : de b vers a). Elle suit le
  // trait qui tourne avec les orbites, et pâlit avec lui quand une autre chaîne est mise en avant.
  const glint=(ei,back)=>{const e=edges[ei],from=back?e.b:e.a,c=mkEl('circle',{r:3.2,fill:'url(#mapdot)'},fxG),ia=idx.get(e.a),ib=idx.get(e.b);
    items.push({el:c,t0:performance.now(),dur:2600,upd:u=>{const p=along(ei,from,u),f=u<.15?u/.15:u>.85?(1-u)/.15:1,B=EB[ei];
      setA(c,{cx:f1(p.x),cy:f1(p.y),opacity:(.8*f*(B?1:.12)*Math.min(vis(ia),vis(ib))).toFixed(3)})}})};
  // débit de chaque sens (lueurs par seconde) : 0,75 pour le sens le plus fréquenté de la carte, le reste au prorata ;
  // au plus 6 par seconde sur toute la carte. TA : compteurs (deux par trait : a→b, puis b→a).
  const TR=new Float32Array(edges.length*2),TA=new Float32Array(edges.length*2);
  {const mP=Math.max(1,...edges.flatMap(e=>[passN(e.a,e.b),passN(e.b,e.a)]));edges.forEach((e,i)=>{TR[2*i]=.75*passN(e.a,e.b)/mP;TR[2*i+1]=.75*passN(e.b,e.a)/mP});
    const tot=TR.reduce((s,x)=>s+x,0);if(tot>6)for(let k=0;k<TR.length;k++)TR[k]*=6/tot;
    for(let k=0;k<TA.length;k++)TA[k]=Math.random()} // départs décalés : les lueurs ne partent pas toutes ensemble
  // passages arrivés presque ensemble : une seule ligne de journal (« PASSAGES · 2 × A → B · C → D »)
  const pend=new Map();let pendT=0;
  const notePassage=(a,b)=>{const k=a+'>'+b;pend.set(k,(pend.get(k)||0)+1);clearTimeout(pendT);pendT=setTimeout(()=>{
    const all=[...pend],many=all.length>1||all[0][1]>1,parts=all.slice(0,2).map(([k,nn])=>{const [x,y]=k.split('>');return `${nn>1?nn+' × ':''}${x} → ${y}`});pend.clear();
    journal(`Passage${many?'s':''} · ${parts.join(' · ')}${all.length>2?' · …':''}`);
    const t=Date.now();for(const [k,nn] of all.reverse()){const [from,to]=k.split('>');mapPassLog.unshift({t,from,to,n:nn})}mapPassLog.length=Math.min(mapPassLog.length,5);
    notify({log:mapPassLog.map(x=>({...x}))})},400)};
  // figurine qui s'élève au-dessus d'une chaîne, avec le nombre ou le montant dans une pilule, dans le style des noms
  const objet=(i,now,nom,texte,dur=2800)=>{if(!OBJ)return;let slot=0;while(slots[i].has(slot))slot++;slots[i].add(slot);
    const o=OBJ[nom],h=2.5*U,w=h*o.rapport,ph=1.55*U,g=mkEl('g',{class:'mpill'},fxTop);mkEl('image',{href:o.src,x:f1(-w/2),y:f1(-h-ph-2),width:f1(w),height:f1(h)},g);
    const tw=textWidth(texte,800,FAM,FS)+1.2*U;mkEl('rect',{x:f1(-tw/2),y:f1(-ph),width:f1(tw),height:f1(ph),rx:f1(ph/2)},g);mkEl('text',{x:0,y:f1(-ph/2+FS*.35),'text-anchor':'middle'},g).textContent=texte;
    items.push({el:g,t0:now,dur,end:()=>slots[i].delete(slot),upd:u=>{const s=S[i],a=Math.min(1,u*8,(1-u)*4);
      setA(g,{transform:`translate(${f1(s.x)} ${f1(s.y-s.r-.4*U-u*1.1*U-slot*(h+ph+4))})`,opacity:(a*Math.max(.35,vis(i))).toFixed(3)})}})};
  // nouveau viewer du jour : un grain de lumière arrive en spirale et se fond dans la planète
  const arrive=(i,now)=>{const th=Math.random()*2*Math.PI,e=mkEl('path',{d:'M-1.6 0H1.6M0 -1.6V1.6',stroke:'#fff','stroke-width':1.4,'stroke-linecap':'round'},fxTop);
    items.push({el:e,t0:now,dur:1000,end:t=>wave(i,t,MAP_CIEL.onde,.5*U,600,.6),upd:u=>{const s=S[i],k=1-(1-u)**2,a=th+.9*k,d=s.r+26*(1-k);
      setA(e,{transform:`translate(${f1(s.x+Math.cos(a)*d)} ${f1(s.y+Math.sin(a)*d)})`,'stroke-opacity':((u<.2?u/.2:1)*.9*vis(i)).toFixed(3)})}})};
  // journal sous le bandeau : le dernier événement, quelques secondes
  let logT=0;const journal=txt=>{const el=rad.querySelector('.radar-log');if(!el)return;const hud=rad.querySelector('.radar-hud');if(hud)el.style.top=(hud.offsetTop+hud.offsetHeight+6)+'px'; /* le bandeau a pu passer sur 2 lignes depuis */el.textContent=txt;el.classList.add('on');clearTimeout(logT);logT=setTimeout(()=>el.classList.remove('on'),4500)};
  // raid : une fusée part de la chaîne qui raide si elle est sur la carte, sinon du bord ; à l'arrivée, une onde et la figurine
  const raid=(i,now,nV,from)=>{const fi=from&&idx.has(from)?idx.get(from):-1,sur=fi>=0&&fi!==i,th=Math.random()*2*Math.PI;
    const land=t=>{wave(i,t,MAP_CIEL.or,3*U,1400,.9);hb[i]+=.5;objet(i,t,'fusee',`Raid${nV?' · '+fmt(nV):''}${from?' · de '+from:''}`,3400)};
    const bord=t=>{const s=S[i],D=s.r+14*U*(1-t);return {x:s.x+Math.cos(th)*D,y:s.y+Math.sin(th)*D}};
    voyage(now,sur?Math.min(3200,Math.max(1700,ecart(fi,i)*6)):1600,sur?arc(fi,i,.25):bord,'fusee',2.2*U,false,sur?bordDe(fi,i):()=>0,sur?bordDe(i,fi):()=>0,()=>sur?Math.min(vis(fi),vis(i)):vis(i),land);
    journal(`Raid${from?' '+deC(from):''} chez ${ids[i]}${nV?' · '+fmt(nV)+' viewers':''}`)};
  function fire(i,now,kind,o={}){
    if(kind==='msg'||kind==='new'){
      if(kind==='msg'){hb[i]+=.32;wave(i,now,MAP_CIEL.onde,1.25*U,1300,.8)}else arrive(i,now);
      return}
    if(kind==='pass'){const j=o.from;if(j==null||j===i)return;const ei=eIdx.get(ids[j]+'>'+ids[i]);notePassage(ids[j],ids[i]);
      const op=()=>(ei!=null&&!EB[ei]?.15:1)*Math.min(vis(i),vis(j));
      voyage(now,Math.min(5200,Math.max(2600,ecart(i,j)*9)),ei!=null?t=>along(ei,ids[j],t):arc(j,i,.3),'marcheur',1.95*U*Math.max(.85,Math.min(1.5,rkOf(mapView.k))),true,bordDe(j,i),bordDe(i,j),op,t=>wave(i,t,MAP_CIEL.or,1.25*U,900,.8));
      return}
    if(kind==='sub'||kind==='gift'){const nn=kind==='gift'?Math.max(1,o.n||1):1,don=kind==='gift';hb[i]+=.25;
      objet(i,now,don?'cadeau':'etoile',don?`${fmt(nn)} offert${nn>1?'s':''}`:'Abonné');
      journal(don?`${fmt(nn)} sub${nn>1?'s':''} offert${nn>1?'s':''} chez ${ids[i]}`:`Abonnement chez ${ids[i]}`);return}
    if(kind==='bits'){const nn=Math.max(1,o.n||1);hb[i]+=.2;objet(i,now,'gemme',`${fmt(nn)} bits`);journal(`${fmt(nn)} bits chez ${ids[i]}`);return}
    if(kind==='raid')raid(i,now,o.n||0,o.from||'')
  }
  // un événement compte comme « montré » quand il s'affiche (fire), pas quand il est programmé : si la carte se redessine
  // entre-temps (rafraîchissement, fenêtre agrandie), il est reprogrammé au lieu d'être perdu
  const schedule=now=>{for(const e of act.evs){const key=e.t+'|'+e.c+'|'+e.type;if(queue.some(q=>q.key===key))continue;
    queue.push({at:now+Math.random()*4000,i:idx.get(e.c),kind:e.type,n:e.n,from:e.from,key})}
    for(const p of act.passes||[]){if(queue.some(q=>q.key===p.key))continue;queue.push({at:now+Math.random()*4000,i:idx.get(p.to),kind:'pass',from:idx.get(p.from),key:p.key,pass:1})}};
  let last=performance.now();schedule(last);
  const loop=now=>{
    if(!svg.isConnected||tab!=='map'){radarRaf=0;return}
    const dt=Math.min((now-last)/1000,.1);last=now;
    if(now-actAt>10000){act=readActivity();actAt=now;schedule(now);Rt=liveR()}
    for(let i=0;i<n;i++)R[i]+=(Rt[i]-R[i])*Math.min(1,dt*1.5); // la taille suit en douceur les viewers en direct
    if(spin){spinGlobe(spin.x*dt,spin.y*dt);const k=Math.exp(-dt*2.6);spin.x*=k;spin.y*=k;if(Math.hypot(spin.x,spin.y)<.03)spin=null;touch()} // élan du globe
    // environ 30 images par seconde suffisent à une dérive lente. En pause, si rien ne bouge (ni survol, ni geste, ni élan, ni
    // intro, ni animation, ni taille qui se règle) et que l'état est celui de la dernière image, on ne repeint pas : mesuré avant
    // ce changement, la carte réécrivait environ 7 000 attributs par seconde même arrêtée.
    orbitStep(dt);
    const sig=hover+'|'+mapView.sel+'|'+starV+'|'+mapView.k+'|'+mapView.tx+'|'+mapView.ty+'|'+mapView.rot+'|'+mapView.q.join(',')+'|'+pv+'|'+mapGlobeOn;
    const idle=cfg.mapPause&&!drag&&!spin&&!intro&&!items.length&&sig===drawnSig&&!R.some((r,i)=>Math.abs(Rt[i]-r)>.01);
    if(now-lastDraw>33&&!idle){lastDraw=now;drawnSig=sig;draw()}
    act.ch.forEach((c,i)=>{if(c.rate&&Math.random()<c.rate*dt)fire(i,now,Math.random()<c.pNew?'new':'msg')});
    for(let q=queue.length-1;q>=0;q--)if(queue[q].at<=now){const e=queue.splice(q,1)[0];(e.pass?mapSeenPass:mapSeenEv).add(e.key);fire(e.i,now,e.kind,e)}
    // trafic mesuré : lueurs le long des traits, dans chaque sens, au rythme des passages mesurés (arrêtées par la pause)
    if(!cfg.mapPause)for(let k=0;k<TA.length;k++){if(!TR[k])continue;TA[k]+=TR[k]*dt;if(TA[k]>=1){TA[k]-=1;glint(k>>1,k&1)}}
    // halos des étoiles : plus vifs tant que le chat est animé (jusqu'à 0,7 pulsation par seconde) et un instant à chaque signal
    const hk=Math.exp(-dt*2.5);
    for(let i=0;i<n;i++){hb[i]*=hk;const el=halo[i];if(!el)continue;const v=Math.min(1,.7+.3*Math.min(1,act.ch[i].rate/.7)+hb[i]);
      if(Math.abs(v-haloV[i])>.01){haloV[i]=v;el.style.opacity=v.toFixed(2)}}
    for(let q=items.length-1;q>=0;q--){const it=items[q],u=(now-it.t0)/it.dur;if(u>=1){it.el.remove();items.splice(q,1);if(it.end)it.end(now)}else it.upd(u)}
    if(intro){if(intro.t0==null)intro.t0=now;const t=(now-intro.t0)/1000;
      if(t>2.6){[...lines,...cases].forEach(l=>{l.removeAttribute('opacity');l.removeAttribute('stroke-dasharray');l.removeAttribute('stroke-dashoffset')});reflets.forEach(l=>l.removeAttribute('opacity'));svg.querySelector('.mar').removeAttribute('opacity');lines.forEach(l=>{if(l.__v)delete l.__v['stroke-dasharray']});intro=null;draw()}
      else lines.forEach((l,i)=>{const d=intro.delay[i],u=Math.max(0,Math.min(1,(t-d)/.9)),L=l.getTotalLength();
        const da={opacity:u>0?1:0,'stroke-dasharray':L.toFixed(1),'stroke-dashoffset':(L*(1-u)**3).toFixed(1)};setA(l,da);setA(cases[i],da); /* le liseré se trace avec son trait */reflets[i].setAttribute('opacity',Math.max(0,Math.min(1,(t-d-.6)/.6)).toFixed(2))});if(intro)svg.querySelector('.mar').setAttribute('opacity',Math.max(0,Math.min(1,(t-1.6)/.6)).toFixed(2))}
    radarRaf=requestAnimationFrame(loop)};
  radarRaf=requestAnimationFrame(loop);
  return api};
  send();
}

/* ---------- rendus des onglets ---------- */

// Chaînes en live d'abord, de la plus regardée à la moins regardée, puis les autres dans l'ordre de la liste
function liveFirst(list){const L=c=>!!(info[c]&&info[c].live);
  return [...list.filter(L).sort((a,b)=>(info[b].v||0)-(info[a].v||0)),...list.filter(c=>!L(c))]}
// Paires « en personnes-jours » d'Audiences (lib/rollup-pairs.ts, par renderAudiences) : lues sur les PAIR_MAX chaînes qui en ont le plus,
// et retenues seulement avec au moins PAIR_MIN viewers actifs en commun une même journée : classées par part commune, deux petites
// chaînes avec 1 viewer commun sur 3 passaient devant tout le monde.
const PAIR_MAX=25,PAIR_MIN=10;

// Followers de chaque chaîne, premier et dernier relevé de la période : un relevé par jour gardé sans limite (daily_followers), et les
// relevés d'état de ce navigateur (un par heure, 60 jours) pour aujourd'hui et pour le début exact d'une période courte.
// label : « depuis le 23 nov. » quand aucun relevé ne remonte au début demandé.
function followerSpan(){
  const R=sumRows('daily_followers','d,c,fol,t'),from=periodStart(),S=new Set(shown()),chans=new Map();let first=Infinity;
  const add=(c,t,fol)=>{if(fol==null||!S.has(c))return;let o=chans.get(c);if(!o)chans.set(c,o={a:null,b:null});
    if(!o.a||t<o.a.t)o.a={t,fol};if(!o.b||t>o.b.t)o.b={t,fol};if(t<first)first=t};
  for(const c of S)for(const x of metaList(c))if(x.t>=from)add(c,x.t,x.fol);
  if(R)for(const r of R.rows)add(r.c,+r.t,+r.fol);
  return {chans,label:isFinite(first)?sinceLabel(dayKey(first)):''}}

// Phase 3 : Top Streamers - analyse des viewers, heures de stream, croissance
function topStreamersData(q,fol){
  // Indexer les viewers snapshot par chaîne
  const viewersByChan={};
  for(const s of q.snaps){
    if(!s.live) continue;
    if(!viewersByChan[s.c]) viewersByChan[s.c]=[];
    viewersByChan[s.c].push(s.v);
  }

  // Heures de stream : tranches de 2 min avec un relevé en live, pauses entre deux lives exclues
  const hoursByChan={};
  const slots={};for(const s of q.snaps)if(s.live)(slots[s.c]=slots[s.c]||new Set()).add(Math.floor(s.t/SLOT));
  for(const c in slots)hoursByChan[c]=slots[c].size*2/60;

  // Calculer les jours actifs par chaîne
  const daysByChan={};
  for(const p of q.pres){
    if(!daysByChan[p.c]) daysByChan[p.c]=new Set();
    daysByChan[p.c].add(p.d); // une présence porte déjà son jour (p.d), pas d'horodatage

  }

  const shownList=shown();

  const rows=[];
  for(const c of shownList){
    const views=viewersByChan[c]||[];
    const avgV=views.length>0?views.reduce((a,b)=>a+b,0)/views.length:info[c]?.v||0;
    const peakV=views.length>0?Math.max(...views):info[c]?.v||0;
    const hours=hoursByChan[c]||0;
    const activeDays=daysByChan[c]?.size||0;

    // Croissance des followers entre le premier et le dernier relevé de la période (au moins 20 h d'écart, comme followersData ; une demi-heure
    // sur « Aujourd'hui », qui n'en a pas davantage : ce qui a été gagné depuis le premier relevé du jour).
    // Avant le 26/11 elle comparait les subs du premier et du dernier jour (une chaîne passant de 1 à 1790 subs affichait 179000 %).
    // growthBase : followers au premier relevé, la base du pourcentage (le tableau de bord n'affiche rien sous 100).
    let growth=null,growthBase=null;
    const f=fol.chans.get(c);
    if(f&&f.b.t-f.a.t>=(period==='today'?HOUR/2:20*HOUR)){
      growthBase=f.a.fol;
      if(growthBase>0)growth=(f.b.fol-growthBase)/growthBase*100;
    }

    // résumés quotidiens : la vraie période (7 jours, 30 jours, Tout)
    const x=q.roll&&q.roll.chans.get(c),L=x&&x.live&&x.live.snaps?x.live:null;

    rows.push({
      ...who(c),
      viewers: Math.round(L?L.vsum/L.snaps:avgV),
      peakViewers: Math.round(L?x.peak||0:peakV),
      hours: Math.round((L?L.min/60:hours)*10)/10,
      growth: growth,
      growthBase: growthBase,
      activeDays: x?x.activeDays:activeDays
    });
  }

  return rows.filter(r=>r.viewers>0).sort((a,b)=>b.viewers-a.viewers);
}

// Communautés les plus impliquées : classées par la part des viewers qui écrivent chaque minute, puis par les messages pour
// 1 000 viewers (décision du 27/11, CALCULS.md). Subs, bits et raids sont montrés à part et ne comptent pas dans le classement
// (avant, les viewers d'un raid étaient additionnés aux subs). Sous INV_MIN viewers en moyenne, deux bavards suffisaient à passer devant.
const INV_MIN=50,INV_LIVE=10; // INV_LIVE : minutes de live au moins
function investedCommunitiesData(q){
  const rows=[];
  for(const c of shown()){
    const p=partOf(q,c);if(!p||p.liveMin<INV_LIVE||p.avgV<INV_MIN)continue;
    const ev=q.events.filter(e=>e.c===c),sum=(...t)=>ev.filter(e=>t.includes(e.type)).reduce((s,e)=>s+e.n,0),raids=q.raids.filter(e=>e.c===c);
    const x=q.roll&&q.roll.chans.get(c),subs=x&&x.ev?x.ev.sub+x.ev.gift:sum('sub','gift');
    rows.push({...who(c),viewers:p.avgV,perMin:p.perMin,msgK:p.msgK,subs,subsK:subs/p.avgV*1000,bits:x&&x.ev?x.ev.bits:sum('bits'),
      raidsReceived:raids.length,raidsViewers:raids.reduce((s,e)=>s+(e.n||0),0)});
  }
  return rows.sort((a,b)=>b.perMin-a.perMin||b.msgK-a.msgK);
}
// « Par chaîne » : le rang de la chaîne c dans ce même classement (même liste, même période), ou pourquoi
// elle n'y est pas. '' : chaîne hors de la liste affichée.
function investedRankLabel(q,c){
  if(!shown().includes(c))return '';
  const list=investedCommunitiesData(q),i=list.findIndex(r=>r.c===c);
  if(i>=0)return list.length===1?'seule chaîne classée':`${i?i+1+'e':'1re'} sur ${list.length} chaînes classées`;
  const p=partOf(q,c);if(!p)return 'non classée : aucun live relevé sur la période';
  return 'non classée : '+[p.liveMin<INV_LIVE&&`moins de ${INV_LIVE} minutes de live`,p.avgV<INV_MIN&&`moins de ${INV_MIN} viewers en moyenne`].filter(Boolean).join(', ');
}

// Bandeau des raids reçus par les chaînes suivies. Aucun sur « Aujourd'hui » : les derniers relevés, et le bandeau le dit.
function raidTickerData(q){
  const S=new Set(shown()),pick=list=>list.filter(e=>e.type==='raid'&&S.has(e.c)).sort((a,b)=>b.t-a.t).slice(0,15);
  let list=pick(q.raids),older=false;
  if(!list.length&&period==='today'){list=pick(DB.events);older=list.length>0}
  loadAvatars(list.map(r=>String(r.from||'').toLowerCase()).filter(Boolean));
  return {older,rows:list.map(r=>({t:r.t,from:r.from?{...who(String(r.from).toLowerCase()),name:String(r.from)}:null,to:who(r.c),n:r.n||0,ago:ago(r.t)}))};
}

// Vue d'ensemble : activité de la période, journée en cours (« Jour par jour ») et direct (« En ce moment »).
// Pic de viewers simultanés : les relevés d'un même passage du collecteur portent la même heure t. On additionne les viewers de
// chaque passage (une chaîne comptée une fois, même relevée en double après une resynchronisation), puis on garde le plus grand
// total ; à égalité, le plus ancien. Même règle que la fonction SQL build_daily_network_peak.
function networkPeak(snaps){
  const by=new Map();for(const s of snaps){if(!s.live)continue;let m=by.get(s.t);if(!m)by.set(s.t,m=new Map());m.set(s.c,s.v)}
  let peak=null,peakAt=null;
  for(const [t,m] of by){let v=0;for(const x of m.values())v+=x;if(peak==null||v>peak||(v===peak&&t<peakAt)){peak=v;peakAt=t}}
  return {peak,peakAt};
}
// Activité de la période : les chiffres « nombre annoncé » et ce que les relevés couvrent vraiment. partial : la période demandée
// commence plus de 30 min avant le début commun des relevés détaillés (rétention courte) : les chiffres ne la couvrent pas toute.
const PARTIAL_MIN=30*MIN,GAP_SHOWN=15*MIN;
function activityData(q){
  const S=new Set(shown()),lived=new Set();for(const s of q.snaps)if(s.live&&S.has(s.c))lived.add(s.c);
  let {peak,peakAt}=networkPeak(q.snaps);const now=Date.now(),R=q.roll;
  let livedN=q.snaps.length?lived.size:null,rolled=false,livedRolled=false,peakSince='';
  if(R){
    const det=DB.snaps.filter(s=>s.t>=R.detailFromMs&&S.has(s.c));
    // pic : le plus haut des journées résumées (network_history) et du détail depuis detailFrom
    const past=(R.net?R.net.days:[]).filter(x=>x.d>=R.d0&&x.d<R.detailFrom&&x.peak!=null);
    if(past.length){({peak,peakAt}=networkPeak(det));rolled=true;
      const d1=past.reduce((a,x)=>x.d<a?x.d:a,past[0].d);if(R.net.days.some(x=>x.d>=R.d0&&x.d<d1))peakSince=`depuis le ${shortDay(d1)}`;
      for(const x of past)if(peak==null||x.peak>peak){peak=x.peak;peakAt=x.peakAt}}
    const l=new Set(det.filter(s=>s.live).map(s=>s.c));let known=false;
    for(const [c,x] of R.chans)if(x.live){known=true;if(x.live.min>0)l.add(c)}
    if(known){livedN=l.size;livedRolled=true}
  }
  const first=period==='all'?rollFirst():'',asked=period==='all'?(first?parisMidnight(Date.parse(first+'T12:00:00Z')):0):periodStart();
  const last=Math.max(maxOf(q.snaps,s=>s.t),maxOf(q.mins,m=>m.t)),hasData=isFinite(last);
  const gap=hasData?listenGaps([...S],q.t0).reduce((s,[a,b])=>s+b-a,0):0;
  return {from:hasData&&q.t0?q.t0:null,to:hasData?(liveData()?now:last):null,
    partial:hasData&&!!asked&&q.t0-asked>PARTIAL_MIN,asked:period==='today'?1:period==='7d'?7:period==='30d'?30:period==='90d'?90:null,
    peak,peakAt,lived:livedN,followed:S.size,rolled,livedRolled,peakSince,livedSince:livedRolled?R.liveSince:'',
    liveNow:hasApi()&&liveData()?[...S].filter(c=>info[c]&&info[c].live).length:null,gapMs:gap>GAP_SHOWN?gap:0};
}
// Journée en cours, pour « Jour par jour » : sans la période, comme les journées passées (fonction SQL
// network_history), mais seulement les chaînes encore suivies. Viewers actifs exacts (empreintes distinctes), messages,
// chaînes avec des messages, pic simultané.
// veille : la journée d'hier, prise dans le détail tant que la nuit ne l'a pas résumée.
function todayData(veille=false){
  const now=Date.now(),t0=veille?yesterdayStart(now):parisMidnight(now),t1=veille?parisMidnight(now):Infinity,d=dayKey(t0),F=new Set(cfg.chans),users=new Set(),chans=new Set();let msgs=0;
  for(const p of Object.values(DB.presence))if(p.d===d&&F.has(p.c))users.add(p.u);
  const add=m=>{if(m.t>=t0&&m.t<t1&&F.has(m.c)){msgs+=m.m;chans.add(m.c)}};
  Object.values(DB.minutes).forEach(add);for(const c in curMin){const cm=curMin[c];if(cm)add(minuteRec(c,cm))}
  const {peak,peakAt}=networkPeak(DB.snaps.filter(s=>s.t>=t0&&s.t<t1&&F.has(s.c))),none=!users.size&&!chans.size;
  return {d,at:now,peak,peakAt,actives:none?null:users.size,msgs:none?null:msgs,chans:none?null:chans.size};
}
// « En ce moment » : le direct, jamais la période. state : ok, noapi (pas d'API Twitch), off (collecteur hors ligne ou écoute
// arrêtée), stale (relevé de l'API trop vieux ou en erreur), loading (premier chargement). Un vieux relevé n'est pas le direct.
const LIVE_STALE=6*MIN,RISE_SPAN=30*MIN,RISE_TOL=4*MIN,RISE_MIN=100,WRITE_SPAN=10*MIN,MPM_SPAN=5*MIN;
function liveNowData(){
  const now=Date.now(),list=shown(),cl=cfg.mode==='cloud',st=cloud.status,seen=cl&&st&&st.last_seen?+st.last_seen:null;
  let last=null;for(const s of DB.snaps)if(s.live&&(last==null||s.t>last))last=s.t;
  const base={state:'ok',mode:cfg.mode,at:last,seen,followed:list.length,live:0,games:[],rising:[],eligible:0,young:0,history:false};
  const waiting=isCloud()&&!st&&cloud.syncing;
  if(!hasApi())return {...base,state:waiting?'loading':'noapi'};
  if(!liveData())return {...base,state:waiting?'loading':'off'};
  const api=cl?st&&st.api:apiState;
  if(!cl&&!api)return {...base,state:'loading'}; // « Ce navigateur » : l'écoute vient de démarrer, Twitch n'a pas encore répondu
  const live=list.filter(c=>info[c]&&info[c].live);
  if((api&&api!=='ok')||(live.length&&(last==null||now-last>LIVE_STALE)))return {...base,state:'stale'};
  const at=live.length?last:seen||now; // heure du dernier passage de l'API (sans chaîne en live : dernier signal du collecteur)
  // jeux : viewers en direct cumulés des chaînes suivies ; « écrivent » : empreintes distinctes, dernier message dans les 10 min
  const G=new Map(),gameOf=new Map();
  for(const c of live){const g=info[c].g||UNKNOWN;gameOf.set(c,g);let o=G.get(g);if(!o)G.set(g,o={g,chans:[],viewers:0,users:new Set()});o.chans.push(c);o.viewers+=info[c].v||0}
  for(const p of Object.values(DB.presence)){if(p.l<now-WRITE_SPAN)continue;const g=gameOf.get(p.c);if(g!=null)G.get(g).users.add(p.u)}
  const games=[...G.values()].sort((a,b)=>b.viewers-a.viewers||b.chans.length-a.chans.length||a.g.localeCompare(b.g))
    .map(o=>({g:o.g===UNKNOWN?'Jeu non précisé':o.g,chans:o.chans.sort((a,b)=>(info[b].v||0)-(info[a].v||0)).slice(0,4).map(who),n:o.chans.length,viewers:o.viewers,wrote:o.users.size}));
  // streamers montants : viewers du dernier passage contre le relevé le plus proche d'il y a 30 min (à 4 min près), du même live
  const ref=at-RISE_SPAN,before=new Map();let history=false;
  for(const s of DB.snaps){if(s.t<=ref+RISE_TOL)history=true;if(!s.live||Math.abs(s.t-ref)>RISE_TOL)continue;const o=before.get(s.c);if(!o||Math.abs(s.t-ref)<Math.abs(o.t-ref))before.set(s.c,s)}
  const recent=new Map(),addM=m=>{if(m.t>=now-MPM_SPAN)recent.set(m.c,(recent.get(m.c)||0)+m.m)};
  Object.values(DB.minutes).forEach(addM);for(const c in curMin){const cm=curMin[c];if(cm)addM(minuteRec(c,cm))}
  let young=0,eligible=0;const rising=[];
  for(const c of live){const I=info[c];
    if(I.since&&at-I.since<RISE_SPAN){young++;continue}
    const p=before.get(c);if(!I.since||!p||p.t<I.since||p.v<RISE_MIN)continue;
    eligible++;const gain=I.v-p.v;if(!(gain>0))continue;
    let raidAt=null;for(const e of DB.events)if(e.type==='raid'&&e.c===c&&e.t>=ref&&e.t<=now&&(raidAt==null||e.t>raidAt))raidAt=e.t;
    rising.push({...who(c),game:I.g&&I.g!==UNKNOWN?I.g:'',v:I.v,v30:p.v,gain,rate:gain/p.v,mpm:(recent.get(c)||0)/(MPM_SPAN/MIN),raidAt})}
  rising.sort((a,b)=>b.rate-a.rate||b.gain-a.gain);
  return {...base,at,live:live.length,games,rising,eligible,young,history};
}

// « Aujourd'hui », heure par heure, pour « Heure par heure » et les mini-barres : messages et chaînes qui en ont eu, viewers actifs (à
// l'heure de leur premier message du jour) et pic de viewers. null : rien de connu (pas d'écoute, ou rien de relevé de la journée).
function hoursData(){
  const list=shown(),S=new Set(list),H=todayHours(list),ax=stepAxis(''),msgs=H.T.map(()=>0),chans=H.T.map(()=>new Set());
  const all=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)all.push(minuteRec(c,cm))}
  for(const m of all){if(m.t<ax.t0||!S.has(m.c))continue;const i=ax.at(m.t);if(i<H.T.length){msgs[i]+=m.m;chans[i].add(m.c)}}
  const any=msgs.some(x=>x>0)||H.actives.some(x=>x>0);
  return H.T.map((t,i)=>{const known=any&&(!H.deaf[i]||msgs[i]>0||H.actives[i]>0);
    return {k:t.k,court:t.court,long:t.long,deaf:H.deaf[i],peak:H.peak[i],msgs:known?msgs[i]:null,actives:known?H.actives[i]:null,chans:known?chans[i].size:null}})}
// « Actifs dans 2 chats ou plus » sur la période : personnes distinctes qui, une même journée, ont écrit dans deux chats ou plus
// (esquisse « *2 »), sur tous les viewers actifs des mêmes journées (« * »), journées terminées, ± 2,3 %. null : « Aujourd'hui », ou pas
// (encore) lu ; n null : aucune journée de la période ne porte ce résumé.
// La première ligne de la fenêtre donne déjà la date utile, sans autre lecture.
function twoChatDays(){
  return rowsEntry('daily_hll','d','&c=eq.*2','d.asc',dayKey(Date.now()))
}
function twoChats(){
  if(!isCloud()||period==='today')return null;
  const R=twoChatDays();if(!R.rows)return null;
  const none={n:null,base:null,label:''};if(!R.rows.length)return none;
  const from=R.rows[0].d,p=sumReach(['*','*2'],from);if(!p)return null;
  const n=p.n.get('*2'),base=p.n.get('*');
  return n>=0&&base>0?{n,base,label:sinceLabel(from)}:none}

// Vue d'ensemble : l'ancien code calcule, React affiche (événement « legacy:overview », voir app/src/legacy/bridge.ts).
// Amorcer les lectures indépendantes ensemble. Les réponses intermédiaires ne
// doivent pas relancer les calculs sur le détail pendant la lecture du résumé.
function overviewPending(){
  const roll=rollEntry();if(!roll)return false;
  if(period==='all')rollFirst();
  const e=twoChatDays();
  const reach=e.rows?.length?reachEntry(['*','*2'],reachDays(e.rows[0].d)):null;
  return (roll.busy&&!roll.data)||(e.busy&&!e.rows)||!!(reach?.busy&&!reach.rows)
}
function renderOverview(q){
  const users=usersBy(q.pres,p=>p.c),allU=new Set(q.pres.map(p=>p.u)),now=Date.now();
  const msgs=q.mins.reduce((s,m)=>s+m.m,0);const {multi}=flowsOf(q.pres,q.sw);
  const subs=q.events.filter(e=>e.type==='sub'||e.type==='gift').reduce((s,e)=>s+e.n,0);
  // la période journée par journée (résumés, aujourd'hui compris), au pas de la période : mini-courbe et graphiques de Trafic
  const R=dayRows(),tr=stepTrend(shown(),R),pas=window.periodes.PAS_DE[period];
  if(tr.trend&&(pas==='semaine'||pas==='mois'))tr.label=`messages par jour en moyenne, ${window.periodes.PAS_DIT[pas]}`;
  // chiffres « dans le chat » du bloc d'activité (ceux « sur Twitch » viennent de activityData) ; le temps d'écoute ignore la
  // période : il est dans le détail de la pilule d'état (statusOf)
  const kpis=[{label:'Viewers actifs uniques',value:fmt(allU.size),hint:'ont écrit au moins un message'},
    {label:'Actifs dans 2 chats ou plus',value:fmt(multi),hint:allU.size?pct(multi/allU.size)+' du total':'',part:allU.size?multi/allU.size:null},
    {label:'Messages',value:fmt(msgs),trend:tr.trend,trendLabel:tr.label,hint:'au total'},
    {label:'Abonnements et subs offerts',value:fmt(subs),hint:'annoncés dans le chat'}];
  // viewers qui ont écrit depuis le début du live en cours (et pas sur toute la période choisie, qui peut faire 30 jours) :
  // on les compare à la moyenne des viewers depuis le début du live, et pas aux viewers du moment : sur un long live
  // (marathon de 24 h), l'audience tourne et chute en fin de live, et le rapport dépassait 100 %.
  const liveU=new Map();for(const p of Object.values(DB.presence)){const I=info[p.c];if(I&&I.live&&I.since&&p.l>=I.since){let s=liveU.get(p.c);if(!s)liveU.set(p.c,s=new Set());s.add(p.u)}}
  const liveAvgV=c=>{const I=info[c],vs=DB.snaps.filter(s=>s.c===c&&s.live&&s.t>=I.since);return vs.length?vs.reduce((s,x)=>s+x.v,0)/vs.length:I.v};
  const peak=new Map();for(const s of q.snaps)if(s.live&&!(peak.get(s.c)>=s.v))peak.set(s.c,s.v); // viewers max relevés sur la période
  const channels=liveFirst(shown()).map(c=>{const I=info[c]||{},U=users.get(c);
    const x=q.roll&&q.roll.chans.get(c);
    return {...who(c),langs:langsOf(c),live:I.live===true?true:I.live===false?false:null,game:I.live?I.g||'':'',title:I.live?I.ti||'':'',
      // période d'après les résumés, à part : l'export général porte la plage du détail (peak, uniq, msgs)
      roll:x?{peak:x.peak,uniq:x.actives,msgs:x.msgs}:null,
      viewers:I.live?I.v:null,peak:peak.has(c)?peak.get(c):null,uniq:U?U.size:0,msgs:q.mins.filter(m=>m.c===c).reduce((s,m)=>s+m.m,0),
      recent:liveData()?q.mins.filter(m=>m.c===c&&m.t>=now-5*MIN).reduce((s,m)=>s+m.m,0)/5:null,
      wrote:I.live&&I.v&&liveU.has(c)?liveU.get(c).size/liveAvgV(c):null}});
  // Partager les journées seulement au sein de cet instantané. Le rendu suivant
  // peut inclure une nouvelle minute, une autre sélection ou un résumé tardif.
  const long=period!=='today'&&isCloud()&&R.full?R:null;
  const lazy=fn=>{let done=false,value;return ()=>{if(!done){value=fn();done=true}return value}};
  // Trafic : les 8 chaînes qui ont le plus écrit sur la période
  const msgBy=new Map();for(const r of R.rows)msgBy.set(r.c,(msgBy.get(r.c)||0)+(+r.total_messages||0));
  const withMsg=shown().filter(c=>msgBy.get(c)>0);
  const top=(withMsg.length?withMsg:liveFirst(shown())).sort((a,b)=>(msgBy.get(b)||0)-(msgBy.get(a)||0)).slice(0,8);
  const chartOf={shown:top.length,total:shown().length};
  const curves=lazy(()=>volumeCharts(top,R)),volLabel=R.full?sinceLabel(R.first):periodInfo().detail.mins;
  $('t-overview').innerHTML='';
  // la période d'après les résumés ; null : « Aujourd'hui », ou résumés pas (encore) lus, et les blocs montrent alors le détail.
  // subs null : aucune journée résumée ne porte les abonnements
  const evs=q.roll?[...q.roll.chans.values()].filter(x=>x.ev):[];
  const roll=q.roll?{subs:evs.length?evs.reduce((s,x)=>s+x.ev.sub+x.ev.gift,0):null,dates:q.roll.evSince||q.roll.dates,liveSince:q.roll.liveSince,evSince:q.roll.evSince}:null;
  const fol=lazy(followerSpan),brand=lazy(()=>brandOf(q));
  const data={kpis,channels,roll,provisional:isCloud()&&!cloud.last,hasApi:hasApi(),chartOf,volLabel,heures:period==='today'?hoursData():null,
    deux:period==='today'?null:twoChats(),raids:raidTickerData(q),activity:activityData(q),today:todayData(),
    hier:isCloud()&&period!=='today'?todayData(true):null,now:liveNowData()};
  // Les panneaux et rapports lisent ces champs à la demande.
  const deferred={
    msgChart:()=>curves().msgs,viewerChart:()=>curves().viewers,
    folSince:()=>fol().label,topStreamers:()=>topStreamersData(q,fol()),
    investedCommunities:()=>investedCommunitiesData(q),followers:()=>followersData(q,long),
    part:()=>partData(q,long),mod:()=>modData(q),brand:()=>brand().brand,brandWide:()=>brand().brandWide
  };
  for(const [key,read] of Object.entries(deferred))Object.defineProperty(data,key,{enumerable:true,get:lazy(read)});
  window.dispatchEvent(new CustomEvent('legacy:overview',{detail:data}));
}

// Onglet « Par chaîne » : l'ancien code calcule, React affiche (événement « legacy:channel », voir app/src/legacy/bridge.ts).
const nn=x=>typeof x==='number'&&isFinite(x)?x:null; // NaN et Infinity deviennent null pour React
const when=t=>dayLbl(t)+' '+hhmm(t);
// tendance des messages pour une mini-courbe : par heure sur 2 jours ou moins, sinon par jour (60 points au plus)
function msgTrend(mins){
  const now=Date.now(),tMin=mins.length?minOf(mins,m=>m.t):now,step=now-tMin<=2*DAY?HOUR:DAY,nB=Math.min(60,Math.floor((now-tMin)/step)+1),b0=now-nB*step,trend=Array(nB).fill(0);
  let tot=0;for(const m of mins){const i=Math.floor((m.t-b0)/step);if(i>=0&&i<nB){trend[i]+=m.m;tot+=m.m}}
  return nB>=3&&tot?{trend,label:step===HOUR?'courbe par heure':'courbe par jour'}:{trend:null,label:''}}
function momentsData(list){return list.map(p=>{const kn=ktot(p.k);return {...who(p.c),t:p.t,when:when(p.t),game:p.g||'',m:p.m,score:p.score,
  wave:kn?(p.k.va||0)/kn:null,mood:moodOf(p)||'',emote:p.e&&p.e[0]?p.e[0][0]:'',vod:vodLink(p.c,p.t)}})}
// null : aucun clip relevé ; sinon chiffres et les 12 clips les plus vus que le chat couvre. Les clips sont purgés après 30 jours : sur
// 90 jours et Tout, daily_clips complète (nombre, scores, les 3 plus vus de chaque chaîne et de chaque jour). Une journée d'une chaîne
// n'est prise qu'à une source : le résumé seulement s'il en compte plus que les clips encore là.
function clipsData(q,chans){
  let all=(q.clips||[]).filter(k=>chans.includes(k.c));
  const A=period==='90d'||period==='all'?sumRows('daily_clips','d,c,n,ex,scores,top'):null,old=[];let since;
  if(A&&A.first){
    const key=k=>k.c+'|'+dayKey(k.ts),here=new Map();for(const k of all)here.set(key(k),(here.get(key(k))||0)+1);
    for(const r of A.rows)if(chans.includes(r.c)&&r.n>(here.get(r.c+'|'+r.d)||0))old.push(r);
    const gone=new Set(old.map(r=>r.c+'|'+r.d));if(gone.size)all=all.filter(k=>!gone.has(key(k)));
    since=sinceLabel(all.reduce((d,k)=>dayKey(k.ts)<d?dayKey(k.ts):d,A.first))}
  const total=all.length+old.reduce((s,r)=>s+r.n,0);if(!total)return null;
  const st=clipStats({...q,clips:all},chans),sc=st.map(x=>x.score).filter(isFinite).concat(...old.map(r=>r.scores||[])),hit=sc.filter(x=>x>=2.5).length;
  const top=old.flatMap(r=>(r.top||[]).map(x=>({c:r.c,id:x.id,ts:+x.ts,ex:x.ex,ti:x.ti,v:x.v,m:x.m,score:x.s==null?NaN:x.s,va:x.w==null?NaN:x.w})));
  return {total,exact:all.filter(k=>k.ex).length+old.reduce((s,r)=>s+r.ex,0),comparable:sc.length,hitRate:sc.length?hit/sc.length:null,medianScore:sc.length?median(sc):null,
    since,archived:old.length>0,
    rows:st.concat(top).sort((a,b)=>b.v-a.v).slice(0,12).map(x=>({...who(x.c),id:x.id,when:when(x.ts),exact:!!x.ex,title:x.ti||'',views:x.v,m:x.m,score:nn(x.score),wave:nn(x.va)}))}}
// bandeau d'une chaîne (onglets Par chaîne et Chat)
function chHead(c){const I=info[c]||{};
  return {...who(c),langs:langsOf(c),live:I.live===true?true:I.live===false?false:null,game:I.live?I.g||'':'',title:I.live?I.ti||'':'',viewers:I.live?nn(I.v):null,since:I.live&&I.since?hhmm(I.since):''}}
/* ---------- résumé des lives (Par chaîne) ----------
   Un live = les relevés live=1 consécutifs d'une chaîne (un toutes les 2 min environ), coupés par un relevé live=0 ou par un trou
   de plus de 10 min. Calculé sur tous les relevés gardés, jamais sur la période choisie. Formules et limites : CALCULS.md.
   MÊME DÉFINITION que la fonction SQL build_lives (schema.sql), qui remplit l'historique : garder les deux alignées. */
const LIVE_GAP=10*MIN,LIVE_RAMP=10*MIN; // LIVE_RAMP : début ignoré pour le minimum (le live se remplit)
// Découpage des relevés de la chaîne c en lives, du plus ancien au plus récent.
// Début observé : le relevé précédent de la chaîne n'est pas en live, et le collecteur tournait juste avant : soit il écoutait son
// chat sans interruption depuis 10 min (table « ecoute »), soit son relevé précédent est hors ligne et un relevé (n'importe quelle
// chaîne) date de moins de 10 min. Le live=0 seul ne prouve rien : écrit à la fin du live précédent (et au démarrage du collecteur),
// il peut être ancien, et le collecteur a pu s'arrêter ensuite.
function liveRuns(snaps,ecoute,c){
  const runs=[];let cur=null,prev=null,oldest=Infinity;
  for(const x of snaps)if(x.t<oldest)oldest=x.t;
  for(const x of snaps.filter(s=>s.c===c).sort((a,b)=>a.t-b.t)){
    if(cur&&x.t-cur.e>LIVE_GAP){runs.push(cur);cur=null} // trou : fin non observée
    if(x.live){
      if(!cur)cur={s:x.t,e:x.t,pts:[x],before:prev?+prev.live:null,endKnown:false};
      else if(x.t>cur.e){cur.e=x.t;cur.pts.push(x)}} // même instant deux fois (ligne renvoyée par la synchro) : compté une fois
    else if(cur){cur.endKnown=true;runs.push(cur);cur=null}
    prev=x}
  if(cur)runs.push(cur);
  const heard=Object.values(ecoute||{}).filter(x=>x.c===c);
  for(const r of runs){const a=r.s-LIVE_GAP;
    // « oldest<a » : les relevés les plus anciens sont purgés ; au bord de la purge, un long live paraîtrait commencer là
    r.startKnown=r.before!==1&&((oldest<a&&heard.some(x=>x.s<=a&&x.e>=r.s-MIN))||(r.before===0&&snaps.some(x=>x.t>=a&&x.t<r.s)))}
  return runs}
// Chiffres d'un live, au format de la fonction SQL channel_lives (avec en plus les heures passées sur chaque jeu).
function liveStats(r){
  let peak=r.pts[0],sum=0,min=null;const games=new Map();
  for(const x of r.pts){if(x.v>peak.v)peak=x;sum+=x.v;
    if(x.t>=r.s+LIVE_RAMP&&(min==null||x.v<min))min=x.v;
    let o=games.get(x.g);if(!o)games.set(x.g,o=new Set());o.add(Math.floor(x.t/SLOT))} // jeux dans l'ordre du live
  return {s:r.s,e:r.e,n:r.pts.length,avg:sum/r.pts.length,peak:peak.v,peakAt:peak.t,min,startKnown:r.startKnown,endKnown:r.endKnown,
    games:[...games].map(([g,sl])=>({g,hours:sl.size*2/60}))}}
// Mise en forme pour React (heure de Paris), commune aux lives calculés ici et à ceux lus dans la base (jeux sans durée).
const liveWhen=(t,now)=>{const k=dayKey(t);return k===dayKey(now)?hhmm(t):k===dayKey(parisMidnight(now)-12*HOUR)?'hier '+hhmm(t):dayLbl(t)+' '+hhmm(t)};
function liveView(l,now){
  const s=+l.s,e=+l.e,num=x=>x==null?null:nn(+x),endH=hhmm(e)+(dayKey(e)!==dayKey(s)?' (le lendemain)':'');
  return {s,e,day:dayLbl(s),start:liveWhen(s,now),end:liveWhen(e,now),startH:hhmm(s),endH,startKnown:!!l.startKnown,endKnown:!!l.endKnown,
    ongoing:!l.endKnown&&now-e<=LIVE_GAP,dur:e-s>=MIN?dur(e-s):'',peak:num(l.peak),peakAt:l.peakAt==null?'':liveWhen(+l.peakAt,now),avg:num(l.avg),min:num(l.min),
    games:(l.games||[]).map(g=>typeof g==='string'?{g,hours:null}:g)}}
// Les lives qui touchent aujourd'hui (celui commencé la veille compris, avec son vrai début), du plus récent au plus ancien ;
// sinon le dernier live encore dans les relevés gardés.
function liveToday(c,now=Date.now()){
  const d0=parisMidnight(now),all=liveRuns(DB.snaps,DB.ecoute,c).map(r=>{const l=liveStats(r);return {l,v:liveView(l,now)}});
  const mine=all.filter(x=>x.v.ongoing||x.v.e>=d0).reverse(),today=mine.map(x=>x.v);
  // plusieurs lives : le maximum et la moyenne de tous leurs relevés
  let total=null;
  if(mine.length>1)total={peak:maxOf(mine,x=>x.l.peak),avg:mine.reduce((s,x)=>s+x.l.avg*x.l.n,0)/mine.reduce((s,x)=>s+x.l.n,0)};
  const I=info[c]||{},cur=today[0];
  return {today,total,last:today.length?null:(all.length?all[all.length-1].v:null),
    noData:!DB.snaps.some(s=>s.t>=d0)&&!Object.values(DB.ecoute||{}).some(x=>x.e>=d0),cloud:isCloud(),
    twitchStart:cur&&cur.ongoing&&I.live&&I.since&&I.since<=cur.e?liveWhen(I.since,now):''}}
/* ---------- Par chaîne sur la période (2.21.0) ----------
   Même règle que le reste : résumés des journées terminées, plus la journée en cours tirée du détail sous la même forme. Chaque fonction
   rend null quand il faut garder le détail (« Aujourd'hui », « Ce navigateur », lecture en cours ou en échec). */
const eqC=c=>'&c=eq.'+encodeURIComponent(c);
const allMins=()=>{const l=Object.values(DB.minutes);for(const c in curMin){const cm=curMin[c];if(cm)l.push(minuteRec(c,cm))}return l};
// Types de messages : daily_streamer_rollup.kinds (depuis le 26/11), et les mots du détail pour les journées pas encore résumées.
function chanKinds(c){
  const R=sumRows('daily_streamer_rollup','d,kinds',{filter:eqC(c)+'&talk_n=not.is.null',order:'d.asc',since:'&talk_n=not.is.null'});
  if(!R)return null;
  const k={},add=o=>{for(const x in o||{})k[x]=cnt(k,x)+(+o[x]||0)};
  for(const r of R.rows)if(!R.days.includes(r.d))add(r.kinds);
  for(const W of Object.values(DB.words))if(W.c===c&&R.days.includes(W.d))add(W.k);
  return ktot(k)?{k,label:R.label}:null}
// Viewers actifs de la veille de d qui ont réécrit le jour d, d'après les présences ; null : la veille n'est plus là.
function dayReturn(c,d){
  const v=dayBefore(d,1),B=new Set(),J=new Set();
  for(const p of Object.values(DB.presence))if(p.c===c){if(p.d===v)B.add(p.u);else if(p.d===d)J.add(p.u)}
  return B.size?{base:B.size,back:sharedCount(B,J)}:null}
// « Reviennent le lendemain » : daily_returns sur les journées terminées. Sans résumé (ou « Aujourd'hui ») : les journées terminées
// encore dans le détail, sinon celle en cours (ceux d'hier déjà revenus). La journée en cours, pas finie, n'entre pas dans une moyenne.
function chanReturns(c){
  const today=dayKey(Date.now()),HINT='part des viewers actifs d’une journée qui réécrivent sur la chaîne le lendemain';
  let base=0,back=0;const add=x=>{if(x){base+=x.base;back+=x.back}};
  const R=sumRows('daily_returns','d,base,back',{filter:eqC(c),order:'d.asc'});
  if(R){for(const r of R.rows)if(!R.days.includes(r.d))add(r);
    for(const d of R.days)if(d<today)add(dayReturn(c,d));
    if(base&&R.first)return {value:back/base,hint:HINT,extra:{depuis:R.label}}}
  base=back=0;const t0=periodStart(),d0=t0?dayKey(t0):'';
  for(const d of new Set(Object.values(DB.presence).filter(p=>p.c===c&&p.d>=d0&&p.d<today).map(p=>p.d)))add(dayReturn(c,d));
  if(base)return {value:back/base,hint:HINT,extra:{src:'pres'}};
  add(dayReturn(c,today));
  return base?{value:back/base,hint:'viewers actifs d’hier déjà revenus aujourd’hui',extra:{src:'pres'}}
    :{value:null,hint:'il faut les viewers actifs de la veille',extra:{src:'pres'}}}
// Messages des 10 % qui écrivent le plus, les 10 % étant ceux de chaque journée. Numérateur et dénominateur sur les mêmes journées ;
// pour le détail, les deux viennent des présences (les minutes comptent un peu autrement et la part pouvait dépasser 100 %).
function chanTop10(c,R){
  if(period==='today'||!isCloud()||!R.full)return null;
  const now=Date.now(),D=rollData(),from=D&&D.missing?yesterdayStart(now):parisMidnight(now),df=dayKey(from);
  let top=0,msgs=0;
  for(const r of R.rows)if(r.c===c&&r.d<df&&r.top10_msgs!=null){top+=r.top10_msgs;msgs+=r.total_messages||0}
  for(let t=from;t<=now;t=parisMidnight(t+36*HOUR)){const x=dayCrowd(dayKey(t)).chans.get(c);if(x){top+=x.top10;msgs+=x.msgs}}
  return msgs?{value:top/msgs,label:sinceLabel(colFirst(R.rows,'top10_msgs'))}:null}
// Sanctions et messages supprimés : sommes des colonnes mod_*, ajoutées après les premiers résumés (d'où l'étiquette).
function chanMod(c,R){
  if(period==='today'||!isCloud()||!R.full)return null;
  const today=dayKey(Date.now()),o={ban:0,to:0,clear:0,del:0};
  for(const r of R.rows)if(r.c===c){o.ban+=r.mod_ban||0;o.to+=r.mod_timeout||0;o.clear+=r.mod_clear||0;o.del+=r.mod_del||0}
  // le détail met 0 partout : « relevé » se juge sur les journées résumées
  o.ok=R.rows.some(r=>r.d<today&&r.mod_ban!=null);o.delOk=R.rows.some(r=>r.d<today&&r.mod_del!=null);
  o.label=sinceLabel(colFirst(R.rows,'mod_ban'));o.delLabel=sinceLabel(colFirst(R.rows,'mod_del'));return o}
// Raids reçus au-delà des 60 jours du détail (90 jours, Tout) : raid_events, jamais purgée, plus les raids du jour.
function chanRaids(c){
  if((period!=='90d'&&period!=='all')||!isCloud())return null;
  const d0=parisMidnight(Date.now()),path=`raid_events?select=ts,from_channel,to_channel,viewers&to_channel=eq.${encodeURIComponent(c)}&ts=gte.${periodStart()}&ts=lt.${d0}&order=ts.asc,id.asc`;
  const F=sumRead('raids|first',()=>sbReq('raid_events?select=ts&order=ts.asc&limit=1')).rows,e=sumRead(path).rows;
  if(!F||!e)return null;
  const l=distinctRaids(e).map(r=>r.viewers).concat(DB.events.filter(x=>x.type==='raid'&&x.c===c&&x.t>=d0).map(x=>x.n||0));
  return {n:l.length,viewers:l.reduce((s,x)=>s+x,0),label:sinceLabel(F.length?dayKey(+F[0].ts):'')}}
// Communs avec les autres chaînes, « le même jour » (pairDays) : share = communs ÷ viewers actifs de la chaîne, sur les mêmes
// journées ; perDay : leur nombre moyen par journée terminée de la chaîne.
function chanAlso(c,R){
  if(period==='today'||!isCloud()||!R.full)return null;
  const P=pairDays();if(!P)return null;
  const today=dayKey(Date.now()),n=R.rows.filter(r=>r.c===c&&r.d<today&&r.unique_chatters>0).length,auj=dayCrowd(today).pairs;
  const base=(P.act.get(c)||{}).uniq||0,list=[];
  for(const p of P.pairs){if(p.a!==c&&p.b!==c)continue;const x=p.a===c?p.b:p.a,t=auj.get(p.a+'|'+p.b);
    list.push({...who(x),n:p.n,perDay:n?(p.n-(t?t.n:0))/n:p.n,share:base?p.n/base:0})}
  return {list:list.sort((a,b)=>b.share-a.share),base,days:n,label:P.label}}
// Jeux streamés : tranches de 2 minutes en live, résumées (daily_games) puis relevées.
function chanGames(c){
  const R=sumRows('daily_games','d,g,slots',{filter:eqC(c)+'&slots=not.is.null',order:'d.asc,g.asc',since:'&slots=not.is.null'});
  if(!R)return null;
  const G=new Map(),add=(g,n)=>G.set(g,(G.get(g)||0)+n),S=new Map();
  for(const r of R.rows)if(!R.days.includes(r.d))add(r.g,r.slots);
  for(const s of DB.snaps)if(s.live&&s.c===c&&s.t>=R.from){let o=S.get(s.g);if(!o)S.set(s.g,o=new Set());o.add(Math.floor(s.t/SLOT))}
  for(const [g,o] of S)add(g,o.size);
  return {list:[...G].map(([g,n])=>({g,hours:n*SLOT/HOUR})).sort((a,b)=>b.hours-a.hours).slice(0,8),label:R.label}}
/* Activité selon l'heure : messages de chaque heure ÷ temps où la chaîne y a été écoutée (daily_hours, puis minutes et périodes
   d'écoute du détail). Une heure jamais écoutée n'a pas de valeur ; l'heure en cours compte pour le temps déjà passé. */
function chanHours(c){
  const R=sumRows('daily_hours','d,heard,msgs',{filter:eqC(c),order:'d.asc'});
  if(!R)return null;
  const M=Array(24).fill(0),H=Array(24).fill(0),days=new Set();
  const add=(d,h,heard,msgs)=>{if(!heard&&msgs)heard=3600; // messages sans relevé d'écoute : comme hourlyAverage, l'heure compte
    if(!heard)return;H[h]+=heard;M[h]+=msgs;days.add(d)};
  for(const r of R.rows)if(!R.days.includes(r.d))for(let h=0;h<24;h++)add(r.d,h,r.heard[h]||0,r.msgs[h]||0);
  const now=Date.now(),cells=new Map(),cell=a=>{let o=cells.get(a);if(!o)cells.set(a,o={m:0,s:0,min:0});return o};
  // l'écart de Paris est un nombre entier d'heures : les débuts d'heure sont les mêmes
  for(const m of allMins())if(m.c===c&&m.t>=R.from){const o=cell(m.t-m.t%HOUR);o.m+=m.m;o.min++}
  let end=R.from;
  for(const e of Object.values(DB.ecoute||{}).filter(e=>e.c===c&&e.e>R.from).sort((a,b)=>a.s-b.s)){
    for(let t=Math.max(e.s,end),z=Math.min(e.e,now);t<z;){const a=t-t%HOUR,f=Math.min(a+HOUR,z);cell(a).s+=(f-t)/1000;t=f}
    end=Math.max(end,e.e)}
  // une minute avec messages a été écoutée : la période d'écoute en cours est notée avec un peu de retard
  for(const [a,o] of cells)add(dayKey(a),hourOf(a),Math.min(3600,Math.max(o.s,o.min*60)),o.m);
  return {v:H.map((s,h)=>s?Math.round(M[h]/(s/3600)*10)/10:0),days:days.size,label:R.label}}
// Mini-barres des indicateurs, au pas de la période. Pic : le plus haut de la tranche ; viewers actifs : moyenne par journée
// terminée ; « Aujourd'hui » : les personnes arrivées dans le chat à chaque heure.
function chanBars(c,R){
  if(!R.full)return null;
  const P=window.periodes,col=(t,v,enCours,dit='')=>({d:t.de||t.k,nom:t.long+dit,v,today:enCours}); // nom : ce que dit la barre au survol
  if(period==='today'){const h=todayHours([c]),last=h.T.length-1;
    return {pics:h.T.map((t,i)=>col(t,h.peak[i],i===last)),actifs:h.T.map((t,i)=>col(t,h.deaf[i]&&!h.actives[i]?null:h.actives[i],i===last,', arrivés dans le chat'))}}
  const ax=stepAxis(R.first),l=R.rows.filter(r=>r.c===c),done=l.filter(r=>r.d<ax.today).map(r=>r.d);
  const pics=P.parTranche(ax.T,l,g=>g.reduce((a,r)=>Math.max(a,+r.peak_viewers||0),0)||null);
  const act=P.moyennesParJour(ax.T,new Map(l.map(r=>[r.d,+r.unique_chatters||0])),done,ax.today);
  const moy=ax.pas==='jour'?'':', en moyenne par jour';
  return {pics:ax.T.map((t,i)=>col(t,pics[i],t.de===ax.today)),actifs:ax.T.map((t,i)=>col(t,act[i].v==null?null:Math.round(act[i].v),act[i].enCours,moy))}}
// Où vont ses viewers, d'où ils viennent : passages des n dernières journées terminées (period_flows, la même lecture que flowDays)
// et de la journée en cours. null : pas de base, ou lecture en cours ou en échec (React garde alors channel_history).
function chanPasses(c,n){
  if(!isCloud())return null;
  const today=dayKey(Date.now()),d0=dayBefore(today,n),d1=dayBefore(today,1);
  const R=sumRead(`rpc/period_flows|${d0}|${d1}`,()=>sbReq('rpc/period_flows',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({d0,d1})})).rows;
  if(!R)return null;
  const S=new Set(shown()),O=new Map(),I=new Map(),days=new Set();
  const add=(M,x,k,raid)=>{let o=M.get(x);if(!o)M.set(x,o={n:0,raid:0});o.n+=k;if(raid)o.raid=1};
  for(const [a,b,,k,,r] of R.flows)if(S.has(a)&&S.has(b)){if(a===c)add(O,b,k,r>0);if(b===c)add(I,a,k,r>0)}
  for(const d of lastDays(R)){days.add(d);
    const raids=new Set(DB.events.filter(e=>e.type==='raid'&&dayKey(e.t)===d).map(e=>e.from+'|'+e.c));
    for(const f of dayCrowd(d).flows.values()){const raid=raids.has(f.a+'|'+f.b);if(f.a===c)add(O,f.b,f.passages,raid);if(f.b===c)add(I,f.a,f.passages,raid)}}
  const list=M=>[...M].sort((a,b)=>b[1].n-a[1].n||a[0].localeCompare(b[0])).slice(0,8).map(([x,o])=>({...who(x),n:o.n,raid:o.raid}));
  return {out:list(O),in:list(I),days:R.days+days.size,label:sinceLabel(R.from||'')}}
/* « Historique », « Arrivées et départs », « Fidélité du chat » : la période choisie (« Aujourd'hui » : les 7 derniers jours, jour par
   jour). days : journées terminées à demander à channel_history et channel_stickiness, qui les regroupent par jour ; jours : ce que
   le détail et les résumés de la page ajoutent (journée en cours, et relevés live pour la moyenne pondérée des viewers). */
function chanHist(c,R){
  const now=Date.now(),auj=period==='today',days=auj?6:spanDays();
  const rows=auj||!R.full||!isCloud()?detailRows(yesterdayStart(now)):R.rows;
  return {pas:auj?'jour':window.periodes.PAS_DE[period],days,d0:dayBefore(dayKey(now),days),auj,
    dit:auj?'les 7 derniers jours':period==='all'?'depuis le début du suivi':'les '+(days+1)+' derniers jours',
    jours:rows.filter(r=>r.c===c).map(r=>({d:r.d,chatters:r.unique_chatters,msgs:r.total_messages,peak:r.peak_viewers||0,snaps:r.live_snaps,vsum:r.live_vsum})),
    passes:chanPasses(c,days)}}
function renderChannel(q){
  const el=$('t-channel'),sh=shown();let c=selChan;
  if(!c&&sh.length){c=liveFirst(sh)[0];selChan=c} // aucune chaîne choisie encore : la première en direct
  el.innerHTML='';
  if(!c){window.dispatchEvent(new CustomEvent('legacy:channel',{detail:null}));return}
  const pres=q.pres.filter(p=>p.c===c),U=new Set(pres.map(p=>p.u)),mins=q.mins.filter(m=>m.c===c),ev=q.events.filter(e=>e.c===c);
  const msgs=mins.reduce((s,m)=>s+m.m,0),activeMin=mins.length;
  const sum=t=>ev.filter(e=>e.type===t).reduce((s,e)=>s+e.n,0);
  const vs=q.snaps.filter(s=>s.c===c&&s.live),avgV=vs.length?vs.reduce((s,x)=>s+x.v,0)/vs.length:NaN,peakV=vs.length?maxOf(vs,s=>s.v):NaN;
  const perUser=new Map();for(const p of pres)perUser.set(p.u,(perUser.get(p.u)||0)+p.n);
  // numérateur et dénominateur pris dans les présences : le détail par minute n'est pas gardé aussi longtemps qu'elles, et le rapport
  // entre les deux pouvait dépasser 100 % sur « 30 jours » ou « Tout »
  const counts=[...perUser.values()].sort((a,b)=>b-a),presMsgs=counts.reduce((s,x)=>s+x,0),top10=presMsgs?counts.slice(0,Math.ceil(counts.length*.1)).reduce((s,x)=>s+x,0)/presMsgs:NaN;
  const x=q.roll&&q.roll.chans.get(c),XL=x&&x.live&&x.live.snaps?x.live:null,ev_=x&&x.ev;
  const R=dayRows(),vol=volumeCharts([c],R); // les courbes, au pas de la période
  const I=info[c]||{},p=partOf(q,c),L=metaLast(c),fol=L&&L.fol!=null?L.fol:null;
  const KR=chanKinds(c),k=KR?KR.k:kindsOf(q,[c]),kn=ktot(k);
  const tr=R.full?stepTrend([c],R):msgTrend(mins);
  // la date de départ s'écrit à côté des chiffres dont les colonnes ne couvrent qu'une partie de la période
  const liveS=XL&&q.roll.liveSince?' · '+q.roll.liveSince:'',evH=h=>[h,ev_?q.roll.evSince:''].filter(Boolean).join(' · ');
  const avg=XL?XL.vsum/XL.snaps:avgV,top=XL?(x.peak==null?NaN:x.peak):peakV;
  // src : la source du détail dont vient la valeur (React y met l'étiquette de sa plage) ; absent : la période entière
  const K=(label,value,hint='',extra={})=>({label,value,hint,...extra});
  // Sur « Aujourd'hui », le bloc « Live du jour » porte les viewers max, la moyenne et les jeux : pas de doublon plus bas.
  const inLive=period==='today'&&hasApi();
  const rank=hasApi()?investedRankLabel(q,c):'';
  const main=[
    x&&x.actives!=null?K('Viewers actifs uniques',fmt(x.actives),'journées terminées, aujourd’hui exclu · ± 2,3 %')
      :K('Viewers actifs uniques',fmt(U.size),'',{src:'pres'}),
    x?K('Messages',fmt(x.msgs),q.roll.dates+', aujourd’hui compris',{trend:tr.trend,trendLabel:tr.label})
      :K('Messages',fmt(msgs),activeMin?fmt1(msgs/activeMin)+' msg/min sur les minutes avec message':'',{trend:tr.trend,trendLabel:tr.label,src:'pres'}),
    ...(inLive?[]:[K('Viewers max',isFinite(top)?fmt(top):'—',isFinite(avg)?'moyenne : '+fmt(avg)+liveS:'',XL?{}:{src:'snaps'})]),
    K('Écrivent chaque minute',p?pct(p.perMin):'—',p?fmt1(p.msgK)+' msg/min pour 1\u00a0000 viewers'+(rank?' · '+rank:'')+liveS:rank||'pendant les lives, API Twitch requise',XL?{}:{src:'pres'}),
    K('Followers',fol!=null?fmt(fol):'—',fol!=null?(isFinite(avg)?pct(avg/fol)+' en moyenne devant le live':''):'relevé par le collecteur 1.2')];
  const raidsIn=q.raids.filter(e=>e.c===c),RD=chanRaids(c),nRaids=RD?RD.n:raidsIn.length,vRaids=RD?RD.viewers:raidsIn.reduce((s,e)=>s+(e.n||0),0);
  const M=chanMod(c,R),nb=M?M.ban:sum('ban'),nt=M?M.to:sum('timeout'),nc=M?M.clear:sum('clear'),nd=M?M.del:sum('del');
  const modOk=isFinite(modStart(['ban','timeout','clear']))||!!(M&&M.ok),delOk=isFinite(modStart(['del']))||!!(M&&M.delOk);
  const back=chanReturns(c),T=chanTop10(c,R),dit=(label,src)=>label!=null?{depuis:label}:{src};
  const more=[
    K('Interactions',kn?pct(ksum(k,INTER)/kn):'—',kn?`${pct(ksum(k,REACT)/kn)} de réactions · détail dans Chat`:'tri des messages : collecteur 1.1',dit(KR&&KR.label,'textes')),
    K('Reviennent le lendemain',back.value!=null?pct(back.value):'—',back.hint,back.extra),
    K('Messages du top 10 %',T?pct(T.value):isFinite(top10)?pct(top10):'—',T?'messages écrits par les 10 % qui écrivent le plus, chaque jour':'concentration du chat',dit(T&&T.label,'pres')),
    K('Premiers messages',fmt(ev_?ev_.first:sum('first')),evH('nouveaux venus dans le chat'),ev_?{}:{src:'pres'}),
    K('Abonnements',fmt(ev_?ev_.sub+ev_.gift:sum('sub')+sum('gift')),evH(`dont ${fmt(ev_?ev_.gift:sum('gift'))} offerts`),ev_?{}:{src:'pres'}),
    K('Bits',fmt(ev_?ev_.bits:sum('bits')),evH(''),ev_?{}:{src:'pres'}),
    K('Raids reçus',fmt(nRaids),nRaids?fmt(vRaids)+' viewers apportés':'',dit(RD&&RD.label,'raids')),
    modOk?K('Bans et timeouts',fmt(nb+nt),`${fmt(nb)} ban${nb>1?'s':''} · ${fmt(nt)} timeout${nt>1?'s':''}${nc?' · chat vidé '+fmt(nc)+' fois':''}`,dit(M&&M.label,'pres')):K('Bans et timeouts','—','relevés par le collecteur 1.6'),
    delOk?K('Messages supprimés',fmt(nd),'par un modérateur ou un bot',dit(M&&M.delLabel,'pres')):K('Messages supprimés','—','relevés par le collecteur 1.6.1')];
  if(L)more.push(K('Pub déclarée',L.br?'Oui':'Non',chatModeLbl(L.cs)||'chat sans restriction'));
  // voisines : le même jour, sur la période ; sinon (« Aujourd'hui », pas de résumés) les communs du détail
  const A=chanAlso(c,R),by=A?null:usersBy(q.pres,p=>p.c),also=[];
  if(!A){for(const [x,S] of by){if(x===c)continue;const n=sharedCount(U,S);if(n)also.push({...who(x),share:U.size?n/U.size:0,n})}
    also.sort((a,b)=>b.share-a.share)}
  const G=hasApi()?chanGames(c):null;let games=null;
  if(hasApi()){
    if(G)games=G.list;
    else{const gt=new Map();for(const s of q.snapsS)if(s.c===c&&s.live){let o=gt.get(s.g);if(!o)gt.set(s.g,o=new Set());o.add(Math.floor(s.t/SLOT))}
      games=[...gt].map(([g,sl])=>({g,hours:sl.size*2/60})).sort((a,b)=>b.hours-a.hours).slice(0,8)}}
  const hours=Array.from({length:24},(_,i)=>({k:i+'h',lbl:i+'h – '+(i+1)+'h',v:0}));
  // hors « Aujourd'hui » : moyenne par jour ; des résumés (daily_hours), sinon sur les journées du détail qui couvrent l'heure en entier
  const HR=chanHours(c);let hourDays=0;
  if(HR){hourDays=HR.days;HR.v.forEach((v,i)=>{hours[i].v=v})}
  else if(period==='today'||!isCloud())for(const m of mins)hours[hourOf(m.t)].v+=m.m;
  else if(q.tM){const E=Object.values(DB.ecoute||{});
    const h=window.periodes.hourlyAverage({mins:q.minsM.filter(m=>m.c===c),from:q.tM,now:Date.now(),heard:E.filter(e=>e.c===c),knownFrom:E.length?minOf(E,e=>e.s):0,hourOf});
    hourDays=h.days;h.v.forEach((v,i)=>{hours[i].v=Math.round(v*10)/10})}
  const color=colorOf(c);
  // Raid recommandations : score = organic A→B × (1 + reciprocal B→A / total)
  const RC=hasApi()?raidRecommendations(q,q.pres,shown(),c,info,A):null; // q.pres : les présences de toutes les chaînes, pour les communs avec la cible
  window.dispatchEvent(new CustomEvent('legacy:channel',{detail:{
    ch:chHead(c),
    list:liveFirst(shown()).map(x=>({...who(x),live:!!(info[x]&&info[x].live)})),
    main,more,hasApi:hasApi(),
    live:hasApi()?liveToday(c):null,gamesInLive:inLive,
    also:(A?A.list:also).slice(0,10),alsoBase:A?A.base:U.size,alsoDays:A?A.days:undefined,alsoLabel:A?A.label:undefined,
    games,gamesLabel:G?G.label:undefined,raids:RC&&RC.list,raidsLabel:RC?RC.label:undefined,
    bars:chanBars(c,R),hist:chanHist(c,R),
    // « Échanges de raids » (lus à part par raidExchanges) : à relire quand la source, la liste ou le filtre changent, et toutes les 10 min
    raidsKey:isCloud()?[cloud.gen,cfg.sbCode||'',cfg.chans.length,Math.floor(Date.now()/600000)].join('|'):'local',
    msgChart:vol.msgs,viewerChart:vol.viewers,volLabel:R.full?'':periodInfo().detail.mins,
    hourDays,hourLabel:HR?HR.label:undefined,hourChart:{items:hours,color:color===OTHER?'#5b93ff':color,unit:period==='today'||!isCloud()?' messages':' messages par jour'}}}));
}

// Calcul des recommandations de raid pour une chaîne
// Score = organic A→B switches × (1 + reciprocal B→A switches / total A viewers)
// A : les communs de la période (chanAlso). Avec lui et les trajets (flowDays), tout porte sur la période, jour par jour ; sinon
// (« Aujourd'hui », pas de résumés) sur le détail, comme avant. Rend { list, label } (label : absent pour le détail), ou null.
function raidRecommendations(q,pres,shown,c,info,A){
  if(!info[c]||!info[c].live)return null;

  // Obtenir les flux organiques (switches A→B) pour la période
  const F = A ? flowDays() : null;
  const {flows} = F || flowsOf(q.pres,q.sw);
  const common = F ? new Map(A.list.map(x => [x.c, x])) : null;

  // Construire un index des flux organiques : "A>B" -> {n, gaps}
  const flowIndex = new Map();
  for (const f of flows) {
    flowIndex.set(`${f.a}>${f.b}`, { n: f.n, gaps: f.gaps });
  }

  // Viewers actifs de la chaîne courante
  const activeUsers = new Map();
  for (const p of pres) {
    if (!shown.includes(p.c)) continue;
    let s = activeUsers.get(p.c);
    if (!s) activeUsers.set(p.c, s = new Set());
    s.add(p.u);
  }
  const usersA = activeUsers.get(c);
  const totalA = F ? A.base : usersA ? usersA.size : 0;
  if (!totalA) return null;

  const out = [];
  for (const target of shown) {
    if (target === c) continue;
    const usersB = activeUsers.get(target);
    if (!F && (!usersB || !usersB.size)) continue;

    // Organic switches A→B : viewers qui ont écrit chez A puis chez B (gap < 3h)
    const flowAB = flowIndex.get(`${c}>${target}`);
    const organicAB = flowAB ? flowAB.n : 0;
    if (!organicAB) continue;

    // Reciprocal switches B→A
    const flowBA = flowIndex.get(`${target}>${c}`);
    const organicBA = flowBA ? flowBA.n : 0;

    // Score = organic A→B × (1 + reciprocal B→A / total viewers A)
    const score = organicAB * (1 + (organicBA / totalA));

    // Vérifier si la cible est en live via info
    const live = !!(info[target] && info[target].live);

    try { loadAvatars([target]) } catch (e) {}

    // Viewers actifs communs (pour affichage, part) ; sur la période : par jour en moyenne
    const day = F ? common.get(target) : null;
    const sharedAB = F ? (day ? day.n : 0) : sharedCount(usersA, usersB);

    out.push({
      to: who(target),
      name: target,
      live,
      score,
      viewers: F ? (day ? day.perDay : 0) : sharedAB, // viewers actifs communs
      share: totalA ? sharedAB / totalA : 0,
      organicAB,                   // switches organiques A→B
      organicBA                    // switches organiques B→A
    });
  }

  // Trier par score décroissant et prendre les 3 meilleures
  out.sort((a, b) => b.score - a.score);
  const top3 = out.slice(0, 3);

  // Normaliser les scores sur 100
  const maxScore = top3.length ? top3[0].score : 1;
  return { label: F ? F.label || A.label : undefined, list: top3.map(r => ({
    ...r,
    score: Math.round(r.score / maxScore * 100),
    viewers: r.viewers,
    share: r.share * 100
  })) };
}

// Matrice de chevauchement (onglets Par jeu et Audiences) : pour chaque ligne a et colonne b,
// part des viewers actifs de a qu'on a aussi vus chez b. photos : les clés sont des chaînes.
function matrixData(keys,sets,photos=false){
  return {rows:keys.map(a=>{const A=sets.get(a);return {k:a,size:A.size,who:photos?who(a):null,
    cells:keys.map(b=>{if(a===b)return null;const n=sharedCount(A,sets.get(b));return {r:A.size?n/A.size:null,n}})}})}}
/* ---------- Par jeu sur la période (2.21.0) ----------
   Journées terminées : daily_games, daily_game_pairs et game_changes ; aujourd'hui (et la veille tant qu'elle n'est pas résumée) : le
   détail, sous la même forme. « '*' » : toutes les chaînes ensemble ; personnes, messages par viewer et jeux communs en viennent (la base
   y compte aussi une chaîne retirée depuis), le reste vient des lignes des chaînes affichées. */
// Une journée du détail en lignes de daily_games ('*' compris) et en paires de daily_game_pairs.
function dayGames(d){
  const t0=parisMidnight(Date.parse(d+'T12:00:00Z')),t1=parisMidnight(t0+36*HOUR),S=new Set(shown()),ok=g=>g!==UNKNOWN&&g!==OFFLINE;
  const R=new Map(),all=new Map(),by=new Map(),pairs=new Map();
  const row=(c,g)=>{const k=c+'|'+g;let o=R.get(k);if(!o)R.set(k,o={d,c,g,uniq:0,msgs:0,snaps:0,vsum:0,sl:new Set()});return o};
  for(const p of Object.values(DB.presence)){if(p.d!==d||!S.has(p.c)||!ok(p.g))continue;const o=row(p.c,p.g);o.uniq++;o.msgs+=p.n;
    let a=all.get(p.g);if(!a)all.set(p.g,a=new Set());a.add(p.u);let v=by.get(p.u);if(!v)by.set(p.u,v=new Set());v.add(p.g)}
  for(const s of DB.snaps){if(!s.live||s.t<t0||s.t>=t1||!S.has(s.c)||!ok(s.g))continue;const o=row(s.c,s.g);o.snaps++;o.vsum+=s.v;o.sl.add(Math.floor(s.t/SLOT))}
  const rows=[],star=new Map();
  for(const o of R.values()){const {sl,...r}=o;r.slots=sl.size;rows.push(r);
    let x=star.get(r.g);if(!x)star.set(r.g,x={d,c:'*',g:r.g,uniq:all.has(r.g)?all.get(r.g).size:0,msgs:0,snaps:0,vsum:0,slots:0});
    x.msgs+=r.msgs;x.snaps+=r.snaps;x.vsum+=r.vsum;x.slots+=r.slots}
  for(const v of by.values()){const l=[...v].sort();for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const k=l[i]+'\n'+l[j];pairs.set(k,(pairs.get(k)||0)+1)}}
  return {rows:rows.concat([...star.values()]),pairs,seen:by.size>0}}
// Une valeur de « in.(…) » entre guillemets : un nom de jeu porte des virgules, des parenthèses et des deux-points.
const inNames=l=>'in.('+l.map(g=>encodeURIComponent('"'+g.replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"')).join(',')+')';
// Classement et grille des jeux sur la période ; null : « Aujourd'hui », mode « Ce navigateur », lecture en cours ou en échec.
function periodGames(){
  if(period==='today')return null;
  const R=sumRows('daily_games','d,c,g,uniq,msgs,snaps,vsum,slots',{order:'d.asc,c.asc,g.asc'});
  if(!R||!R.first)return null;
  // crowd : journées dont la base a compté les personnes ; les viewers actifs de la période se lisent dans les esquisses « #jeu »
  const crowd=new Set(),keys=new Set();for(const r of R.rows)if(r.c==='*'&&r.uniq!=null){crowd.add(r.d);if(r.uniq>0)keys.add('#'+r.g)}
  const reach=sumReach([...keys].sort());
  if(!reach||!reach.days)return null;
  const now=Date.now(),today=dayKey(now),y=dayKey(yesterdayStart(now)),S=new Set(shown()),days=new Map(),of=d=>{let o=days.get(d);if(!o)days.set(d,o=dayGames(d));return o};
  const G=new Map(),get=g=>{let o=G.get(g);if(!o)G.set(g,o={g,chans:new Set(),slots:null,snaps:0,vsum:0,msgs:null,u:0,um:0,done:false,tu:0,tm:0});return o};
  for(const r of R.rows.concat(...R.days.map(d=>of(d).rows))){if(r.g===UNKNOWN||r.c==='*'||!S.has(r.c))continue;const o=get(r.g);o.chans.add(r.c);
    if(r.slots!=null)o.slots=(o.slots||0)+r.slots;if(r.snaps!=null){o.snaps+=r.snaps;o.vsum+=+r.vsum}if(r.msgs!=null)o.msgs=(o.msgs||0)+r.msgs}
  // personnes : journées terminées (la veille vient du détail tant que la base ne l'a pas comptée), aujourd'hui à part
  const stars=R.rows.filter(r=>r.c==='*'&&r.uniq!=null),extra=crowd.has(y)?[]:[y];
  for(const d of [...extra,today])stars.push(...of(d).rows.filter(r=>r.c==='*'));
  for(const r of stars){const o=G.get(r.g);if(!o)continue;if(r.d<today){o.done=true;o.u+=r.uniq;o.um+=r.msgs||0}else{o.tu=r.uniq;o.tm=r.msgs||0}}
  const list=[...G.values()].map(o=>{const n=reach.n.get('#'+o.g);return {...o,users:n!=null?n:o.done&&!o.u?0:null}})
    .sort((a,b)=>(b.users??-1)-(a.users??-1)||(b.slots||0)-(a.slots||0)||(b.msgs||0)-(a.msgs||0));
  const games=list.map(o=>({g:o.g,chans:liveFirst([...o.chans]).map(who),air:o.slots==null?'—':dur(o.slots*2*MIN),avgV:o.snaps?o.vsum/o.snaps:null,
    users:o.users,msgs:o.msgs,perUser:o.u?o.um/o.u:o.tu?o.tm/o.tu:null}));
  return {games,since:sinceLabel(R.first),peopleSince:sinceLabel(sumFirst('daily_games','&uniq=not.is.null')),peopleTo:reach.to&&reach.to<y?shortDay(reach.to):'',matrix:periodGrid(games,R.rows,crowd,extra.filter(d=>of(d).seen),of)}}
// Chevauchement « le même jour » sur les journées terminées : part = communs ÷ viewers actifs, sommes des mêmes journées ; les nombres
// affichés sont des moyennes par jour. res : les lignes de daily_games ; extra : journées terminées à prendre dans le détail. null : pas
// encore lu, ou moins de deux jeux.
function periodGrid(games,res,crowd,extra,of){
  const top=games.filter(g=>g.users>0).slice(0,8).map(g=>g.g);if(top.length<2)return null;
  const l=inNames(top),P=sumRows('daily_game_pairs','d,a,b,shared',{filter:`&a=${l}&b=${l}`,order:'d.asc,a.asc,b.asc'});
  const n=crowd.size+extra.length;if(!P||!n)return null;
  const size=new Map(top.map(g=>[g,0])),both=new Map(),key=(a,b)=>a<b?a+'\n'+b:b+'\n'+a,add=(k,v)=>both.set(k,(both.get(k)||0)+v);
  for(const r of res.concat(...extra.map(d=>of(d).rows)))if(r.c==='*'&&r.uniq!=null&&size.has(r.g))size.set(r.g,size.get(r.g)+r.uniq);
  for(const r of P.rows)if(crowd.has(r.d))add(key(r.a,r.b),r.shared);
  for(const d of extra)for(const [k,v] of of(d).pairs){const [a,b]=k.split('\n');add(key(a,b),v)}
  const avg=x=>{const v=x/n;return v>=10?Math.round(v):Math.round(v*10)/10};
  return {rows:top.map(a=>({k:a,size:avg(size.get(a)),who:null,
    cells:top.map(b=>{if(a===b)return null;const s=both.get(key(a,b))||0;return {r:size.get(a)?s/size.get(a):null,n:avg(s)}})}))}}
// Changements de jeu de la période : la base pour les journées terminées (game_changes), le détail pour aujourd'hui (et la veille tant
// qu'elle n'y est pas). Un changement (chaîne, heure) ne compte qu'une fois. null : comme periodGames.
function periodSwitches(){
  if(period==='today'||!isCloud())return null;
  const now=Date.now(),t1=parisMidnight(now),t0=parisMidnight(noonOf(dayBefore(dayKey(now),spanDays()))),yd=yesterdayStart(now);
  const e=sumRead(`game_changes?select=c,t,g_from,g_to,vb,va,mb,ma&t=gte.${t0}&t=lt.${t1}&order=t.asc,c.asc`);
  const f=sumRead('first|game_changes',()=>sbReq('game_changes?select=t&order=t.asc&limit=1'));
  if(!e.rows||!f.rows||!f.rows.length)return null;
  const S=new Set(shown()),num=x=>x==null?NaN:+x,M=new Map();
  for(const r of e.rows)if(S.has(r.c))M.set(r.c+'|'+r.t,{c:r.c,t:+r.t,from:r.g_from,to:r.g_to,vB:num(r.vb),vA:num(r.va),mB:num(r.mb),mA:num(r.ma)});
  const from=e.rows.some(r=>+r.t>=yd)?t1:yd,near=x=>x.t>=from-30*MIN;
  const mins=Object.values(DB.minutes).filter(near);for(const c in curMin){const cm=curMin[c];if(cm)mins.push(minuteRec(c,cm))}
  for(const x of switchesOf(DB.snaps.filter(near),mins,shown()))if(x.t>=from&&!M.has(x.c+'|'+x.t))M.set(x.c+'|'+x.t,x);
  return {list:[...M.values()],since:sinceLabel(dayKey(+f.rows[0].t))}}
// Par jeu d'arrivée : passages et effets médians.
function byNewGame(sw){
  const SG=new Map();
  for(const x of sw){let o=SG.get(x.to);if(!o)SG.set(x.to,o={g:x.to,n:0,dv:[],dm:[]});o.n++;const a=rel(x.vA,x.vB),b=rel(x.mA,x.mB);if(isFinite(a))o.dv.push(a);if(isFinite(b))o.dm.push(b)}
  return [...SG.values()].sort((a,b)=>b.n-a.n).map(o=>({g:o.g,n:o.n,dv:o.dv.length?median(o.dv):null,dm:o.dm.length?median(o.dm):null}))}
// Onglet « Par jeu » : l'ancien code calcule, React affiche (événement « legacy:game », voir app/src/legacy/bridge.ts).
function renderGame(q){
  $('t-game').innerHTML='';
  if(!hasApi()){window.dispatchEvent(new CustomEvent('legacy:game',{detail:{hasApi:false,games:[],switchGames:[],matrix:null}}));return}
  const known=q.pres.filter(p=>p.g!==UNKNOWN&&p.g!==OFFLINE),G=new Map();
  for(const p of known){let o=G.get(p.g);if(!o)G.set(p.g,o={g:p.g,users:new Set(),msgs:0,chans:new Set(),air:0,vs:0,vn:0});o.users.add(p.u);o.msgs+=p.n;o.chans.add(p.c)}
  for(const s of q.snaps){if(!s.live)continue;let o=G.get(s.g);if(!o)G.set(s.g,o={g:s.g,users:new Set(),msgs:0,chans:new Set(),air:0,vs:0,vn:0});o.chans.add(s.c);(o.slots||(o.slots=new Set())).add(s.c+'|'+Math.floor(s.t/SLOT));o.air=o.slots.size*2;o.vs+=s.v;o.vn++}
  const games=[...G.values()].sort((a,b)=>b.users.size-a.users.size||b.air-a.air);
  const top=games.filter(o=>o.users.size).slice(0,8),sets=new Map(top.map(o=>[o.g,o.users]));
  // résumés lus : ils remplacent le détail, bloc par bloc ; sinon le détail, avec son étiquette
  const P=periodGames(),C=periodSwitches();
  window.dispatchEvent(new CustomEvent('legacy:game',{detail:{hasApi:true,
    games:P?P.games:games.map(o=>({g:o.g,chans:liveFirst([...o.chans]).map(who),air:dur(o.air*MIN),avgV:o.vn?o.vs/o.vn:null,users:o.users.size,msgs:o.msgs,perUser:o.users.size?o.msgs/o.users.size:null})),
    byDay:!!P,since:P?P.since:undefined,peopleSince:P?P.peopleSince:undefined,peopleTo:P?P.peopleTo:undefined,
    switchGames:byNewGame(C?C.list:switchesOf(q.snaps,q.mins,shown())),switchSince:C?C.since:undefined,
    matrix:P&&P.matrix?P.matrix:top.length>=2?matrixData(top.map(o=>o.g),sets):null,
    matrixByDay:!!(P&&P.matrix),matrixSince:P&&P.matrix?P.peopleSince:undefined}}));
}
const MAX_CLOUD_CHANS=100; // limite du collecteur
function addChans(list,done){ // done : avec la base, reçoit le résultat de cloudEditChans si quelque chose est envoyé
  if(isCloud()){const asked=[...new Set(list)].filter(c=>!cfg.chans.includes(c)),room=Math.max(0,MAX_CLOUD_CHANS-cfg.chans.length),nw=asked.slice(0,room),over=asked.slice(room);
    if(over.length)smsg.chans=`Le collecteur suit ${MAX_CLOUD_CHANS} chaînes au maximum : retire-en avant d'en ajouter d'autres.`;
    if(!nw.length){if(tab==='settings')renderSettings();return 0}
    cfg.chans.push(...nw);buildChanSel();
    smsg.chans=`Ajout de ${nw.join(', ')}…`;
    cloudChansJob([],nw,()=>{cfg.chans=cfg.chans.filter(c=>!nw.includes(c))},r=>chanReport(r,'Échec de l\'ajout : ',[],nw,over),done);
    if(tab==='settings')renderSettings();return nw.length}
  let added=0;for(const c of list)if(!cfg.chans.includes(c)){cfg.chans.push(c);added++;if(running&&ws&&ws.readyState===1)setTimeout(()=>{if(running&&ws&&ws.readyState===1&&cfg.chans.includes(c))ws.send('JOIN #'+c)},added*600)}
  saveCfg();buildChanSel();if(running){pollStreams();loadEmotes(list)}
  if(added)smsg.chans=`${added} chaîne${added>1?'s':''} ajoutée${added>1?'s':''}.`+(running?'':(added>1?' Elles seront écoutées':' Elle sera écoutée')+' au prochain « Démarrer l\'écoute ».');
  if(tab==='settings')renderSettings();return added}
function removeChan(c){
  const at=cfg.chans.indexOf(c);
  cfg.chans=cfg.chans.filter(x=>x!==c);buildChanSel();
  if(isCloud()){smsg.chans=`Retrait de ${c}…`;
    cloudChansJob([c],[],()=>{if(at>=0&&!cfg.chans.includes(c))cfg.chans.splice(at,0,c)},r=>chanReport(r,'Échec du retrait : ',[c],[]));
    renderSettings();return}
  saveCfg();if(running&&ws&&ws.readyState===1)ws.send('PART #'+c);smsg.chans=`${c} retirée.`;renderSettings()}

// Ajout en bloc depuis React : n'ajoute que, ne retire jamais (contrairement à saveChanList, qui remplace la liste).
function addChanList(text){
  const tokens=String(text||'').split(/[\s,;]+/).filter(Boolean),invalid=[],ok=[];
  for(const t of tokens){const l=loginOf(t);if(/^[a-z0-9_]{2,25}$/.test(l))ok.push(l);else invalid.push(t)}
  let done;const answer=new Promise(f=>done=f);
  const uniq=[...new Set(ok)],list=uniq.filter(c=>!cfg.chans.includes(c)),added=list.length?addChans(list,done):0,over=list.slice(added);
  // result : avec la base, « added » compte les chaînes envoyées ; la promesse donne ensuite le compte rendu (bulkReport)
  return {added,already:uniq.length-list.length,invalid,over,
    result:isCloud()&&added>0?answer.then(r=>bulkReport(r,String(text),uniq,invalid,over)):null};
}

/* ---------- recherche de streamers à ajouter ---------- */
let addSearch=null,addSeq=0;
// Messages d'état des Réglages (affichés par React). chans reste affiché ; sb, api et db ne valent
// que jusqu'au prochain affichage des Réglages, comme quand ils étaient écrits directement dans la page.
const smsg={chans:'',sb:'',api:'',db:''};
function setSmsg(k,v){smsg[k]=v;if(tab==='settings')renderSettings()}
const stripTw=s=>s.trim().replace(/^(https?:\/\/)?(www\.|m\.)?twitch\.tv\//i,'').replace(/^[@#]/,'');
const loginOf=s=>stripTw(s).toLowerCase().split(/[/?#\s]/)[0];
async function runAddSearch(text){
  const seq=++addSeq,raw=String(text||'').trim();if(!raw){addSearch=null;renderSettings();return}
  const q=stripTw(raw).split(/[/?#]/)[0],login=loginOf(raw),valid=/^[a-z0-9_]{2,25}$/.test(login);
  if(!apiReady()){addSearch={items:valid?[{login,name:login,unchecked:true}]:[],msg:valid?'':'Pseudo invalide : seulement des lettres, des chiffres et _. Configure l\'API Twitch dans « Source et API » pour chercher par nom.'};renderSettings();return}
  addSearch={items:[],msg:'Recherche…'};renderSettings();
  try{
    const [ex,se]=await Promise.all([
      valid?helix('users?login='+encodeURIComponent(login)).catch(()=>({data:[]})):Promise.resolve({data:[]}),
      helix('search/channels?first=12&query='+encodeURIComponent(q))]);
    if(seq!==addSeq)return;
    const items=se.data.map(s=>({login:s.broadcaster_login.toLowerCase(),name:s.display_name,img:s.thumbnail_url,live:s.is_live,g:s.game_name,lang:s.broadcaster_language}));
    const u=ex.data[0];
    if(u){const i=items.findIndex(x=>x.login===u.login);const it=i>=0?items.splice(i,1)[0]:{login:u.login,name:u.display_name,img:u.profile_image_url,g:''};items.unshift(it)}
    // viewers des chaînes en direct (un seul appel pour toute la liste) ; sans réponse, la liste s'affiche sans ce chiffre
    const on=items.filter(x=>x.live||(u&&x.login===u.login));
    if(on.length)try{const st=await helix('streams?first=100&'+on.map(x=>'user_login='+encodeURIComponent(x.login)).join('&'));
      for(const v of st.data){const x=on.find(y=>y.login===v.user_login.toLowerCase());if(x){x.live=true;x.viewers=v.viewer_count;x.g=v.game_name;x.lang=v.language}}}catch(e){}
    if(seq!==addSeq)return;
    // le pseudo exact reste en tête, puis les chaînes en direct par audience, puis les autres dans l'ordre de Twitch
    const rank=x=>u&&x.login===u.login?Infinity:x.live?(x.viewers||0)+1:0;
    items.sort((a,b)=>rank(b)-rank(a));
    addSearch={items,msg:items.length?'':'Aucun streamer trouvé pour « '+q+' ».'};
  }catch(e){if(seq!==addSeq)return;addSearch={items:valid?[{login,name:login,unchecked:true}]:[],msg:'Recherche impossible ('+e.message+').'+(valid?' Tu peux quand même ajouter le pseudo tel quel :':'')}}
  renderSettings();
}
// chaînes ajoutées en mode « Ce navigateur » mais pas encore suivies par le collecteur
// « Ignorer » range ces chaînes dans localIgnored : la liste du mode « Ce navigateur » reste intacte.
const pendingLocal=()=>isCloud()&&cloud.last?[...new Set(cfg.localChans||[])].filter(c=>/^[a-z0-9_]{2,25}$/.test(c)&&!cfg.chans.includes(c)&&!(cfg.localIgnored||[]).includes(c)):[];
/* ---------- onglet Audiences : « En commun » (legacy:overlap) et « Qui va où » (legacy:flows) ----------
   Un « changement de stream » = le message suivant d'une même personne (empreinte) arrive chez une autre chaîne, moins de
   3 h après. Depuis le collecteur 1.5, chaque passage est compté message par message (table switches), allers-retours
   compris. Avant, il n'y a que l'estimation tirée des présences (premier et dernier message de la journée sur chaque
   chaîne), qui ne voit pas les va-et-vient d'une même soirée. Pour chaque viewer, jour et sens, on garde le plus grand
   des deux : les jours d'avant la mise à jour gardent leur estimation, les suivants ont le compte exact. */
const OV_OFTEN=3; // « changent souvent » : au moins 3 changements sur la période
const OV_FILTERS=[['all','Tous'],['multi','Sur 2 chaînes ou plus'],['move','Ont changé de stream'],['often',`Souvent (${OV_OFTEN} fois ou plus)`]];
function moversOf(pres,sw=[]){
  const by=new Map();for(const p of pres){let a=by.get(p.u);if(!a)by.set(p.u,a=[]);a.push(p)}
  const T=new Map(),slot=(u,d,a,b)=>{const k=u+'|'+d+'|'+a+'|'+b;let o=T.get(k);if(!o)T.set(k,o={u,a,b,n:0});return o};
  if(sw.length)for(const s of sw)slot(s.u,s.d,s.a,s.b).n+=s.n; // compte du collecteur, la même source que les migrations
  else for(const [u,arr] of by){arr.sort((a,b)=>a.f-b.f); // sans lui : estimation d'après le premier et le dernier message
    for(let i=1;i<arr.length;i++){const a=arr[i-1],b=arr[i];if(a.c===b.c)continue;const gap=b.f-a.l;if(gap<-10*MIN||gap>3*HOUR)continue;slot(u,dayKey(b.f),a.c,b.c).n++}}
  for(const arr of by.values())arr.sort((a,b)=>a.f-b.f); // les parcours se lisent dans l'ordre
  const V=new Map();for(const [u,arr] of by)V.set(u,{u,chans:new Set(arr.map(p=>p.c)),moves:0,rows:arr});
  const F=new Map();
  for(const o of T.values()){const v=V.get(o.u);if(v)v.moves+=o.n;
    const fk=o.a+'>'+o.b;let x=F.get(fk);if(!x)F.set(fk,x={a:o.a,b:o.b,users:new Set()});x.users.add(o.u)}
  return {V,flows:[...F.values()].map(x=>({a:x.a,b:x.b,n:x.users.size})).sort((x,y)=>y.n-x.n)}}
const ovKeep=(v,f)=>f==='multi'?v.chans.size>=2:f==='move'?v.moves>=1:f==='often'?v.moves>=OV_OFTEN:true;
// Onglet « Audiences » : l'ancien code calcule, React affiche (événements « legacy:overlap » et « legacy:flows », voir
// app/src/legacy/bridge.ts). Le filtre de viewers ne s'applique qu'à « En commun » ; il passe par setOverlapFilter() (gardé dans ce navigateur).
function setOverlapFilter(f){cfg.ovFilter=f;saveCfg();render()}
const SPREAD_COLS='d,actives,one,two,more,single,talk3,talk3one,movers,often';
const MOVE_FILTER='&c=eq.'+encodeURIComponent('*>'),MOVE_KEYS=['*','*>','*3'];
// Lancer les lectures avant de parcourir la copie locale. Ne jamais présenter le détail
// des dernières heures à la place des résumés d'une période encore en chargement.
function audienceState(){
  if(period==='today'||!isCloud()||!cfg.chans.length)return 'ready';
  const roll=rollEntry(),spread=rowsEntry('daily_spread',SPREAD_COLS,'','d.asc',dayKey(Date.now()));
  const first=firstEntry('daily_hll',MOVE_FILTER);
  const reads=[spread,firstEntry('daily_spread'),first,rpcEntry('period_pairs'),rpcEntry('period_flows')];
  if(first.rows?.length)reads.push(reachEntry(MOVE_KEYS,reachDays(first.rows[0].d)));
  if(period==='30d')reads.push(weeksEntry());
  if(period==='90d'||period==='all')reads.push(raidsEntry());
  if(roll?.busy||rollHead.busy||reads.some(e=>e.busy))return 'loading';
  if(!roll?.data||reads.some(e=>e.failed))return 'error';
  return spread.rows?.length?'ready':'empty'}
function renderAudiences(q){
  $('t-audiences').innerHTML='';
  const daily=isCloud()&&period!=='today'?dayRows():null;
  const {V}=moversOf(q.pres,q.sw);
  renderOverlap(q,V,daily);renderFlows(q,{V,daily});
  window.dispatchEvent(new CustomEvent('legacy:audienceState',{detail:'ready'}))}

const AUD_PAIRS=7,AUD_MATRIX=7,AUD_MIN_ROW=20; // paires montrées, côté de la matrice, actifs minimum pour une part « ont changé »
// Répartition des viewers actifs selon le nombre de chaînes où ils écrivent, sans le filtre. msgs : messages de chacun sur la période
// (somme de presence.n), pour la part « un seul message » et la part parmi ceux qui ont écrit au moins 3 messages.
function spreadOf(pres,V){
  const msgs=new Map();for(const p of pres)msgs.set(p.u,(msgs.get(p.u)||0)+p.n);
  const o={total:V.size,one:0,two:0,more:0,single:0,talk3:0,talk3one:0};
  for(const v of V.values()){const k=v.chans.size,m=msgs.get(v.u);
    if(k===1)o.one++;else if(k===2)o.two++;else o.more++;
    if(m===1)o.single++;
    if(m>=3){o.talk3++;if(k===1)o.talk3one++}}
  return {...o,chans:shown().length};
}
/* « En commun » sur 7 jours et plus (2.21.0) : les viewers communs d'un MÊME JOUR, journées additionnées (pairDays), et les compteurs
   d'après daily_spread. null : « Aujourd'hui », mode « Ce navigateur », lecture pas encore arrivée ou en échec : le détail, comme avant.
   OV_KEY : pour chaque filtre, le compte à prendre dans la paire puis dans les viewers actifs de la chaîne. */
const OV_KEY={all:['n','uniq'],multi:['multi','multi'],move:['move','movers'],often:['often','often']};
const OV_NOTE_JOUR={multi:'écrivent sur au moins 2 chaînes suivies le même jour',move:'ont changé de stream dans la journée',often:`ont changé de stream ${OV_OFTEN} fois ou plus le même jour`};
const OV_TIPS_JOUR={all:'Ont écrit au moins un message',multi:'Ont écrit sur au moins 2 chaînes suivies le même jour',
  move:'Ont changé de stream au moins une fois dans la journée (message suivant chez une autre chaîne, moins de 3 h après)',often:`Ont changé de stream ${OV_OFTEN} fois ou plus dans la journée`};
function overlapPairs(f,R){
  if(!isCloud()||period==='today')return null;
  const P=pairDays();if(!P||!P.first||!R.full)return null;
  const S=new Set(shown()),today=dayKey(Date.now()),[nk,ak]=OV_KEY[f]||OV_KEY.all;
  // journées terminées de la moyenne ; avec un filtre, seulement celles où les passages sont connus
  const done=new Set();for(const r of R.rows)if(r.d<today&&S.has(r.c)&&(f==='all'||(r.movers!=null&&P.moveFirst&&r.d>=P.moveFirst)))done.add(r.d);
  // aujourd'hui entre dans le cumul (la part), pas dans la moyenne par jour ; 0,01 : « moins de 0,1 », jamais zéro pour une paire vue
  const T=dayCrowd(today).pairs,moy=p=>{const t=T.get(p.a+'|'+p.b);return Math.max(done.size?(p[nk]-(t?t[nk==='multi'?'n':nk]:0))/done.size:p[nk],0.01)};
  const act=c=>{const o=P.act.get(c);return o?o[ak]:0},keys=shown().filter(c=>act(c)>0),K=new Set(keys),M=new Map(P.pairs.map(p=>[p.a+'|'+p.b,p]));
  const pairs=P.pairs.filter(p=>p[nk]>0&&K.has(p.a)&&K.has(p.b)).map(p=>{let a=p.a,b=p.b;if(act(a)>act(b))[a,b]=[b,a];
    const A=act(a),B=act(b),n=Math.min(p[nk],A);return {a:who(a),b:who(b),n:moy(p),share:n/A,j:n/(A+B-n),total:n}})
    .sort((x,y)=>y.j-x.j).slice(0,AUD_PAIRS).sort((x,y)=>y.share-x.share||y.total-x.total);
  const top=[...keys].sort((a,b)=>act(b)-act(a)).slice(0,AUD_MATRIX);
  const matrix={rows:top.map(a=>({k:a,size:act(a),who:who(a),cells:top.map(b=>{if(a===b)return null;const p=M.get(a<b?a+'|'+b:b+'|'+a),n=p?p[nk]:0;
    return {r:Math.min(n,act(a))/act(a),n:n?moy(p):0}})}))};
  return {matrix,chans:keys.length,pairs,jours:{label:f==='all'?P.label:P.moveLabel},since:f==='all'?P.first:P.moveFirst||today}}
// La répartition (1 chaîne, 2, plus) des viewers actifs de chaque journée. spread : totaux des journées terminées (les parts) ;
// spreadJours, counts : en moyenne par journée terminée ; share : part de chaque filtre, sur les journées qui le mesurent.
function overlapSpread(){
  const R=sumRows('daily_spread',SPREAD_COLS,{order:'d.asc'});
  if(!R||!R.rows.length)return null;
  const today=dayKey(Date.now()),rows=R.rows.filter(r=>r.d<today&&!R.days.includes(r.d));
  // Compléter la veille si le résumé manque encore, sans ajouter la journée en cours.
  for(const d of R.days)if(d<today){const x=dayCrowd(d).spread;if(x.actives)rows.push(x)}
  const somme=(l,k)=>l.reduce((a,r)=>a+(+r[k]||0),0),moy=(l,k)=>l.length?somme(l,k)/l.length:0;
  const tot={};for(const k of ['actives','one','two','more','single','talk3','talk3one'])tot[k]=somme(rows,k);
  if(!tot.actives)return null;
  const mv=rows.filter(r=>r.movers!=null),mvA=somme(mv,'actives');
  return {spread:{total:tot.actives,one:tot.one,two:tot.two,more:tot.more,single:tot.single,talk3:tot.talk3,talk3one:tot.talk3one,chans:shown().length},
    spreadJours:{total:moy(rows,'actives'),one:moy(rows,'one'),two:moy(rows,'two'),more:moy(rows,'more'),label:R.label},
    counts:{all:moy(rows,'actives'),multi:moy(rows,'two')+moy(rows,'more'),move:mvA?moy(mv,'movers'):null,often:mvA?moy(mv,'often'):null},
    share:{multi:(tot.two+tot.more)/tot.actives,move:mvA?somme(mv,'movers')/mvA:null,often:mvA?somme(mv,'often')/mvA:null}}}
// « En commun ». Paires : les AUD_PAIRS qui se ressemblent le plus (pairsOf), puis rangées sur le pourcentage affiché.
function renderOverlap(q,V,daily){
  const f=cfg.ovFilter||'all',L=overlapPairs(f,daily),E=overlapSpread();
  const ctx={raids:raidTickerData(q),since:q.t0?dayKey(q.t0):''};
  if(L){
    const {since,...paires}=L;
    const detail={...paires,ctx:{...ctx,since},filter:f,
      spread:E?.spread??spreadOf(q.pres,V),spreadJours:E?.spreadJours,
      filters:OV_FILTERS.map(([key,label])=>({key,label,tip:OV_TIPS_JOUR[key],count:E?E.counts[key]:null})),
      filterNote:f==='all'?null:{count:E?E.counts[f]:null,desc:OV_NOTE_JOUR[f],share:E?E.share[f]:null,total:E?E.counts.all:null},
      filtersLabel:E?E.spreadJours.label:''};
    window.dispatchEvent(new CustomEvent('legacy:overlap',{detail}));
    return
  }
  const vs=[...V.values()],N=vs.length;
  const cnt={all:N,multi:0,move:0,often:0};for(const v of vs)for(const k of ['multi','move','often'])if(ovKeep(v,k))cnt[k]++;
  const pres=f==='all'?q.pres:q.pres.filter(p=>ovKeep(V.get(p.u),f));
  const by=usersBy(pres,p=>p.c),keys=shown().filter(c=>by.get(c)&&by.get(c).size);
  const OV_NOTE={multi:'écrivent sur au moins 2 chaînes suivies',move:'ont changé de stream au moins une fois',often:`ont changé de stream ${OV_OFTEN} fois ou plus`};
  const pairs=pairsOf(by,keys).filter(p=>p.n>0).slice(0,AUD_PAIRS).sort((x,y)=>y.share-x.share||y.n-x.n);
  const top=[...keys].sort((a,b)=>by.get(b).size-by.get(a).size).slice(0,AUD_MATRIX);
  const detail={
    filter:f,filters:OV_FILTERS.map(([k,l])=>({key:k,label:l,tip:OV_TIPS[k],count:cnt[k]})),
    filterNote:f!=='all'?{count:cnt[f],desc:OV_NOTE[f],share:cnt[f]/(N||1),total:N}:null,
    spread:spreadOf(q.pres,V),matrix:matrixData(top,by,true),chans:keys.length,pairs,
    ctx};
  if(E){detail.spread=E.spread;detail.spreadJours=E.spreadJours}
  window.dispatchEvent(new CustomEvent('legacy:overlap',{detail}));
}
const OV_TIPS={all:'Ont écrit au moins un message sur la période',multi:'Ont écrit sur au moins 2 chaînes suivies',
  move:'Ont changé de stream au moins une fois (message suivant chez une autre chaîne, moins de 3 h après)',often:`Ont changé de stream ${OV_OFTEN} fois ou plus`};

// Raids de 90 jours et de « Tout » : la copie du navigateur n'en garde que 60 jours, les plus anciens se lisent dans raid_events (gardés
// à vie). null : période plus courte, pas de base ou lecture pas (encore) arrivée : les raids de la copie, avec leur étiquette.
function raidsEntry(cut=parisMidnight(Date.now()-58*DAY)){
  return sumRead(`raid_events?select=ts,from_channel,to_channel,viewers&ts=gte.${periodStart()}&ts=lt.${cut}&order=ts.asc,id.asc`)}
function periodRaids(q){
  if(!isCloud()||(period!=='90d'&&period!=='all'))return null;
  const cut=parisMidnight(Date.now()-58*DAY),e=raidsEntry(cut);
  if(!e.rows)return null;
  const S=new Set(shown());
  return distinctRaids(e.rows).filter(r=>S.has(r.to)).map(r=>({t:r.ts,c:r.to,from:r.from,n:r.viewers})).concat(q.raids.filter(x=>x.t>=cut))}
// Trajets et tableau chaîne par chaîne sur 7 jours et plus (2.21.0) : journées terminées des résumés et jour en cours (flowDays, dayRows).
// Des sommes de journées : une même personne revenue un autre jour compte à nouveau. null : « Aujourd'hui » ou résumés pas lus (détail).
function flowsDays(raids,R){
  if(!isCloud()||period==='today')return null;
  const F=flowDays();if(!F||!F.first||!R.full)return null;
  const S=new Set(shown()),today=dayKey(Date.now()),raided=new Set(raids.map(r=>`${String(r.from||'').toLowerCase()}|${r.c}`));
  const bal=new Map(),of=c=>{let o=bal.get(c);if(!o)bal.set(c,o={in:0,out:0});return o};
  for(const f of F.flows){of(f.a).out+=f.n;of(f.b).in+=f.n}
  const by=new Map(),done=new Set();for(const r of R.rows){if(!S.has(r.c))continue;if(r.d<today)done.add(r.d);let l=by.get(r.c);if(!l)by.set(r.c,l=[]);l.push(r)}
  const somme=(l,k)=>l.reduce((a,r)=>a+(+r[k]||0),0),rows=[];
  for(const c of shown()){
    const l=by.get(c)||[],o=bal.get(c),vus=somme(l,'unique_chatters');if(!o&&vus<AUD_MIN_ROW)continue;
    // en moyenne par journée terminée depuis la première de la chaîne ; la part, sur les seules journées où les passages sont connus
    const d1=l.reduce((a,r)=>r.d<a?r.d:a,'9999'),term=l.filter(r=>r.d<today),nj=[...done].filter(d=>d>=d1).length,
      k=l.filter(r=>r.movers!=null),ku=somme(k,'unique_chatters'),io=o||{in:0,out:0};
    rows.push({...who(c),n:term.length?somme(term,'unique_chatters')/nj:vus,m:ku>=AUD_MIN_ROW?somme(k,'movers')/ku:null,in:io.in,out:io.out,net:io.in-io.out})}
  const g=F.flows.filter(f=>f.gap!=null),gn=g.reduce((a,f)=>a+f.n,0);
  return {total:F.flows.reduce((a,f)=>a+f.n,0),routes:F.flows.length,medianGap:gn?dur(g.reduce((a,f)=>a+f.gap*f.n,0)/gn):'',
    flows:F.flows.slice(0,20).map(f=>({a:who(f.a),b:who(f.b),n:f.n,passages:f.passages,gap:f.gap!=null?dur(f.gap):'',raid:raided.has(`${f.a}|${f.b}`)})),
    rows:rows.sort((a,b)=>b.net-a.net||b.n-a.n),
    jours:{dates:`du ${shortDay(F.first)} au ${shortDay(today)}`,label:F.label,gapLabel:F.gapLabel,partLabel:sinceLabel(colFirst(R.rows,'movers'))}}}
// « Ont changé de stream » et « Changent souvent » : des personnes différentes sur la période, journées terminées (esquisses de
// period_reach, ± 2,3 %), toutes sur les mêmes journées (celles où les passages sont connus). null : « Aujourd'hui » ou pas lu.
function flowsUniques(){
  const first=sumFirst('daily_hll',MOVE_FILTER);if(!first)return null;
  const U=sumReach(MOVE_KEYS,first);if(!U||!U.n.get('*')||!U.n.has('*>'))return null;
  return {actives:U.n.get('*'),move:U.n.get('*>'),often:U.n.get('*3')||0,uniques:{label:sinceLabel(U.from)}}}
// « Qui va où ». Sert aussi au rapport général et au CSV (lib/export-utils.ts).
function renderFlows(q,shared){
  // Le rapport appelle aussi renderFlows directement, sans les calculs partagés de la page.
  const V=shared?.V??moversOf(q.pres,q.sw).V;
  const daily=shared?.daily??(isCloud()&&period!=='today'?dayRows():null);
  const {flows}=flowsOf(q.pres,q.sw);
  const bal=new Map();for(const f of flows){bal.set(f.a,(bal.get(f.a)||{in:0,out:0}));bal.set(f.b,(bal.get(f.b)||{in:0,out:0}));bal.get(f.a).out+=f.n;bal.get(f.b).in+=f.n}
  const older=periodRaids(q),raids=[...(older||q.raids)].sort((a,b)=>b.t-a.t);
  loadAvatars(raids.slice(0,50).map(r=>String(r.from||'').toLowerCase()).filter(Boolean));
  const gaps=flows.flatMap(f=>f.gaps);
  // On ne sait pas quel passage vient d'un raid : le trajet qui en a connu un sur la période porte seulement un signe.
  // le signe « raid » d'un trajet reste borné à la fenêtre des trajets (q.events), pas aux 60 jours des raids
  const raidPairs=new Set(q.events.filter(e=>e.type==='raid').map(r=>`${String(r.from||'').toLowerCase()}|${r.c}`));
  // viewers actifs qui changent de stream
  const mv=[...V.values()].filter(v=>v.moves>=1);
  // depuis quand les changements sont comptés exactement (premier jour présent dans la table switches)
  const swDays=Object.values(DB.switches||{}).map(s=>s.d),swStart=swDays.length?swDays.reduce((a,b)=>a<b?a:b):'';
  // chaîne par chaîne : part de ses viewers actifs qui ont changé de stream, arrivées et départs (personnes distinctes, une fois par trajet)
  const by=usersBy(q.pres,p=>p.c);
  const rows=shown().filter(c=>bal.has(c)||(by.get(c)&&by.get(c).size>=AUD_MIN_ROW)).map(c=>{
    const S=by.get(c)||new Set(),o=bal.get(c)||{in:0,out:0};let m=0;for(const u of S)if(V.get(u).moves>=1)m++;
    return {...who(c),n:S.size,m:S.size>=AUD_MIN_ROW?m/S.size:null,in:o.in,out:o.out,net:o.in-o.out}}).sort((a,b)=>b.net-a.net||b.n-a.n);
  // les parcours les plus nomades (anonymes : seulement le début de l'empreinte)
  const top=[...mv].sort((a,b)=>b.moves-a.moves||b.chans.size-a.chans.size).slice(0,10).map(v=>{
    const st=[];for(const p of v.rows)if(!st.length||st[st.length-1].c!==p.c)st.push(p);
    const f0=v.rows[0].f,l0=maxOf(v.rows,p=>p.l);
    return {id:v.u.slice(0,6),moves:v.moves,chans:v.chans.size,path:st.slice(0,14).map(p=>({...who(p.c),when:dayLbl(p.f)+' '+hhmm(p.f)})),more:Math.max(0,st.length-14),
      span:`${dayLbl(f0)} ${hhmm(f0)} → ${dayKey(f0)===dayKey(l0)?'':dayLbl(l0)+' '}${hhmm(l0)}`}});

  const detail={
    total:flows.reduce((s,f)=>s+f.n,0), routes:flows.length, medianGap:gaps.length?dur(median(gaps)):'',
    actives:V.size,move:mv.length,often:mv.filter(v=>v.moves>=OV_OFTEN).length,oftenAt:OV_OFTEN,
    swStart:swStart?swStart.split('-').reverse().join('/'):'',
    raidCount:raids.length,raidViewers:raids.reduce((s,r)=>s+(r.n||0),0),
    flows:flows.slice(0,20).map(f=>({a:who(f.a),b:who(f.b),n:f.n,gap:f.gaps.length?dur(median(f.gaps)):'',raid:raidPairs.has(`${f.a}|${f.b}`)})),
    rows,top,today:flowsToday(),
    raids:raids.slice(0,50).map(r=>({when:when(r.t),from:r.from?{...who(String(r.from).toLowerCase()),name:String(r.from)}:null,to:who(r.c),n:r.n||0}))};
  Object.assign(detail,flowsDays(raids,daily),flowsUniques());
  detail.carte=flowsCarte(detail);
  if(older)detail.raidsDepuis='';
  // Sur 7 jours seulement : passages des journées passées (chantier C1), champ « byDay » ajouté à l'événement. La page reçoit d'abord, sans
  // attendre, tout le reste ; la base est interrogée à part (résultat gardé 10 min : le rollup ne change que la nuit) et l'événement est
  // réémis avec byDay à l'arrivée. Échec ou base pas à jour : pas de byDay, aucune erreur visible, la carte garde la journée en cours.
  const semaine=period==='7d',fd0=semaine?dayKey(periodStart()):'',fd1=dayKey(Date.now()),fk=fd0+'|'+fd1,fc=flowsDayCache;
  const fresh=fc.key===fk&&Date.now()-fc.at<(fc.data?600000:120000);
  if(fc.key===fk&&fc.data)detail.byDay=flowsDayRows(fc.data); // même périmé, le temps de la relecture
  fc.last={fk,detail};
  window.dispatchEvent(new CustomEvent('legacy:flows',{detail}));
  if(semaine&&!fresh&&isCloud()&&fc.pending!==fk){fc.pending=fk;
    flowsByDay(fd0,fd1).then(rows=>{fc.pending=null;if(rows||fc.key!==fk)fc.data=rows;fc.key=fk;fc.at=Date.now();
      const L=fc.last;if(rows&&tab==='audiences'&&L&&L.fk===fk)window.dispatchEvent(new CustomEvent('legacy:flows',{detail:{...L.detail,byDay:flowsDayRows(rows)}}))
    }).catch(()=>{fc.pending=null})}
}
// Journée en cours pour la carte des migrations : le résumé de nuit ne l'a jamais. Même définition que lui (personnes distinctes par
// trajet d'après « switches », les 12 plus gros trajets) ; le délai médian vient des présences. Indépendant du sélecteur de période.
function flowsToday(){
  const t0=parisMidnight(Date.now()),d=dayKey(Date.now()),S=new Set(shown());
  const pres=Object.values(DB.presence).filter(p=>p.d===d&&S.has(p.c));
  const sw=Object.values(DB.switches||{}).filter(s=>s.d===d&&S.has(s.a)&&S.has(s.b));
  const raided=new Set(DB.events.filter(e=>e.type==='raid'&&e.t>=t0&&S.has(e.c)).map(e=>`${String(e.from||'').toLowerCase()}|${e.c}`));
  return {d,routes:flowsOf(pres,sw).flows.slice(0,12).map(f=>({a:who(f.a),b:who(f.b),n:f.n,gap:f.gaps.length?dur(median(f.gaps)):'',raid:raided.has(`${f.a}|${f.b}`)}))};
}
// Passages par jour et par paire de chaînes (fonction SQL flows_by_day, voir schema.sql) : viewers distincts du jour, passages, part
// organique et part raid (borne haute). null si pas de base Supabase, base pas à jour ou erreur : l'onglet garde son comportement actuel.
const flowsDayCache={key:'',at:0,data:null,pending:'',last:null};
async function flowsByDay(d0,d1){
  if(!isCloud())return null;
  try{const rows=await sbReq('rpc/flows_by_day',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:cfg.sbCode||'',d0,d1})});
    return (rows||[]).map(r=>({d:r.jour,a:who(r.source),b:who(r.cible),viewers:r.viewers,passages:r.passages,organic:r.organique,raid:r.raid}))}
  catch(e){return null}}
// mêmes chaînes que le reste de la page (suivies et affichées) ; la journée en cours vient de flowsToday(), jamais du rollup. La veille
// vient du détail tant que la nuit ne l'a pas résumée.
function flowsDayRows(rows){const S=new Set(shown()),now=Date.now(),today=dayKey(now),y=dayKey(yesterdayStart(now));
  return rows.filter(r=>r.d!==today&&S.has(r.a.c)&&S.has(r.b.c)).concat(rows.some(r=>r.d===y)?[]:flowsHier().slice(0,12))}
// Les trajets de la veille d'après le détail (dayCrowd), au format de flowsByDay, du plus emprunté au moins emprunté.
function flowsHier(){
  const now=Date.now(),t0=yesterdayStart(now),t1=parisMidnight(now),d=dayKey(t0),S=new Set(shown());
  const raided=new Set(DB.events.filter(e=>e.type==='raid'&&e.t>=t0&&e.t<t1&&S.has(e.c)).map(e=>`${String(e.from||'').toLowerCase()}|${e.c}`));
  return [...dayCrowd(d).flows.values()].sort((x,y)=>y.n-x.n).map(f=>{const r=raided.has(`${f.a}|${f.b}`)?f.passages:0;
    return {d,a:who(f.a),b:who(f.b),viewers:f.n,passages:f.passages,organic:f.passages-r,raid:r}})}
/* Les étapes de la carte des migrations au-delà de 7 jours (demande du 26/12), 12 trajets au plus par étape :
     30 jours : quatre semaines (lib/periodes.ts, quatreSemaines), chaque trajet en moyenne par journée terminée ;
     90 jours et Tout : une seule carte, le condensé des trajets les plus empruntés (F.flows : personnes de chaque journée, additionnées).
   Sommes de period_flows : tous les trajets de chaque journée, pas seulement ses 12 premiers. undefined : « Aujourd'hui », 7 jours ou mode
   « Ce navigateur » ; null : lecture en cours ou en échec. */
function weeksEntry(today=dayKey(Date.now()),T=window.periodes.quatreSemaines(today)){
  const y=dayBefore(today,1);
  return sumRead('semaines|period_flows|'+T[0].de+'|'+y,()=>Promise.all(T.map(t=>sbReq('rpc/period_flows',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({d0:t.de,d1:t.a<y?t.a:y})}))))}
function flowsCarte(F){
  if(!isCloud()||period==='today'||period==='7d')return undefined;
  // base neuve : lue, mais sans journée résumée
  if(period!=='30d'&&!F.jours){const R=rpcSum('period_flows');return R&&!R.days?{pas:'periode',etapes:[]}:null}
  if(period!=='30d')return {pas:'periode',etapes:[{d:F.jours.dates,nom:'condensé '+F.jours.dates,routes:F.flows.slice(0,12).map(({a,b,n,raid})=>({a,b,n,raid}))}]};
  const today=dayKey(Date.now()),y=dayBefore(today,1),T=window.periodes.quatreSemaines(today),S=new Set(shown());
  const e=weeksEntry(today,T);
  if(!e.rows)return null;
  return {pas:'semaine',etapes:T.flatMap((t,i)=>{
    const R=e.rows[i],M=new Map(),add=(a,b,n,raid)=>{const k=a+'|'+b,o=M.get(k);if(o){o.n+=n;o.raid=o.raid||raid}else M.set(k,{a,b,n,raid})};let j=R.days;
    for(const [a,b,n,,,r] of R.flows)if(S.has(a)&&S.has(b))add(a,b,n,r>0);
    // une journée ne compte que si elle a des trajets, comme dans period_flows
    const hier=i===3&&R.to!==y?flowsHier():[];if(hier.length)j++;
    for(const f of hier)add(f.a.c,f.b.c,f.viewers,f.raid>0);
    return j?[{d:t.de,nom:t.long,court:t.court,jours:j,routes:[...M.values()].sort((x,z)=>z.n-x.n).slice(0,12).map(o=>({a:who(o.a),b:who(o.b),n:o.n/j,raid:o.raid}))}]:[]})}}
// état de la connexion à l'API Twitch (aussi repris après « Générer le jeton »)
const apiStatusLbl=()=>!apiReady()?'API non configurée.':apiState==='ok'?'API connectée.':apiState?'Erreur : '+apiState:'API configurée, test au prochain démarrage.';
// Réglages : l'ancien code rassemble l'état, React affiche (événement « legacy:settings », voir app/src/legacy/bridge.ts)
function renderSettings(){
  const c=cfg.mode==='cloud';
  const priv='Le texte des messages n\'est jamais stocké, et les pseudos sont remplacés par une empreinte : seulement qui a écrit (sous forme d\'empreinte), où, quand et combien, plus des compteurs anonymes (emotes, mots, ambiance). Les dates suivent l\'heure de Paris.';
  const RT=(cloud.status&&cloud.status.retention)||{};
  const np=Object.keys(DB.presence).length,nm=Object.keys(DB.minutes).length;
  const d={mode:cfg.mode,modeNote:c?'Les données viennent du collecteur qui tourne sur ton PC et les envoie dans Supabase. La page se met à jour toute seule chaque minute, même ouverte sur un autre appareil.':'La page écoute elle-même les chats tant qu\'elle reste ouverte. Les données restent dans ce navigateur.',
    sbUrl:cfg.sbUrl||'',sbKey:cfg.sbKey||'',sbCode:cfg.sbCode||'',sbMsg:smsg.sb||(!c?'':!isCloud()?'Colle l\'URL et la clé publique du projet Supabase du collecteur.':cloud.err?'Erreur : '+cloud.err:cloud.last?`Connecté · dernière synchro il y a ${ago(cloud.last)}`+(cloud.status&&cloud.status.last_seen?` · collecteur vu il y a ${ago(cloud.status.last_seen)}`+(cloud.status.version?` (v${cloud.status.version})`:''):' · le collecteur n\'a encore rien envoyé')+dbSizeLbl()+(cfg.sbCode?'':' · sans le code, la liste des chaînes est en lecture seule'):'Connexion…'),
    sbEtat:!c?'local':!isCloud()?'vide':cloud.err?'erreur':cloud.last?'ok':'attente',
    sbVu:cloud.last?`dernière synchro il y a ${ago(cloud.last)}`+(cloud.status&&cloud.status.last_seen?` · collecteur vu il y a ${ago(cloud.status.last_seen)}`:''):'',
    chans:cfg.chans.map(x=>({...who(x),live:hasApi()&&liveData()&&!!(info[x]&&info[x].live)})),chanLimit:isCloud()?MAX_CLOUD_CHANS:null,chansMsg:smsg.chans,
    addSearch:addSearch?{msg:addSearch.msg||'',items:addSearch.items.map(x=>({login:x.login,name:x.name,img:x.img||'',live:!!x.live,viewers:x.viewers??null,lang:x.lang||'',game:x.g||'',unchecked:!!x.unchecked,followed:cfg.chans.includes(x.login)}))}:null,
    apiReady:apiReady(),pendingLocal:pendingLocal(),clientId:cfg.clientId||'',token:cfg.token||'',apiMsg:smsg.api||apiStatusLbl(),
    apiEtat:!apiReady()?'vide':apiState==='ok'?'ok':apiState?'erreur':'attente',
    dbNote:c
    ?`Les données sont dans la base Supabase du collecteur ; ce navigateur en garde une copie pour s'afficher vite. ${priv} Dans la base, le détail par minute est gardé ${nJ(+RT.minutes||7)}, les présences ${nJ(+RT.presence||1)} en plus du jour en cours, les relevés de viewers ${nJ(+RT.snaps||3)} et les événements ${nJ(+RT.events||3)} (réglables dans config.json) ; mots et emotes, VOD et clips 30 jours ; réglages des chaînes et périodes d'écoute 60 jours. « Sauvegarde complète » enregistre cette copie ; « Tout effacer » la vide puis la retélécharge depuis la base.`
    :`Tout reste dans ce navigateur. ${priv} Le détail par minute est gardé 14 jours ; mots et emotes, relevés de viewers, VOD et clips 30 jours ; le reste 60 jours.`,
    dbMsg:smsg.db,dbLignes:{presence:np,minutes:nm,releves:DB.snaps.length,evenements:DB.events.length},
    garde:c?{minutes:+RT.minutes||7,presence:+RT.presence||1,releves:+RT.snaps||3,evenements:+RT.events||3}:null};
  smsg.sb=smsg.api=smsg.db=''; // messages ponctuels : affichés une fois
  window.dispatchEvent(new CustomEvent('legacy:settings',{detail:d}));
}

// Durée longue en jours au-delà de 24 h (« 3 j 4 h ») ; dur() reste en heures (« 76 h 04 »).
const durJ=ms=>{const h=Math.floor(ms/HOUR);return h<24?dur(ms):Math.floor(h/24)+' j '+(h%24)+' h'};
// État du relevé pour la pilule de l'en-tête (React, événement « legacy:status », voir app-header.tsx).
// La pilule est tronquée : elle ne montre que l'état court (head), précédé du problème s'il y en a un (alerts) ;
// les chiffres (facts), le détail des problèmes et la marche à suivre (note, action) s'ouvrent au clic.
const pushStatus=()=>{const o=statusOf(),d=$('dot');if(d){if(o.alerts.length)d.dataset.alert='1';else delete d.dataset.alert} // data-alert : le point passe à l'ambre dès qu'il y a un problème, même si l'écoute tourne (point vert)
  window.dispatchEvent(new CustomEvent('legacy:status',{detail:o}))};
// Une erreur technique (message brut de Twitch, de Supabase ou du navigateur) devient un problème lisible : un titre court,
// ce qui se passe et quoi faire, puis le message brut en petit pour qui veut chercher plus loin (alerts : [titre, explication,
// message brut, onglet où régler le problème]).
function explainErr(src,raw,fallbackTitle){const m=String(raw==null?'':raw);let t,x,g='';
  const net=/failed to fetch|networkerror|load failed|network request/i.test(m);
  if(src==='api'){
    if(/401|jeton refusé/i.test(m)){t='Jeton Twitch refusé';x='Twitch n\'accepte plus le jeton : les viewers et les lives ne sont plus relevés. Génère-en un nouveau dans Réglages, section API Twitch.';g='settings'}
    else if(/erreur 429/.test(m)){t='Twitch limite les requêtes';x='Trop de demandes ont été envoyées à Twitch. Le relevé reprend tout seul dans quelques minutes.'}
    else if(/erreur 5\d\d/.test(m)){t='Twitch ne répond pas';x='Le service Twitch est en panne ou surchargé. Le relevé reprend tout seul dès qu\'il revient.'}
    else if(net){t='Twitch injoignable';x='Ce navigateur n\'arrive pas à joindre Twitch. Vérifie ta connexion : le relevé reprend tout seul.'}
    else{t='API Twitch en erreur';x='Le relevé des viewers et des lives est interrompu. Vérifie la clé et le jeton dans Réglages, section API Twitch.';g='settings'}
  }else{
    if(m.startsWith('words : ')){t='Synchronisation incomplète';x='La lecture des mots et des emotes a échoué. Ces données et les tables suivantes peuvent être incomplètes. Le tableau réessaiera au prochain cycle.';g='settings'}
    else if(/code du tableau de bord/i.test(m)){t='Code du tableau refusé';x='La base ne l\'accepte pas. S\'il manque ou diffère de « codeTableau » dans config.json, colle-le dans Réglages, section Source des données. S\'il est juste, ton adresse est peut-être bloquée 30 minutes après trop d\'essais ratés : attends.';g='settings'}
    else if(/base pas à jour/i.test(m)){t='Base à mettre à jour';x='La base n\'a pas la dernière version du schéma. Exécute schema.sql dans Supabase (éditeur SQL), puis recharge.'}
    else if(/supabase (401|403)/i.test(m)){t='Accès à la base refusé';x='Supabase refuse la clé. Vérifie l\'URL et la clé dans Réglages, section Source des données.';g='settings'}
    else if(/supabase 5\d\d/i.test(m)){t='Base indisponible';x='Supabase ne répond pas pour le moment. Réessaie dans quelques minutes, les données déjà reçues restent affichées.'}
    else if(net){t='Base injoignable';x='Ce navigateur n\'arrive pas à joindre Supabase. Vérifie ta connexion et l\'URL dans Réglages, section Source des données.';g='settings'}
    else{t=fallbackTitle;x='La base n\'a pas pu être lue. Réessaie dans quelques minutes ; si cela dure, vérifie l\'URL et la clé dans Réglages.';g='settings'}
  }
  return [t,x,m,g]}
function statusOf(){
  const today=dayKey(Date.now()),F=new Set(cfg.chans),users=new Set();for(const p of Object.values(DB.presence))if(p.d===today&&F.has(p.c))users.add(p.u);
  const facts=[['Chaînes suivies',fmt(cfg.chans.length)],['Viewers actifs aujourd\'hui',fmt(users.size)]];
  // temps d'écoute cumulé depuis le premier lancement : un état du relevé, pas un chiffre de la période
  if(DB.trackedMs)facts.push(['Temps d\'écoute au total',durJ(DB.trackedMs)]);
  const alerts=[],o={head:'',short:'',alerts,facts,note:'',action:null}; // short : la même chose en un ou deux mots, pour la pilule sur téléphone
  if(cfg.mode==='cloud'){
    const s=cloud.status;
    if(!isCloud()){o.head='Collecteur à configurer';o.short='À configurer';o.note='Le collecteur 24h/24 n\'est pas encore relié : colle l\'URL et la clé Supabase dans Réglages.';o.action={label:'Ouvrir les Réglages',goto:'settings'}}
    else if(cloud.syncing&&cloud.progress){o.head=`Synchronisation… ${fmt(cloud.progress)} lignes`;o.short='Synchro…'}
    else if(!s&&cloud.err.startsWith('words : ')){o.head='';o.short='Synchro incomplète'}
    else if(!s||!s.last_seen){o.head='Collecteur jamais vu';o.short='Jamais vu';o.note='Lance le collecteur sur ton PC : il apparaîtra ici dès son premier envoi.'}
    else{
      if(collectorOnline()&&s.version)o.collectorVersion=s.version;
      o.head=collectorOnline()?'Collecteur en ligne':'Collecteur hors ligne depuis '+ago(s.last_seen);o.short=collectorOnline()?'En ligne':'Hors ligne';
      facts.push(['Dernier signal du collecteur','il y a '+ago(s.last_seen)]);
      if(s.api&&s.api!=='ok')alerts.push(explainErr('api',s.api));
      if(s.db_mb!=null){const mb=+s.db_mb;facts.push(['Base de données',`${fmt(mb)} Mo sur ${DB_LIMIT_MB}`]);
        if(mb>=400)alerts.push(['Base presque pleine',`${fmt(mb)} Mo sur ${DB_LIMIT_MB} : suis moins de chaînes, reconstruis les index gonflés ou passe à une offre payante (LISEZMOI.md §5).`])}
    }
    if(cloud.err)alerts.push(explainErr('db',cloud.err,s&&s.last_seen?'Synchronisation en échec':'Connexion à la base impossible'));
  }else if(running){
    o.head=o.short='En écoute';
    if(apiReady()){if(apiState&&apiState!=='ok')alerts.push(explainErr('api',apiState));else if(apiState==='ok')facts.push(['API Twitch','connectée'])}
  }else o.head=o.short='À l\'arrêt';
  return o;
}
// Période affichée : son nom et la plage réelle couverte par les relevés détaillés (« Tout » commence au premier jour relevé, pas à une
// date inventée ; 7 ou 30 jours commencent plus tard si les relevés sont plus récents). rollups : avec une base, hors « Aujourd'hui »,
// certains blocs de la Vue d'ensemble lisent les résumés quotidiens et remontent plus loin que cette plage ; React le dit sous le titre.
// Envoyée à React à chaque rendu.
const PERIOD_LBL={all:'Tout',today:'Aujourd\'hui','7d':'7 jours','30d':'30 jours','90d':'90 jours'};
function periodInfo(bounds=dataBounds()){
  const today=dayKey(Date.now()),t0=Math.max(periodStart(),bounds.common),first=bounds.first;
  const dm=d=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}),from0=t0?dayKey(t0):'';
  let range;
  if(!first)range='Pas encore de relevé';
  else{const from=from0&&from0>first?from0:first,days=Math.round((Date.parse(today)-Date.parse(from))/DAY)+1;
    range=period==='today'||days<=1?`Aujourd\'hui, ${dm(today)}`:`Du ${dm(from)} au ${dm(today)} (${days} jours)`}
  // Ce qui est demandé (asked, days) et ce que chaque source du détail en couvre (detail). La demande ne remonte pas avant la
  // première journée résumée. « Aujourd'hui » et le mode « Ce navigateur » : rien à signaler.
  const fr=period!=='today'&&isCloud()?rollFirst():'',noon=d=>parisMidnight(Date.parse(d+'T12:00:00Z'));
  const firstRoll=fr?noon(fr):0,p=periodStart(),detail={pres:'',mins:'',snaps:'',textes:'',raids:''};
  let asked=range,days=0;
  if(period!=='today'&&isCloud()){
    const from=Math.max(p,firstRoll)||(first?noon(first):0);
    if(from){days=Math.round((Date.parse(today)-Date.parse(dayKey(from)))/DAY)+1;asked=days<=1?`Aujourd'hui, ${dm(today)}`:`Du ${dm(dayKey(from))} au ${dm(today)} (${days} jours)`}
    {
      const P=window.periodes,d0=parisMidnight(Date.now()),mStart=bounds.minutes,sStart=bounds.snaps;
      const base={asked:p,firstRoll,today:d0,yesterday:yesterdayStart(Date.now()),label:t=>dm(dayKey(t))};
      const lbl=start=>P.sourceLabel({...base,start:isFinite(start)?start:0});
      let w='';for(const k in DB.words){const d=DB.words[k].d;if(!w||d<w)w=d}
      detail.pres=lbl(bounds.common);detail.mins=lbl(mStart);detail.snaps=lbl(laterOf(mStart,sStart));
      detail.textes=P.horizonLabel(p,firstRoll,noon(dayBefore(today,29)),30)||lbl(w?noon(w):0);
      detail.raids=P.horizonLabel(p,firstRoll,Date.now()-60*DAY,60);
    }
  }
  return {key:period,label:PERIOD_LBL[period]||'',range,asked,days,detail,rollups:period!=='today'&&isCloud(),show:tab!=='settings'&&tab!=='map'}}
function render(){
  if(summaryTimer!==null){clearTimeout(summaryTimer);summaryTimer=null}
  // Sur Audiences, les réponses intermédiaires ne déclenchent aucun calcul lourd.
  document.querySelectorAll('#period button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('on'))));
  if(tab==='audiences'){
    if(isCloud()&&period!=='today')rollFirst();
    const state=audienceState();
    if(state!=='ready'){
      window.dispatchEvent(new CustomEvent('legacy:audienceState',{detail:state}));
      return
    }
  }
  loadAvatars();
  pushStatus();
  // Émettre l'onglet actuel au premier rendu pour que React puisse l'obtenir
  if(!window.__tabBroadcasted){window.dispatchEvent(new CustomEvent('legacy:tab',{detail:tab}));window.__tabBroadcasted=true}
  const bounds=dataBounds();
  window.dispatchEvent(new CustomEvent('legacy:period',{detail:periodInfo(bounds)}));
  if(tab==='overview'){
    const pending=overviewPending();
    window.dispatchEvent(new CustomEvent('legacy:overviewPending',{detail:pending}));
    if(pending)return
  }
  if(cfg.mode==='cloud'){const s=cloud.status;$('dot').className='dot'+(isCloud()&&collectorOnline()&&!cloud.err?' on':isCloud()&&(cloud.err||(s&&s.last_seen))?' err':'')}
  else $('dot').className='dot'+(running&&ws&&ws.readyState===1?' on':apiState&&apiState!=='ok'&&running?' err':'');
  if(tab==='settings'){renderSettings();return}
  const q=Q(tab==='map',bounds);
  if(tab==='overview'||tab==='channel')q.roll=rollView();
  // Anneau des planètes (lib/planet.ts) : les 3 chaînes qui ont le plus de viewers actifs dans la vue en cours ; sans anneau
  // quand il y a 3 chaînes ou moins (toutes en auraient un, il ne distinguerait plus rien). Calculé avant l'événement de l'onglet.
  {const by=usersBy(q.pres,p=>p.c);window.planetRing=new Set(by.size>3?[...by].sort((a,b)=>b[1].size-a[1].size).slice(0,3).map(x=>x[0]):[])}
  // 24/11/2026 : « rosters » manquait dans cette table : sur cet onglet, chaque rafraîchissement levait « is not a function ».
  ({overview:renderOverview,channel:renderChannel,game:renderGame,chat:renderChat,clip:renderClip,audiences:renderAudiences,map:renderMap,rosters:window.renderRosters})[tab](q);
}

// Onglet « Rosters » : pour chaque chaîne suivie, l'ensemble des viewers actifs (empreintes) de la période et ses messages.
// React fait les réunions roster par roster (Net Reach). Événement « legacy:rosters », voir app/src/legacy/bridge.ts.
// Même périmètre que les Recoupements : toute personne qui a écrit au moins un message sur la période.
// 2.21.0 : span, journées terminées à lire avec period_reach (7 jours et plus, avec la base ; 0 : les ensembles du détail font foi) ;
// msgsLong, les messages de ces mêmes journées (dayRows), null tant qu'ils ne sont pas lus ; hier, la part de la journée d'hier, que
// les esquisses n'ont pas encore au début de la nuit. « Aujourd'hui » : avg et peak en plus,
// pour le Comparateur. proches : de quoi suggérer des rosters sur la période (chaînes par viewers actifs, duos par communs « le même
// jour », en moyenne par journée terminée) ; null : les ensembles du détail servent.
function rostersProches(){
  const P=period==='today'||!isCloud()?null:pairDays();if(!P||!P.days)return null;
  const auj=dayCrowd(dayKey(Date.now())).pairs;
  return {top:[...P.act].filter(x=>x[1].uniq>0).sort((a,b)=>b[1].uniq-a[1].uniq).map(x=>x[0]),
    duos:P.pairs.map(p=>{const t=auj.get(p.a+'|'+p.b);return {a:p.a,b:p.b,n:(p.n-(t?t.n:0))/P.days}}).filter(p=>p.n>0).sort((x,y)=>y.n-x.n).slice(0,5),label:P.label}}
function renderRosters(q){
  const by=usersBy(q.pres,p=>p.c),msgs=new Map();for(const p of q.pres)msgs.set(p.c,(msgs.get(p.c)||0)+p.n);
  const auj=period==='today',span=isCloud()&&!auj?spanDays():0;
  let long=null;const hier={d:dayKey(yesterdayStart(Date.now())),m:new Map()};
  if(span){const R=dayRows(),t=dayKey(Date.now());if(R.full){long=new Map();for(const r of R.rows)if(r.d<t){const n=+r.total_messages||0;long.set(r.c,(long.get(r.c)||0)+n);if(r.d===hier.d)hier.m.set(r.c,n)}}}
  const releves=c=>{const v=q.snaps.filter(s=>s.c===c&&s.live).map(s=>s.v);return {avg:v.length?Math.round(v.reduce((a,x)=>a+x,0)/v.length):null,peak:v.length?maxOf(v):0}};
  window.dispatchEvent(new CustomEvent('legacy:rosters',{detail:{span,today:auj,proches:rostersProches(),
    chans:cfg.chans.map(c=>({...who(c),users:by.get(c)||new Set(),msgs:msgs.get(c)||0,msgsLong:long?long.get(c)||0:null,hier:long?{d:hier.d,msgs:hier.m.get(c)||0}:null,...(auj?releves(c):{})})),
  }}))}
window.renderRosters = renderRosters
window.sinceLabel = sinceLabel // étiquette d'une estimation qui commence après le début de la période (Rosters, Comparateur)

function autoRender(){ // ne redessine pas sous les doigts de quelqu'un qui tape
  const a=document.activeElement;if(a&&a.closest&&a.closest('section')&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))return;
  if(tab==='settings'){renderSettings();return}
  // la carte ne se redessine pas pendant qu'on l'explore (2 min après le dernier geste) ; sa vue est de toute façon gardée
  if(tab==='map'&&(Date.now()-lastMap<30000||Date.now()-mapView.touched<120000))return;
  render()}

/* ---------- interface ---------- */
function buildChanSel(){const s=$('chanSel'),chat=tab==='chat',opts=(chat?['*']:[]).concat(liveFirst(shown()));
  let cur=chat?selChat:selChan;if(!opts.includes(cur)){cur=opts[0]||null}if(chat)selChat=cur;else selChan=cur;
  s.innerHTML=opts.map(c=>`<option value="${esc(c)}" ${c===cur?'selected':''}>${c==='*'?'Toutes les chaînes':esc(c)}</option>`).join('')}
function showTab(t){if(window.__VITRINE__&&t==='settings')t='map'; // vitrine publique : pas de Réglages
  if(t==='map')mapIntroKey='';tab=t;window.dispatchEvent(new CustomEvent('legacy:tab',{detail:t})); // la coque React suit l'onglet
  document.querySelectorAll('section').forEach(s=>s.classList.toggle('hide',s.id!=='t-'+t));
  document.body.classList.toggle('mapmode',t==='map');if(t==='map')window.scrollTo(0,0); // carte : pleine page, filtres dans son menu
  $('filters').classList.toggle('hide',t==='settings'||t==='map');$('t-map').style.height='';$('chanSel').classList.add('hide') /* Par chaîne et Chat ont leur barre de choix avec les photos (React) */;buildChanSel();hideTip();lastMap=0;render()}
$('period').onclick=e=>{const b=e.target.closest('button');if(!b)return;period=b.dataset.p;document.querySelectorAll('#period button').forEach(x=>x.classList.toggle('on',x===b));render()};
$('chanSel').onchange=e=>{if(tab==='chat')selChat=e.target.value;else selChan=e.target.value;render()};
// 2.1.0 : onglet d'ouverture (la Carte, ou la Vue d'ensemble par ?ensemble=…) mis en place comme showTab le ferait, sans dessiner : le premier rendu arrive avec les données (applyMode).
document.querySelectorAll('section').forEach(s=>s.classList.toggle('hide',s.id!=='t-'+tab));document.body.classList.toggle('mapmode',tab==='map');$('filters').classList.toggle('hide',tab==='settings'||tab==='map');
$('btnStart').onclick=start;$('btnStop').onclick=stop;
document.body.addEventListener('click',e=>{
  const o=e.target.closest('[data-open]');if(o){selChan=o.dataset.open;buildChanSel();showTab('channel');return}
  const g=e.target.closest('[data-goto]');if(g){e.preventDefault();showTab(g.dataset.goto);
    if(g.dataset.part)window.dispatchEvent(new CustomEvent('legacy:goto-part',{detail:g.dataset.part})); // partie de la page à montrer (Audiences)
    return}
  const ch=e.target.closest('[data-chat]');if(ch){selChat=ch.dataset.chat;buildChanSel();if(tab!=='chat'){showTab('chat');window.scrollTo(0,0)}else render();return}
  const cl=e.target.closest('[data-clip]');if(cl){selClip=cl.dataset.clip;if(tab==='clip')render();else{showTab('clip');window.scrollTo(0,0)}return}
});
/* ---------- Réglages : actions appelées par React (app/src/components/settings/) ---------- */
function settingsMode(m){return setMode(m).then(renderSettings)}
async function saveSupabase(url,key,code){cfg.sbUrl=String(url||'').trim();cfg.sbKey=String(key||'').trim();cfg.sbCode=String(code||'').trim();saveCfg();
  if(isSecretKey(cfg.sbKey)){cfg.sbKey='';saveCfg();setSmsg('sb','C\'est la clé secrète : elle doit rester dans config.json sur ton PC. Colle ici la clé publique.');return}
  if(cfg.mode!=='cloud')await setMode('cloud'); // relié depuis « Ce navigateur » : ses données restent dans leur propre base locale
  cloudReset();DB=freshDB();await idb.put(dbKey(),DB);cloud.err='';cloud.last=0;setSmsg('sb','Connexion…');applyMode();await cloudSync();renderSettings();render()}
async function saveBoardCode(code){cfg.sbCode=String(code||'').trim();saveCfg();cloud.err='';cloud.last=0;setSmsg('sb','Connexion…');await cloudSync();renderSettings();render()}
window.saveSupabase=saveSupabase;window.saveBoardCode=saveBoardCode;
function addFromSearch(login,img){if(img)setAvatar(login,img);addChans([login])}
function importLocal(){addChans(pendingLocal())}
function dropLocal(){cfg.localIgnored=[...new Set([...(cfg.localIgnored||[]),...pendingLocal()])];saveCfg();renderSettings()}
function openAddStreamer(){showTab('settings');window.dispatchEvent(new Event('legacy:focus-add'))} // bouton de la barre latérale (React)

// Expose functions needed by React for tab switching
// Historique d'une chaîne lu dans les rollups quotidiens (fonction SQL channel_history, voir schema.sql). null : pas de base Supabase
// (mode local) ou fonction absente d'une base pas à jour ; React affiche alors une explication.
async function channelHistory(c,days){
  if(!isCloud())return null;
  try{const h=await sbReq('rpc/channel_history',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ch:c,days})});
    return {days:h.days||[],out:(h.out||[]).map(x=>({...who(x.c),n:x.n,raid:x.raid})),in:(h.in||[]).map(x=>({...who(x.c),n:x.n,raid:x.raid}))}}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.channelHistory = channelHistory
// Lives précédents d'une chaîne (fonction SQL channel_lives, voir schema.sql), du plus récent au plus ancien. null : fonction absente
// d'une base pas à jour. En mode local, pas d'historique : liste vide.
async function channelLives(c,days){
  if(!isCloud())return [];
  try{const rows=await sbReq('rpc/channel_lives',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ch:c,days})}),now=Date.now();
    return (rows||[]).map(l=>liveView(l,now))}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.channelLives = channelLives
// Fidélité du chat d'une chaîne (« Sticky-Factor ») : viewers actifs et viewers partis chez une autre chaîne suivie, par jour (sur la période : des personnes-jours), et quartiles
// des chaînes suivies (fonction SQL channel_stickiness, voir schema.sql). null : pas de base Supabase (mode local) ou fonction absente
// d'une base pas à jour. Le score sur 100 se calcule dans React (components/channel/sticky.tsx).
async function channelSticky(c,days){
  if(!isCloud())return null;
  try{return await sbReq('rpc/channel_stickiness',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ch:c,days})})}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.channelSticky = channelSticky
// Rythme des chaînes (alertes « décolle » / « ralentit ») : moyenne des viewers actifs des 7 derniers jours agrégés et des jours d'avant,
// par chaîne ayant au moins 14 journées (fonction SQL channels_rhythm, voir schema.sql). null : pas de base Supabase ou base pas à jour.
async function channelsRhythm(days){
  if(!isCloud())return null;
  try{const rows=await sbReq('rpc/channels_rhythm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days})});
    const F=new Set(cfg.chans); // les rollups gardent aussi les chaînes retirées depuis
    return (rows||[]).filter(r=>F.has(r.c)).map(r=>({...who(r.c),nr:r.nr,nb:r.nb,recent:r.recent,base:r.base,sd:r.sd}))}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.channelsRhythm = channelsRhythm
// Viewers uniques sur 7, 30 ou 90 jours (fonction SQL period_reach, esquisses HyperLogLog, voir schema.sql). null : pas de base Supabase
// ou base pas à jour. Les jours incomplets ne comptent pas : aujourd'hui n'est agrégé que cette nuit.
async function periodReach(chans,days){
  if(!isCloud())return null;
  try{return await sbReq('rpc/period_reach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chans,days})})}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.periodReach = periodReach
// Chevauchement sur la durée (écran Rosters) : lignes des rollups quotidiens, journées terminées (heure de Paris, aujourd'hui exclu).
// Le calcul est dans app/src/lib/overlap-days.ts. null : pas de base Supabase ou base sans ces tables. a_only, b_only (2.5.1) : pour
// repérer les journées « chat partagé probable » (isSharedChatLikely).
async function allRows(path){ // PostgREST rend au plus 1 000 lignes par réponse : on avance jusqu'à une réponse vide
  const rows=[];
  for(let page=0;page<200;page++){
    const r=await sbReq(path+'&limit=1000&offset='+rows.length);
    if(!r||!r.length)return rows;rows.push(...r)}
  throw new Error('trop de lignes à lire')}
// max (Vue d'ensemble) : la matrice n'est lue que pour les max chaînes qui ont le plus de personnes-jours de viewers actifs sur la
// fenêtre, rendues dans « kept » ; 25 chaînes sur 366 jours font au plus 109 800 lignes, sous la borne d'allRows (200 000).
async function overlapRows(chans,days,max){
  if(!isCloud())return null;
  const today=dayKey(Date.now()),d0=new Date(Date.parse(today+'T00:00:00Z')-days*DAY).toISOString().slice(0,10);
  const inList=l=>'in.('+l.map(encodeURIComponent).join(',')+')',win='d=gte.'+d0+'&d=lt.'+today;
  const readActives=()=>allRows('daily_streamer_rollup?select=d,c,unique_chatters&c='+inList(chans)+'&'+win+'&order=d.asc,c.asc');
  const readShared=l=>l.length<2?Promise.resolve([]):allRows('daily_overlap_matrix?select=d,a,b,shared_viewers,a_only,b_only&a='+inList(l)+'&b='+inList(l)+'&'+win+'&order=d.asc,a.asc,b.asc');
  try{
    if(!max){const [actives,shared]=await Promise.all([readActives(),readShared(chans)]);return {actives,shared,kept:chans}}
    const actives=await readActives(),sum=new Map();
    for(const r of actives)sum.set(r.c,(sum.get(r.c)||0)+r.unique_chatters);
    const kept=[...sum.keys()].sort((a,b)=>sum.get(b)-sum.get(a)||a.localeCompare(b)).slice(0,max);
    return {actives,shared:await readShared(kept),kept}}
  catch(e){if(/PGRST205|42P01|Supabase 404/.test(e.message))return null;throw e}}
window.overlapRows = overlapRows
// Ma Constellation (2.2.0) : lignes de daily_overlap_matrix où l'une des chaînes choisies est a ou b, depuis d0 (jour du début des
// liens de la Carte, q.t0), en une seule requête (allRows avance par pages de 1 000). Le classement est dans app/src/lib/calculs.ts
// (constellationRecs). null : pas de base Supabase, ou base sans la table.
async function constellationRows(stars,d0){
  if(!isCloud()||!stars.length||!d0)return null;
  const l='in.('+stars.map(encodeURIComponent).join(',')+')';
  try{return await allRows('daily_overlap_matrix?select=d,a,b,shared_viewers,a_only,b_only&or=(a.'+l+',b.'+l+')&d=gte.'+d0+'&order=d.asc,a.asc,b.asc')}
  catch(e){if(/PGRST205|42P01|Supabase 404/.test(e.message))return null;throw e}}
window.constellationRows = constellationRows
// 2.5.1, chat partagé probable sur les vues du détail brut (liens de la Carte, « En commun » d'Audiences) : lignes de
// daily_overlap_matrix du jour d0 au jour until exclu (until : SHARED_CHAT_FIXED_FROM, donné par React, lib/overlap-days.ts, où est la
// règle). Rien à lire si d0 >= until (aucune requête). shared_viewers >= 6 : en dessous, une journée ne peut pas dépasser 50 % d'une
// base d'au moins 10. null : pas de base Supabase, ou base sans la table.
async function sharedChatRows(d0,until){
  if(!isCloud()||!d0||!until)return null;if(!(d0<until))return [];
  try{return await allRows('daily_overlap_matrix?select=d,a,b,shared_viewers,a_only,b_only&d=gte.'+d0+'&d=lt.'+until+'&shared_viewers=gte.6&order=d.asc,a.asc,b.asc')}
  catch(e){if(/PGRST205|42P01|Supabase 404/.test(e.message))return null;throw e}}
window.sharedChatRows = sharedChatRows
// Historique du réseau entier (fonction SQL network_history, voir schema.sql) ; les viewers uniques du réseau passent par periodReach(['*'], jours).
async function networkHistory(days){
  if(!isCloud())return null;
  try{const h=await sbReq('rpc/network_history',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days})});
    return {days:h.days||[],top:(h.top||[]).map(x=>({...who(x.c),msgs:x.msgs,avg:x.avg}))}}
  catch(e){if(/PGRST202|Could not find the function|404/.test(e.message))return null;throw e}}
window.networkHistory = networkHistory
// Couverture d'écoute (table daily_coverage, voir schema.sql) : secondes écoutées par chaîne et par journée terminée, pour une chaîne ou
// toutes, avec la date d'ajout des chaînes suivies. Le calcul est dans app/src/lib/couverture.ts. null : pas de base, ou base sans la table.
async function dailyCoverage(days,c){
  if(!isCloud())return null;
  const today=dayKey(Date.now()),d0=new Date(Date.parse(today+'T00:00:00Z')-days*DAY).toISOString().slice(0,10),un=c?'&c=eq.'+encodeURIComponent(c):'';
  try{const [rows,chans]=await Promise.all([allRows('daily_coverage?select=*&d=gte.'+d0+'&d=lt.'+today+un+'&order=d.asc,c.asc'),allRows('channels?select=c,added'+un+'&order=c.asc')]);
    return {rows,chans:chans.map(x=>({c:x.c,added:+x.added}))}}
  catch(e){if(/PGRST205|42P01|Supabase 404/.test(e.message))return null;throw e}}
window.dailyCoverage = dailyCoverage
// Raids depuis la journée d0 (table raid_events, jamais purgée), et les chaînes non suivies qui en ont envoyé sur 30 jours. Une même paire à moins d'une minute
// d'écart compte pour un seul raid : la table contient des doublons (23 au 25/11). Retenues : au moins 2 raids ou 20 viewers envoyés.
// null : pas de base Supabase ou base sans la table. La réponse de la base est gardée 10 minutes.
let raidCache={key:'',at:0,rows:null};
async function raidRows(d0){
  const key=sbBase()+'|'+(cfg.sbCode||'')+'|'+d0;
  if(raidCache.key===key&&Date.now()-raidCache.at<600000)return raidCache.rows;
  const since=parisMidnight(Date.parse(d0+'T12:00:00Z')),rows=[];
  for(let page=0;page<50;page++){
    const r=await sbReq('raid_events?select=ts,from_channel,to_channel,viewers&ts=gte.'+since+'&order=ts.asc,id.asc&limit=1000&offset='+rows.length);
    if(!r||!r.length)break;rows.push(...r)}
  raidCache={key,at:Date.now(),rows};return rows}
// Les raids sans leurs doublons (lignes triées par ts) : une même paire à moins d'une minute d'écart compte pour un seul raid.
function distinctRaids(rows){
  const lastPair=new Map(),out=[];
  for(const r of rows){
    const from=String(r.from_channel||'').toLowerCase(),to=String(r.to_channel||'').toLowerCase(),ts=+r.ts,pair=from+'|'+to,prev=lastPair.get(pair);
    lastPair.set(pair,ts);
    if(prev==null||ts-prev>=60000)out.push({from,to,ts,viewers:+r.viewers||0})}
  return out}
const validLogin=c=>/^[a-z0-9_]{2,25}$/.test(c);
async function raidSuggestions(){
  if(!isCloud())return null;
  let rows;try{rows=await raidRows(dayBefore(dayKey(Date.now()),29))}catch(e){if(/PGRST205|PGRST202|42P01|404/.test(e.message))return null;throw e}
  const followed=new Set(cfg.chans),by=new Map();
  for(const r of distinctRaids(rows)){
    const c=r.from,to=r.to;
    if(!validLogin(c)||followed.has(c)||!followed.has(to))continue;
    const x=by.get(c)||{c,raids:0,viewers:0,to:new Set(),last:0};
    x.raids++;x.viewers+=r.viewers;x.to.add(to);x.last=Math.max(x.last,r.ts);by.set(c,x)}
  const items=[...by.values()].filter(x=>x.raids>=2||x.viewers>=20).sort((a,b)=>b.viewers-a.viewers||b.raids-a.raids||a.c.localeCompare(b.c))
    .slice(0,100).map(x=>({...x,to:[...x.to]}));
  return {since:rows.length?rows[0].ts:0,items};
}
window.raidSuggestions = raidSuggestions
// « Échanges de raids » de la chaîne c (Par chaîne) : mêmes 30 jours et mêmes doublons que ci-dessus, sans la période.
// Seuls les raids REÇUS par une chaîne suivie sont dans la table : « sent » ne peut contenir que des cibles suivies.
// since : plus ancien raid lu, toutes chaînes (0 : aucun). followed : chaîne suivie, la fiche du partenaire peut s'ouvrir.
// null : pas de base Supabase ou base sans la table.
async function raidExchanges(c,d0){ // d0 : première journée de la période (ChannelHist)
  if(!isCloud())return null;
  let rows;try{rows=await raidRows(d0)}catch(e){if(/PGRST205|PGRST202|42P01|404/.test(e.message))return null;throw e}
  const followed=new Set(cfg.chans),received=new Map(),sent=new Map();
  const add=(M,x,r)=>{const o=M.get(x)||{c:x,raids:0,viewers:0,last:0};o.raids++;o.viewers+=r.viewers;o.last=Math.max(o.last,r.ts);M.set(x,o)};
  for(const r of distinctRaids(rows)){
    if(r.from===r.to)continue;
    if(r.to===c&&validLogin(r.from))add(received,r.from,r);
    else if(r.from===c&&followed.has(r.to))add(sent,r.to,r)}
  const list=(M,other)=>[...M.values()].sort((a,b)=>b.viewers-a.viewers||b.raids-a.raids||a.c.localeCompare(b.c))
    .map(x=>({...who(x.c),raids:x.raids,viewers:x.viewers,last:x.last,followed:followed.has(x.c),both:other.has(x.c)}));
  return {since:rows.length?+rows[0].ts:0,received:list(received,sent),sent:list(sent,received)};
}
window.raidExchanges = raidExchanges
// « Bilan des viewers » des raids REÇUS par la chaîne c (table raid_bilan, calculée chaque nuit par build_raid_bilan) : les 200 plus
// récents depuis la journée d0, lus à la demande et non synchronisés. Même paire à moins d'une minute : un seul raid,
// comme au-dessus. Table absente (schema.sql pas rejoué) : retenue 10 minutes, pour ne pas la redemander à chaque chaîne.
// state : 'local' (pas de base), 'absent', 'denied' (clé refusée ; un mauvais code, lui, rend simplement zéro ligne) ou 'ok'.
const RAID_BILAN_MAX=200;
let bilanAbsent={key:'',at:0};
async function raidBilans(c,d0){
  if(!isCloud())return {state:'local'};
  const key=sbBase()+'|'+(cfg.sbCode||'');
  if(bilanAbsent.key===key&&Date.now()-bilanAbsent.at<600000)return {state:'absent'};
  let rows;
  try{rows=await sbReq('raid_bilan?select=ts,from_channel,viewers,etat,avant,pic10,v30,msg_min_avant,msg_min_apres,autres_raids,seuil,lisible&to_channel=eq.'+encodeURIComponent(c)+'&ts=gte.'+parisMidnight(Date.parse(d0+'T12:00:00Z'))+'&order=ts.desc,from_channel.asc&limit='+RAID_BILAN_MAX)||[]}
  catch(e){
    if(/PGRST205|42P01|Supabase 404/.test(e.message)){bilanAbsent={key,at:Date.now()};return {state:'absent'}}
    if(/Supabase 40[13]|42501/.test(e.message))return {state:'denied'};
    throw e}
  const open=new Set(shown()),lastPair=new Map(),out=[],num=x=>x==null?null:nn(+x);
  for(let i=rows.length-1;i>=0;i--){ // du plus ancien au plus récent pour écarter les doublons
    const r=rows[i],from=String(r.from_channel||'').toLowerCase(),ts=+r.ts,prev=lastPair.get(from);
    lastPair.set(from,ts);
    if((prev!=null&&ts-prev<60000)||from===c||!validLogin(from))continue;
    out.push({...who(from),ts,viewers:+r.viewers||0,open:open.has(from),etat:String(r.etat||''),readable:r.lisible===true,
      before:num(r.avant),peak:num(r.pic10),after30:num(r.v30),threshold:num(r.seuil),
      msgBefore:num(r.msg_min_avant),msgAfter:num(r.msg_min_apres),others:+r.autres_raids||0})}
  return {state:'ok',rows:out.reverse(),truncated:rows.length>=RAID_BILAN_MAX};
}
window.raidBilans = raidBilans
// Faits marquants de la Carte (2.3.0, phase 2, pilier A, famille « raid » seulement) : bilans des raids reçus par les chaînes suivies
// (raid_bilan, calculé chaque nuit vers 03:30 UTC) des 7 dernières journées résumées, de minuit (Paris) il y a 7 jours à minuit
// aujourd'hui : les raids du jour n'ont pas encore de bilan. Même lecture que raidBilans (clé publique, en-tête x-board-code, board_ok()).
// Lignes brutes, du plus ancien au plus récent ; la règle (lisible, garde, doublons) est dans app/src/lib/calculs.ts (raidFacts).
// 1 000 lignes au plus (plafond de la base) : lues du plus récent au plus ancien, c'est le début de la fenêtre qui manquerait (truncated).
const RAID_FACT_MAX=1000;
async function raidFactRows(){
  if(!isCloud())return {state:'local'};
  const key=sbBase()+'|'+(cfg.sbCode||'');
  if(bilanAbsent.key===key&&Date.now()-bilanAbsent.at<600000)return {state:'absent'};
  const hi=parisMidnight(Date.now()),lo=parisMidnight(hi-7*864e5+6*3600e3); // + 6 h : toujours dans la bonne journée, changement d'heure compris
  let rows;
  try{rows=await sbReq('raid_bilan?select=ts,from_channel,to_channel,viewers,avant,pic10,lisible&ts=gte.'+lo+'&ts=lt.'+hi+'&order=ts.desc,from_channel.asc,to_channel.asc&limit='+RAID_FACT_MAX)||[]}
  catch(e){
    if(/PGRST205|42P01|Supabase 404/.test(e.message)){bilanAbsent={key,at:Date.now()};return {state:'absent'}}
    if(/Supabase 40[13]|42501/.test(e.message))return {state:'denied'};
    throw e}
  const num=x=>x==null?null:nn(+x);
  return {state:'ok',lo,hi,truncated:rows.length>=RAID_FACT_MAX,rows:rows.reverse().map(r=>({ts:+r.ts,from:String(r.from_channel||'').toLowerCase(),to:String(r.to_channel||'').toLowerCase(),
    viewers:+r.viewers||0,before:num(r.avant),peak:num(r.pic10),readable:r.lisible===true}))};
}
window.raidFactRows = raidFactRows
window.showTab = showTab
window.openAddStreamer = openAddStreamer
window.renderFlows = renderFlows
window.getCurrentQuery = Q
function saveChanList(text){const list=[...new Set(String(text||'').toLowerCase().split(/[\s,;]+/).map(s=>s.replace(/^#|^https?:\/\/(www\.)?twitch\.tv\//,'')).filter(s=>/^[a-z0-9_]{2,25}$/.test(s)))];
  const removed=cfg.chans.filter(c=>!list.includes(c));
  if(isCloud()){const added=list.filter(c=>!cfg.chans.includes(c));
    if(!added.length&&!removed.length){setSmsg('chans','Aucun changement : rien n\'a été envoyé.');return}
    smsg.chans='Enregistrement…';
    cloudChansJob(removed,added,()=>{},r=>!r.error&&r.after&&r.after.length===list.length&&list.every(c=>r.after.includes(c))
      ?`${list.length} chaînes enregistrées. Le collecteur s'adapte dans la minute.`:chanReport(r,'Échec : ',removed,added));return}
  cfg.chans=[];addChans(list);
  if(running&&ws&&ws.readyState===1)removed.forEach(c=>ws.send('PART #'+c));
  smsg.chans=`${list.length} chaînes enregistrées.`;renderSettings()}
function saveApi(clientId,token){cfg.clientId=String(clientId||'').trim();cfg.token=String(token||'').trim().replace(/^Bearer\s+/i,'');saveCfg();apiState='';
  if(apiReady())pollStreams().then(renderSettings);renderSettings()}
// renvoie true si le jeton a été généré (React vide alors le champ du secret, qui n'est jamais gardé)
async function genToken(clientId,secret){const id=String(clientId||'').trim(),sec=String(secret||'').trim();if(!id||!sec){setSmsg('api','Mets le Client ID et le secret.');return false}
  setSmsg('api','Génération…');
  try{const r=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:id,client_secret:sec,grant_type:'client_credentials'})});
    const j=await r.json();if(!j.access_token)throw new Error(j.message||'réponse inattendue');
    cfg.clientId=id;cfg.token=j.access_token;saveCfg();apiState='';await pollStreams();
    smsg.api=apiStatusLbl()+` Jeton valable ${Math.round(j.expires_in/86400)} jours.`;renderSettings();return true}
  catch(e){setSmsg('api','Échec : '+e.message+'. Tu peux aussi générer le jeton avec la Twitch CLI et le coller.');return false}}
function exportDb(){flushMinutes(false);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:2,cfg:{chans:cfg.chans},DB})],{type:'application/json'}));
  a.download='twitch-overlap-sauvegarde-'+dayKey(Date.now())+'.json';document.body.appendChild(a);a.click();a.remove()}
async function importDbFile(f){if(!f)return;try{const j=JSON.parse(await f.text());if(!j.DB||!j.DB.presence)throw new Error('fichier non reconnu');hashLegacy(j.DB);
  for(const k in j.DB.presence){const p=j.DB.presence[k],o=DB.presence[k];if(!o)DB.presence[k]=p;else{o.f=Math.min(o.f,p.f);o.l=Math.max(o.l,p.l);o.n=Math.max(o.n,p.n)}}
  Object.assign(DB.minutes,j.DB.minutes);const sk=new Set(DB.snaps.map(s=>s.t+s.c));DB.snaps.push(...j.DB.snaps.filter(s=>!sk.has(s.t+s.c)));
  const ek=new Set(DB.events.map(x=>x.t+x.c+x.type));DB.events.push(...j.DB.events.filter(x=>!ek.has(x.t+x.c+x.type)));
  // le reste de la sauvegarde : mots et emotes, VOD, followers et état du chat, clips, périodes d'écoute.
  // Restaurer deux fois le même fichier ne double rien : on garde la version la plus complète de chaque ligne.
  for(const k in j.DB.words||{}){const w=j.DB.words[k],o=DB.words[k];if(!o||(w.n||0)>(o.n||0))DB.words[k]=w}
  for(const c in j.DB.vods||{}){const a=DB.vods[c]=DB.vods[c]||[];for(const v of j.DB.vods[c]||[])if(!a.some(x=>x.id===v.id))a.push(v)}
  DB.meta=DB.meta||{};for(const c in j.DB.meta||{}){const a=DB.meta[c]=DB.meta[c]||[];for(const x of j.DB.meta[c]||[])if(!a.some(y=>y.t===x.t))a.push(x);a.sort((x,y)=>x.t-y.t)}
  DB.clips=DB.clips||{};for(const k in j.DB.clips||{}){const x=j.DB.clips[k],o=DB.clips[k];if(!o||(x.v||0)>(o.v||0))DB.clips[k]=x}
  DB.ecoute=DB.ecoute||{};for(const k in j.DB.ecoute||{}){const x=j.DB.ecoute[k],o=DB.ecoute[k];if(!o||x.e>o.e)DB.ecoute[k]=x}
  DB.switches=DB.switches||{};for(const k in j.DB.switches||{}){const x=j.DB.switches[k],o=DB.switches[k];if(!o||(x.n||0)>(o.n||0))DB.switches[k]=x}
  // En mode collecteur, la liste des chaînes est celle du collecteur : une sauvegarde ne doit pas la modifier en douce.
  DB.trackedMs=Math.max(DB.trackedMs,j.DB.trackedMs||0);if(j.cfg&&j.cfg.chans&&!isCloud())addChans(j.cfg.chans);dirty=true;await persist();setSmsg('db','Sauvegarde restaurée.')}
  catch(err){setSmsg('db','Échec : '+err.message)}}
// la confirmation (« Confirmer l'effacement ») est demandée par React avant d'appeler resetDb()
async function resetDb(){cloudReset();DB=freshDB();for(const c in curMin)delete curMin[c];dirty=true;await idb.put(dbKey(),DB);if(isCloud())cloudSync().then(render);renderSettings()}
window.forceFullResync = forceFullResync
window.addEventListener('beforeunload',()=>{if(running){flushMinutes(true);persist()}});
let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(render,200)});

(async()=>{await idb.open();const saved=await idb.get(dbKey());if(saved&&saved.presence)DB=restoreDB(saved);applyMode()})();
