(()=>{"use strict";
function init(){
const nav=document.getElementById("hv-mobile-nav");
if(!nav)return;
nav.innerHTML='<button type="button" data-go="village"><span>🏡</span><span>Village</span></button><button type="button" data-go="build"><span>🧱</span><span>Build</span></button><button type="button" data-go="farm"><span>🌾</span><span>Farm</span></button><button type="button" data-go="frontier"><span>🧭</span><span>Frontier</span></button>';
const $=s=>document.querySelector(s);
function activate(key){
nav.querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.go===key));
if(key==="build"||key==="farm"){
const tab=$('#tabs [data-tab="build"]');if(tab)tab.click();
}
let target=null;
if(key==="village")target=$(".layout .land");
if(key==="build")target=$("#tabs");
if(key==="farm"){
target=$('[data-build="farm"]');
if(!target){const tabs=$("#tabs [data-tab='build']");if(tabs)tabs.click();target=$('[data-build="farm"]');}
}
if(key==="frontier"){
target=$("#lw-root");
if(!target){const journey=$("#tabs [data-tab='journey']");if(journey)journey.click();target=$("#tabcontent");}
}
if(target)target.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
}
nav.addEventListener("click",e=>{const b=e.target.closest("button[data-go]");if(b){e.preventDefault();activate(b.dataset.go)}});
document.addEventListener("click",e=>{
const b=e.target.closest("#tabs [data-tab]");
if(b){const key=b.dataset.tab==="build"?"build":null;if(key)nav.querySelectorAll("button").forEach(x=>x.classList.toggle("active",x.dataset.go===key));}
});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();