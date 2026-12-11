(()=>{"use strict";
/*
 Hearthvale Smart Auto Player v3
 Decision engine: resource runway, reserve protection, progression value,
 unlock awareness, action affordability, repetition cooldowns and multi-system planning.
 Existing save key and public API are preserved.
*/
const KEY="hearthvale_auto_player_v1", $=s=>document.querySelector(s);
const fallback={enabled:false,speed:1800,actions:0,mode:"balanced",history:[],lastAction:"",lastAt:0,cycles:0,scanCursor:0};
function read(){try{const x=JSON.parse(localStorage.getItem(KEY));return {...fallback,...(x&&typeof x==="object"?x:{})}}catch(e){return {...fallback}}}
let state=read(),timer=null,last="Ready when you are",busy=false;
state.enabled=state.enabled===true;
state.speed=[3000,1800,900].includes(Number(state.speed))?Number(state.speed):1800;
state.actions=Math.max(0,Math.floor(Number(state.actions)||0));
state.mode=["careful","balanced","growth"].includes(state.mode)?state.mode:"balanced";
state.history=Array.isArray(state.history)?state.history.slice(-40):[];
const modules=[
 {name:"Frontier research",root:"#hx-root",tabs:"#hx-tabs [data-tab]",tabRoot:"#hx-tabs",content:"#hx-content",tabAttr:"data-tab",actions:"#hx-content button:not(:disabled)",priority:1},
 {name:"Living world",root:"#lw-root",tabs:"#lw-tabs [data-lw]",tabRoot:"#lw-tabs",content:"#lw-content",tabAttr:"data-lw",actions:"#lw-content button:not(:disabled)",priority:2},
 {name:"Village life",root:"#hv-life",tabs:"#hv-tabs [data-tab]",tabRoot:"#hv-tabs",content:"#hv-body",tabAttr:"data-tab",actions:"#hv-body button:not(:disabled)",priority:3},
 {name:"Royal administration",root:"#hv-royal-admin",tabs:"#hv-royal-admin [data-ra-tab]",tabRoot:"#hv-royal-admin .ra-tabs",content:"#hv-royal-admin .ra-body",tabAttr:"data-ra-tab",actions:"#hv-royal-admin .ra-body button:not(:disabled)",priority:4},
 {name:"Caravan trade",root:"#hv-caravan-trade",tabs:"#hv-caravan-trade [data-ct-tab]",tabRoot:"#hv-caravan-trade .ct-tabs",content:"#hv-caravan-trade .ct-body",tabAttr:"data-ct-tab",actions:"#hv-caravan-trade .ct-body button:not(:disabled)",priority:5},
 {name:"Naturalist circle",root:"#hv-naturalist-atlas",tabs:"#hv-naturalist-atlas [data-na-tab]",tabRoot:"#hv-naturalist-atlas .na-tabs",content:"#hv-naturalist-atlas .na-body",tabAttr:"data-na-tab",actions:"#hv-naturalist-atlas .na-body button:not(:disabled)",priority:6},
 {name:"Crafting guild",root:"#hv-crafting-guild",tabs:"#hv-crafting-guild [data-tab]",tabRoot:"#hv-crafting-guild .cg-tabs",content:"#hv-crafting-guild .cg-body",tabAttr:"data-tab",actions:"#hv-crafting-guild .cg-body button:not(:disabled)",priority:7},
 {name:"Civic almanac",root:"#hv-civic-almanac",tabs:"#hv-civic-almanac [data-ca-tab]",tabRoot:"#hv-civic-almanac .ca-tabs",content:"#hv-civic-almanac .ca-content",tabAttr:"data-ca-tab",actions:"#hv-civic-almanac .ca-content button:not(:disabled)",priority:8}
];
const mainTabs=["build","people","journey","tasks"];
const getBase=()=>window.HearthvaleGame?.getState?.()||null;
const getState=(name)=>{try{return window[name]?.getState?.()||null}catch(e){return null}};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const sumBuildings=b=>Object.values(b?.buildings||{}).reduce((a,v)=>a+Math.max(0,num(v)),0);
const rate=(b,k)=>({wood:0,food:0,stone:0,gold:0,...(b?.rates||{})})[k]||0;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){last="Auto Player could not save its settings";return false}}
function note(message){last=message;state.lastAction=message;state.lastAt=Date.now();state.history.unshift({at:state.lastAt,text:message});state.history=state.history.slice(0,40)}
function click(el){if(!el||el.disabled||!el.isConnected)return false;el.click();state.actions++;return true}
function openTab(selector,value){const all=[...document.querySelectorAll(selector)];const btn=all.find(x=>(x.dataset.tab??x.dataset.lw??x.dataset.raTab??x.dataset.ctTab??x.dataset.naTab??x.dataset.caTab)===value);if(btn)btn.click();return !!btn}
function activeTab(selector){const b=$(selector+" .active");return b?(b.dataset.tab??b.dataset.lw??b.dataset.raTab??b.dataset.ctTab??b.dataset.naTab??b.dataset.caTab):null}
function tabValue(el){return el.dataset.tab??el.dataset.lw??el.dataset.raTab??el.dataset.ctTab??el.dataset.naTab??el.dataset.caTab??null}
function resourceProfile(b){
 const pop=Math.max(1,num(b?.pop,1)),food=Math.max(0,num(b?.food)),wood=Math.max(0,num(b?.wood)),stone=Math.max(0,num(b?.stone)),gold=Math.max(0,num(b?.gold));
 const foodRate=Math.max(0,num(b?.buildings?.farm));
 const foodReserve=Math.max(30,pop*9),safeFood=Math.max(42,pop*13);
 return {pop,food,wood,stone,gold,foodRate,foodReserve,safeFood,buildings:b?.buildings||{},total:sumBuildings(b),housing:3+2*num(b?.buildings?.hut)+4*num(b?.buildings?.hall)};
}
function costsFrom(text){
 const out={},source=String(text||"").split(/\b(?:reward|receive|prize|earn|gain)\b/i)[0];
 const re=/(\d+(?:\.\d+)?)\s*(wood|food|stone|gold|coins?)/ig;let m;
 while((m=re.exec(source))){let k=m[2].toLowerCase();if(k==="coins"||k==="coin")k="gold";out[k]=(out[k]||0)+Number(m[1])}
 const reverse=/\b(wood|food|stone|gold)\s*(\d+(?:\.\d+)?)/ig;
 while((m=reverse.exec(source))){const k=m[1].toLowerCase();out[k]=Math.max(out[k]||0,Number(m[2]))}
 const icons=[["🥕","food"],["🪵","wood"],["🪨","stone"],["🪙","gold"]];
 for(const [icon,key] of icons){const reIcon=new RegExp(icon+"\\s*(\\d+(?:\\.\\d+)?)");const hit=source.match(reIcon);if(hit)out[key]=Math.max(out[key]||0,Number(hit[1]))}
 return out;
}
function canAfford(cost,p){return Object.entries(cost).every(([k,v])=>num(p[k])>=v)}
function reservePenalty(cost,p){
 let penalty=0;
 for(const [k,v] of Object.entries(cost)){
  const after=num(p[k])-v;
  const floor=k==="food"?Math.max(24,p.pop*7):k==="wood"?12:k==="stone"?8:5;
  if(after<floor)penalty+=(floor-after)*(k==="food"?1.7:1.15);
 }
 return penalty;
}
function scoreText(text,ctx){
 const t=text.toLowerCase(),p=ctx.p;
 let score=24;
 if(/deliver shipment|complete this commission|claim available|claim reward|claim objective|claim milestone/.test(t))score+=85;
 if(/respond|choose|resolve|help traveler|help$|record observation/.test(t))score+=24;
 if(/fund this great work|contribute/.test(t))score+=17;
 if(/adopt decree|enact decree|adopt policy/.test(t))score+=13;
 if(/craft pattern|restore|fund restoration|join programme|accept work order/.test(t))score+=8;
 if(/buy|purchase/.test(t))score-=18;
 if(/refresh|advance the frontier calendar|more projects|next page|search/.test(t))score-=50;
 if(/gift|friendship/.test(t))score-=4;
 if(/festival/.test(t))score-=8;
 if(/rare|heritage|artifact/.test(t))score+=4;
 if(p.food<p.foodReserve&&/food|farm|harvest|meal|supper/.test(t))score+=16;
 if(p.wood<25&&/wood|timber|lumber|forest/.test(t))score+=12;
 if(p.stone<18&&/stone|quarry|ridge/.test(t))score+=10;
 if(/contract|caravan|trade/.test(t)&&p.gold>18)score+=7;
 if(state.mode==="careful"&&/fund|invest|festival|restore|craft/.test(t))score-=12;
 if(state.mode==="growth"&&/build|research|project|commission|upgrade|craft/.test(t))score+=10;
 const costs=costsFrom(text);
 if(!canAfford(costs,p))return -Infinity;
 score-=reservePenalty(costs,p);
 return score;
}
function attrFor(button){
 for(const a of [...button.attributes])if(a.name.startsWith("data-")&&!["data-tab","data-lw","data-ra-tab","data-ct-tab","data-na-tab","data-ca-tab"].includes(a.name))return {name:a.name,value:a.value};
 if(button.id)return {name:"id",value:button.id};
 return {name:"text",value:button.textContent.trim()};
}
function selectorFor(a){
 if(a.name==="id")return "#"+a.value;
 if(a.name==="text")return null;
 const v=String(a.value).replace(/\\/g,"\\\\").replace(/"/g,'\\"');
 return "["+a.name+'="'+v+'"]';
}
function scanModule(m,p){
 const root=$(m.root);if(!root)return [];
 const tabs=[...document.querySelectorAll(m.tabs)];if(!tabs.length)return [];
 const original=activeTab(m.tabRoot),found=[];
 for(const tab of tabs){
  const val=tabValue(tab);if(!val)continue;
  if(tabValue($(m.tabRoot+" .active")||{})!==val)tab.click();
  const buttons=[...document.querySelectorAll(m.actions)].filter(b=>!b.disabled&&b.offsetParent!==null);
  for(const b of buttons){
   const label=(b.textContent||"").replace(/\s+/g," ").trim();if(!label)continue;
   const a=attrFor(b);if(a.name==="text"&&label.length>100)continue;
   const card=b.closest("article,.hx-card,.lw-card,.card,.ra-contract,.ra-project,.ct-contract,.ct-detail,.na-card,.cg-card,.ca-card");
   const contextText=card?.innerText||label;
   let score=scoreText(contextText,{p});
   if(!Number.isFinite(score)||score<0)continue;
   if(a.name==="data-ct-select")score-=25;
   if(a.name==="data-ra-project"||a.name==="data-ra-contribute")score+=3;
   if(a.name==="data-ca-done"||a.name==="data-na-observe")score+=5;
   found.push({module:m.name,tab:val,tabSelector:m.tabs,tabRoot:m.tabRoot,actions:m.actions,root:m.root,attr:a,label,score,priority:m.priority});
  }
 }
 if(original!==null&&original!==undefined)openTab(m.tabs,original);
 return found;
}
function doCandidate(c){
 if(c.module==="Core"){const before=activeTab("#tabs");if(c.tabSelector&&c.tab)openTab(c.tabSelector,c.tab);const ok=click($(c.selector));if(before&&before!==c.tab)openTab(c.tabSelector,before);return ok;}
 if(c.module==="Yearbook")return click($(c.selector));
 if(c.module==="Chronicle")return click($(c.selector));
 const m=modules.find(x=>x.name===c.module);if(!m)return false;
 const before=activeTab(m.tabRoot);
 openTab(m.tabs,c.tab);
 const selector=selectorFor(c.attr);
 let target=selector?$(m.root+" "+selector):[...document.querySelectorAll(m.actions)].find(b=>b.textContent.trim()===c.label);
 if(target&&target.disabled)target=null;
 const ok=click(target);
 if(before!==null&&before!==undefined&&before!==c.tab)openTab(m.tabs,before);
 return ok;
}
function candidate(module,selector,label,score,extra={}){return {module,selector,label,score,...extra}}
function coreCandidates(p){
 const b=getBase();if(!b)return [];
 const out=[],original=activeTab("#tabs");
 const buildTab=()=>openTab("#tabs [data-tab]","build");
 buildTab();
 const buildButtons=[...document.querySelectorAll('#tabcontent [data-build]:not(:disabled)')];
 const needsFood=p.food<p.foodReserve||p.foodRate<Math.max(1,Math.ceil(p.pop/4));
 const caps={hut:3,woodcutter:4,farm:5,quarry:3,well:1,market:2,watch:1,hall:2};
 for(const el of buildButtons){
  const k=el.dataset.build,n=num(p.buildings[k]),label=el.closest(".row")?.innerText||el.innerText;
  if(n>=(caps[k]??1))continue;
  let score=15;
  if(k==="farm")score+=needsFood?72:8;
  if(k==="woodcutter")score+=p.wood<35?55: p.wood<80?25:5;
  if(k==="quarry")score+=p.stone<24?48:p.stone<60?20:4;
  if(k==="hut")score+=p.pop>=p.housing-1&&p.food>p.safeFood?24: -18;
  if(k==="well")score+=n===0?24: -20;
  if(k==="market")score+=n===0&&p.food>p.safeFood&&p.wood>70?18: -10;
  if(k==="watch")score+=n===0&&p.total>=3&&p.food>p.safeFood?16:-10;
  if(k==="hall")score+=n===0&&p.pop>=5&&p.food>p.safeFood?14:-10;
  score-=reservePenalty(costsFrom(label),p);
  if(score>0)out.push(candidate("Core",'#tabcontent [data-build="'+k+'"]',label,score,{tab:"build",tabSelector:"#tabs [data-tab]",attr:{name:"data-build",value:k},module:"Core"}));
 }
 if(p.food<p.foodReserve||p.wood<18||p.stone<14){
  const key=p.food<p.foodReserve?"food":p.wood<18?"wood":"stone";
  const g=$('#gather [data-gather="'+key+'"]');
  if(g)out.push(candidate("Core",'#gather [data-gather="'+key+'"]',"Gather "+key,key==="food"?100:82,{module:"Core"}));
 }
 openTab("#tabs [data-tab]","people");
 const invite=$("#tabcontent #invite");
 if(invite&&!invite.disabled&&p.food>p.safeFood&&p.pop<p.housing)out.push(candidate("Core","#tabcontent #invite","Invite a family",p.pop<6?34:16,{module:"Core",tab:"people",tabSelector:"#tabs [data-tab]"}));
 openTab("#tabs [data-tab]","journey");
 const trips=[...document.querySelectorAll("#tabcontent [data-trip]:not(:disabled)")];
 for(const el of trips){
  const key=el.dataset.trip,threshold=key==="meadow"?p.safeFood+5:p.safeFood+22;
  if(p.food<threshold)continue;
  const reward=key==="quarry"?(p.stone<45?35:15):key==="woods"?(p.wood<70?30:12):p.gold<35?26:14;
  out.push(candidate("Core",'#tabcontent [data-trip="'+key+'"]',"Explore "+key,reward,{module:"Core",tab:"journey",tabSelector:"#tabs [data-tab]"}));
 }
 openTab("#tabs [data-tab]","tasks");
 for(const el of document.querySelectorAll('#tabcontent [data-task]:not(:disabled)'))out.push(candidate("Core",'#tabcontent [data-task="'+el.dataset.task+'"]',"Claim milestone",88,{module:"Core",tab:"tasks",tabSelector:"#tabs [data-tab]"}));
 if(original)openTab("#tabs [data-tab]",original);
 return out;
}
function yearCandidates(p){
 const root=$("#hv-yearbook");if(!root)return [];
 const out=[];
 const claim=root.querySelector("[data-claim-objective]:not(:disabled)");
 if(claim)out.push(candidate("Yearbook",'#hv-yearbook [data-claim-objective]',"Claim year objective",105,{module:"Yearbook"}));
 const rare=root.querySelector("[data-rare-gather]:not(:disabled)");
 if(rare&&p.food>p.safeFood+18)out.push(candidate("Yearbook",'#hv-yearbook [data-rare-gather]',"Gather rare resources",20,{module:"Yearbook"}));
 const events=[...root.querySelectorAll("[data-event-choice]:not(:disabled)")];
 for(const el of events){const costs=costsFrom(el.closest(".yr-event")?.innerText||"");if(canAfford(costs,p))out.push(candidate("Yearbook",'#hv-yearbook [data-event-choice="'+el.dataset.eventChoice+'"]',"Respond to seasonal event",48,{module:"Yearbook"}))}
 return out;
}
function chronicleCandidates(p){
 const root=$("#hv-chronicle");if(!root)return [];
 return [...root.querySelectorAll("[data-hc-choice]:not(:disabled)")].map(el=>candidate("Chronicle",'#hv-chronicle [data-hc-choice="'+el.dataset.hcChoice+'"]',"Make a chronicle decision",p.food>p.safeFood&&p.wood>30?35:8,{module:"Chronicle"}));
}
function collect(){
 const b=getBase();if(!b)return [];
 const p=resourceProfile(b),out=[...coreCandidates(p),...yearCandidates(p),...chronicleCandidates(p)];
 const scan=modules.length?modules[Math.abs(num(state.scanCursor))%modules.length]:null;
 state.scanCursor=(Math.abs(num(state.scanCursor))+1)%Math.max(1,modules.length);
 if(scan)out.push(...scanModule(scan,p));
 return out.filter(x=>Number.isFinite(x.score)&&x.score>0);
}
function choose(candidates){
 const now=Date.now();
 const ranked=candidates.map(c=>{
  const key=c.module+"|"+c.tab+"|"+c.attr?.name+"|"+c.attr?.value+"|"+c.label;
  const recent=state.history.findIndex(x=>x.key===key);
  const cooldown=recent===0?45:recent<3?18:0;
  const age=recent>=0?Math.max(0,now-state.history[recent].at):Infinity;
  const repeatPenalty=age<cooldown*1000?Math.max(0,(cooldown*1000-age)/1000)*1.6:0;
  return {...c,key,score:c.score-repeatPenalty};
 }).sort((a,b)=>b.score-a.score||a.priority-b.priority);
 return ranked[0]||null;
}
function runDecision(){
 if(busy)return false;busy=true;
 try{
  const options=collect(),chosen=choose(options);
  if(!chosen){note("Checked the settlement and all available systems. No safe useful action right now.");return false}
  const ok=doCandidate(chosen);
  if(ok){
   const key=chosen.key||chosen.module+"|"+chosen.label;
   state.history.unshift({at:Date.now(),text:chosen.label,key});state.history=state.history.slice(0,40);
   note(chosen.module+": "+chosen.label);
   state.cycles++;
   return true;
  }
  note("A planned action changed before it could be used. Rechecking next cycle.");
  return false;
 }catch(e){note("Planner recovered from an issue: "+String(e?.message||e).slice(0,90));return false}
 finally{busy=false;persist();paint()}
}
function update(){if(state.enabled)runDecision()}
function start(){if(timer)clearInterval(timer);state.enabled=true;persist();timer=setInterval(update,state.speed);paint();note("Smart Auto Player is running in "+state.mode+" mode")}
function stop(){state.enabled=false;if(timer)clearInterval(timer);timer=null;persist();paint();note("Auto Player paused. Your settlement is unchanged")}
function paint(){
 const status=$("#hv-auto-status"),btn=$("#hv-auto-toggle"),count=$("#hv-auto-count"),speed=$("#hv-auto-speed"),mode=$("#hv-auto-mode"),history=$("#hv-auto-history");
 if(status)status.textContent=last;
 if(btn){btn.textContent=state.enabled?"Pause Auto Play":"Start Auto Play";btn.classList.toggle("running",state.enabled)}
 if(count)count.textContent=state.actions+" actions · "+state.cycles+" planning cycles";
 if(speed&&speed.value!==String(state.speed))speed.value=String(state.speed);
 if(mode&&mode.value!==state.mode)mode.value=state.mode;
 if(history)history.innerHTML=state.history.slice(0,6).map(x=>"<div>"+String(x.text||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))+"</div>").join("")||"No actions yet";
}
function mount(){
 if($("#hv-auto"))return;
 const style=document.createElement("style");style.textContent="#hv-auto{margin:12px 0 16px;padding:14px 15px;border:1px solid #657b55;border-radius:17px;background:linear-gradient(135deg,#263d2c,#17251d);box-shadow:0 8px 22px #0003;color:#f5f0e4}#hv-auto .auto-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}#hv-auto h2{font:700 19px Georgia,serif;margin:0}#hv-auto p{margin:6px 0;color:#c4cfbf;font-size:12px}#hv-auto .auto-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}#hv-auto select{min-height:42px;border:1px solid #71876b;border-radius:10px;background:#18281e;color:#fff;padding:8px}#hv-auto .running{background:linear-gradient(135deg,#a77e42,#77572e)}#hv-auto .auto-status{margin-top:9px;padding:9px 10px;border-radius:10px;background:#142019;color:#e6c783;font-size:12px}#hv-auto .auto-history{display:grid;gap:4px;margin-top:8px;color:#b8c5b5;font-size:11px}#hv-auto .auto-history div{padding:5px 7px;border-radius:7px;background:#ffffff08}@media(max-width:600px){#hv-auto{padding:12px}#hv-auto .auto-controls>*{flex:1}#hv-auto button{width:100%}}";
 document.head.append(style);
 const panel=document.createElement("section");panel.id="hv-auto";
 panel.innerHTML='<div class="auto-head"><div><h2>Smart Auto Player</h2><p>Plans around food reserves, production, building needs, seasonal goals, trade, research, community and long-term projects.</p></div><span id="hv-auto-count" class="muted">0 actions</span></div><div class="auto-controls"><button id="hv-auto-toggle" type="button">Start Auto Play</button><button id="hv-auto-once" type="button">Plan 1 action</button><select id="hv-auto-speed" aria-label="Auto play speed"><option value="3000">Careful · 3 sec</option><option value="1800">Balanced · 1.8 sec</option><option value="900">Fast · 0.9 sec</option></select><select id="hv-auto-mode" aria-label="Strategy mode"><option value="careful">Protect resources</option><option value="balanced">Balanced growth</option><option value="growth">Faster expansion</option></select></div><div id="hv-auto-status" class="auto-status" aria-live="polite">Paused. Your settlement stays under your control.</div><div id="hv-auto-history" class="auto-history"></div>';
 const host=$(".resources");if(host)host.after(panel);else $("main.wrap")?.prepend(panel);
 panel.addEventListener("click",e=>{
  if(e.target.id==="hv-auto-toggle"){state.enabled?stop():start()}
  if(e.target.id==="hv-auto-once"){const was=state.enabled;runDecision();if(was)state.enabled=true;persist();paint()}
 });
 $("#hv-auto-speed").value=String(state.speed);
 $("#hv-auto-speed").addEventListener("change",e=>{state.speed=Number(e.target.value);persist();if(state.enabled)start();paint()});
 $("#hv-auto-mode").value=state.mode;
 $("#hv-auto-mode").addEventListener("change",e=>{state.mode=e.target.value;persist();note("Strategy changed to "+state.mode);paint()});
 paint();if(state.enabled)start();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
window.HearthvaleAutoPlayer={start,stop,getState:()=>({...state,history:state.history.slice()}),runOnce:()=>runDecision(),plan:()=>collect().sort((a,b)=>b.score-a.score).slice(0,12).map(x=>({module:x.module,tab:x.tab,label:x.label,score:Math.round(x.score)}))};
})();