(()=>{"use strict";
const KEY="hearthvale_auto_player_v1";
const $=s=>document.querySelector(s);
const read=()=>{const fallback={enabled:false,speed:1800,actions:0};try{const v=JSON.parse(localStorage.getItem(KEY));return {...fallback,...(v&&typeof v==="object"?v:{})}}catch(e){return fallback}};
let state=read(),timer=null,step=0,last="Ready when you are";
state.enabled=state.enabled===true;state.speed=[3000,1800,900].includes(Number(state.speed))?Number(state.speed):1800;state.actions=Math.max(0,Math.floor(Number(state.actions)||0));
const plan=[
 ["Build",()=>baseBuild()],
 ["People",()=>basePeople()],
 ["Gather",()=>gather()],
 ["Journeys",()=>journey()],
 ["Milestones",()=>baseTasks()],
 ["Research",()=>expansion("research")],
 ["Workshop",()=>expansion("workshop")],
 ["Professions",()=>expansion("professions")],
 ["Livestock",()=>expansion("livestock")],
 ["Community",()=>expansion("community")],
 ["Town council",()=>expansion("council")],
 ["Upgrades",()=>expansion("upgrades")],
 ["Frontier map",()=>living("map")],
 ["Caravan",()=>living("caravan")],
 ["Travelers",()=>living("travelers")],
 ["Town events",()=>living("town events")],
 ["Community requests",()=>village("requests")],
 ["Friendships",()=>village("neighbors")],
 ["Festivals",()=>village("festival")],
 ["Village policies",()=>village("council")]
];
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){last="Auto Player settings could not be saved";return false}}
function click(el){if(!el||el.disabled||!el.isConnected)return false;el.click();state.actions++;return true}
function tab(selector){let b=$(selector);if(b)b.click();return !!b}
function base(){return window.HearthvaleGame?.getState?.()||null}
function baseBuild(){
 if(!tab('#tabs [data-tab="build"]'))return false;
 const b=base();if(!b)return false;
 const caps={hut:3,woodcutter:4,farm:5,quarry:3,well:1,market:2,watch:1,hall:2};
 const order=b.food<35?["farm","hut","woodcutter","quarry","market","well","watch","hall"]:["woodcutter","farm","quarry","hut","market","well","watch","hall"];
 for(const k of order){if((b.buildings?.[k]||0)>=caps[k])continue;let el=$('#tabcontent [data-build="'+k+'"]:not(:disabled)');if(click(el)){last="Built "+k;return true}}
 return false
}
function basePeople(){tab('#tabs [data-tab="people"]');let b=base();if(!b||b.food<30)return false;let el=$("#tabcontent #invite:not(:disabled)");if(click(el)){last="Welcomed a new family";return true}return false}
function gather(){
 const b=base();if(!b)return false;
 let key=b.food<48?"food":b.wood<35?"wood":b.stone<24?"stone":null;
 if(!key)return false;
 let el=$('#gather [data-gather="'+key+'"]');if(click(el)){last="Gathered "+key;return true}return false
}
function journey(){
 tab('#tabs [data-tab="journey"]');const b=base();if(!b||b.food<38)return false;
 let total=Object.values(b.buildings||{}).reduce((a,v)=>a+v,0),key=total>=2?"woods":b.buildings?.watch?"quarry":"meadow";
 let el=$('#tabcontent [data-trip="'+key+'"]:not(:disabled)');
 if(!el&&key==="woods")el=$('#tabcontent [data-trip="quarry"]:not(:disabled)')||$('#tabcontent [data-trip="meadow"]:not(:disabled)');
 if(click(el)){last="Completed "+key+" journey";return true}return false
}
function baseTasks(){tab('#tabs [data-tab="tasks"]');let el=$('#tabcontent [data-task]:not(:disabled)');if(click(el)){last="Claimed a milestone";return true}return false}
function expansion(name){
 if(!window.HearthvaleExpansion)return false;
 tab('#hx-tabs [data-tab="'+name+'"]');
 const b=base();if(!b)return false;
 if(b.food<22&&name!=="livestock"&&name!=="professions")return false;
 if(name==="community"){
  let els=[...document.querySelectorAll('#hx-content .hx-card button:not(:disabled)')];
  let deliver=els.find(x=>x.textContent.trim()==="Deliver");
  let accept=els.find(x=>x.textContent.trim()==="Accept");
  if(click(deliver||accept)){last=deliver?"Delivered a community contract":"Accepted a community contract";return true}
  return false
 }
 if(name==="council"){
  let el=[...document.querySelectorAll('#hx-content .hx-card button:not(:disabled)')].find(x=>x.textContent.trim()==="Adopt");
  if(click(el)){last="Adopted a frontier policy";return true}
  let week=$("#hx-week");if(click(week)){last="Advanced the frontier calendar";return true}
  return false
 }
 let el=$('#hx-content .hx-card button:not(:disabled)');
 if(click(el)){last=name+" progress";return true}return false
}
function living(name){
 if(!window.HearthvaleLivingWorld)return false;
 tab('#lw-tabs [data-lw="'+name+'"]');
 const b=base();if(!b)return false;
 if(name==="caravan"&&b.gold<24)return false;
 if(name==="travelers"&&b.food<22)return false;
 let buttons=[...document.querySelectorAll('#lw-content button:not(:disabled)')];
 if(name==="town events")buttons=buttons.filter(x=>x.textContent.trim()==="Choose A");
 if(name==="map")buttons=buttons.filter(x=>x.dataset.district!==undefined);
 if(name==="caravan"||name==="travelers")buttons=buttons.filter(x=>x.textContent.trim()==="Buy"||x.textContent.trim()==="Help traveler");
 if(click(buttons[0])){last=name==="map"?"Charted a frontier district":name==="caravan"?"Traded with the caravan":name==="travelers"?"Helped a traveler":"Resolved a town event";return true}
 return false
}
function village(name){
 if(!window.HearthvaleVillageLife)return false;
 tab('#hv-tabs [data-tab="'+name+'"]');
 const b=base();if(!b)return false;
 if(name==="requests"){
  if(b.food<22)return false;
  let el=$('#hv-body [data-event]:not(:disabled)');if(click(el)){last="Completed a village request";return true}
 }else if(name==="neighbors"){
  if(b.food<35)return false;
  let el=$('#hv-body [data-person]:not(:disabled)');if(click(el)){last="Built a neighbor friendship";return true}
 }else if(name==="festival"){
  if(b.food<35||b.gold<12)return false;
  let el=$('#hv-body [data-fest]:not(:disabled)');if(click(el)){last="Hosted a village festival";return true}
 }else if(name==="council"){
  if(b.food<25||b.wood<15||b.stone<10)return false;
  let el=$('#hv-body [data-policy]:not(:disabled)');if(click(el)){last="Adopted a village policy";return true}
 }
 return false
}
function update(){
 if(!state.enabled)return;
 let name=plan[step%plan.length][0],fn=plan[step%plan.length][1];step++;
 let did=false;try{did=fn()}catch(e){last="Feature check failed in "+name+": "+String(e.message||e).slice(0,100)}
 if(!did)last="Checked "+name+" · no affordable action is available";
 persist();paint()
}
function start(){if(timer)clearInterval(timer);state.enabled=true;persist();timer=setInterval(update,Number(state.speed)||1800);paint()}
function stop(){state.enabled=false;if(timer)clearInterval(timer);timer=null;persist();paint()}
function paint(){
 const status=$("#hv-auto-status"),btn=$("#hv-auto-toggle"),count=$("#hv-auto-count"),speed=$("#hv-auto-speed");
 if(status)status.textContent=last;
 if(btn){btn.textContent=state.enabled?"Pause Auto Play":"Start Auto Play";btn.classList.toggle("running",state.enabled)}
 if(count)count.textContent=state.actions+" actions completed";
 if(speed&&speed.value!==String(state.speed))speed.value=String(state.speed);
}
function mount(){
 if($("#hv-auto"))return;
 const style=document.createElement("style");style.textContent="#hv-auto{margin:12px 0 16px;padding:14px 15px;border:1px solid #657b55;border-radius:17px;background:linear-gradient(135deg,#263d2c,#17251d);box-shadow:0 8px 22px #0003;color:#f5f0e4}#hv-auto .auto-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}#hv-auto h2{font:700 19px Georgia,serif;margin:0}#hv-auto p{margin:6px 0;color:#c4cfbf;font-size:12px}#hv-auto .auto-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}#hv-auto select{min-height:42px;border:1px solid #71876b;border-radius:10px;background:#18281e;color:#fff;padding:8px}#hv-auto .running{background:linear-gradient(135deg,#a77e42,#77572e)}#hv-auto .auto-status{margin-top:9px;padding:9px 10px;border-radius:10px;background:#142019;color:#e6c783;font-size:12px}@media(max-width:600px){#hv-auto{padding:12px}#hv-auto .auto-controls>*{flex:1}#hv-auto button{width:100%}}";document.head.append(style);
 const panel=document.createElement("section");panel.id="hv-auto";panel.innerHTML='<div class="auto-head"><div><h2>Smart Auto Player</h2><p>Automatically manages your settlement, expeditions, frontier and village systems.</p></div><span id="hv-auto-count" class="muted">0 actions completed</span></div><div class="auto-controls"><button id="hv-auto-toggle" type="button">Start Auto Play</button><button id="hv-auto-once" type="button">Run 1 action</button><select id="hv-auto-speed" aria-label="Auto play speed"><option value="3000">Relaxed · 3 sec</option><option value="1800">Balanced · 1.8 sec</option><option value="900">Fast · 0.9 sec</option></select></div><div id="hv-auto-status" class="auto-status" aria-live="polite">Auto Play is paused. Your game stays playable manually.</div>';
 const host=$(".resources");if(host)host.after(panel);else $("main.wrap")?.prepend(panel);
 panel.addEventListener("click",e=>{if(e.target.id==="hv-auto-toggle"){state.enabled?stop():start()}if(e.target.id==="hv-auto-once"){let was=state.enabled;state.enabled=true;update();state.enabled=was;if(!was)stop();else persist()}});
 $("#hv-auto-speed").value=String(state.speed||1800);
 $("#hv-auto-speed").addEventListener("change",e=>{state.speed=Number(e.target.value);persist();if(state.enabled)start();paint()});
 paint();if(state.enabled)start();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
window.HearthvaleAutoPlayer={start,stop,getState:()=>({...state}),runOnce:()=>{let was=state.enabled;state.enabled=true;update();state.enabled=was;persist();paint()}};
})();