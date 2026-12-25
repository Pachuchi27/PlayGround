(() => {
  const $ = id => document.getElementById(id);
  const names = ["Mora","Michi","Nube","Tizón","Luna","Milo","Canela","Pixel","Copo","Oliva","Simba","Menta"];
  const coats = [{name:"atigrado",color:"#b77c4d"},{name:"negro",color:"#35383b"},{name:"blanco",color:"#eee8d9"},{name:"naranja",color:"#d98b43"},{name:"gris",color:"#89949a"},{name:"carey",color:"#80604c"}];
  const state = {day:1,minutes:480,food:60,water:60,money:0,cats:[],paused:false,pendingArrival:null,pendingAdoption:null,lastVisitor:0,nextArrival:12,donations:0};
  const rand = arr => arr[Math.floor(Math.random()*arr.length)];
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const timeText = () => String(Math.floor(state.minutes/60)%24).padStart(2,"0")+":"+String(state.minutes%60).padStart(2,"0");
  function log(message){const li=document.createElement("li");li.textContent=message;$("eventLog").prepend(li);while($("eventLog").children.length>25)$("eventLog").lastElementChild.remove();}
  function renderStats(){
    $("dayLabel").textContent="Día "+state.day;$("clockLabel").textContent=timeText();
    $("catCount").textContent=state.cats.length;$("foodLevel").textContent=Math.round(state.food)+"%";$("waterLevel").textContent=Math.round(state.water)+"%";$("money").textContent="💰 "+state.money;
    $("foodMeter").style.width=state.food+"%";$("waterMeter").style.width=state.water+"%";
    $("foodMeter").style.background=state.food<20?"#d78b70":"#7eae7d";$("waterMeter").style.background=state.water<20?"#d78b70":"#79a9bd";
    $("populationNote").textContent=state.cats.length?state.cats.length+" habitantes bajo cuidado":"Esperando visitantes...";
    $("sceneHint").textContent=state.cats.length?"Una comunidad tomando forma":"El callejón está tranquilo";
    $("catList").innerHTML=state.cats.length?"":"<p class='empty'>Todavía no hay gatos. El callejón espera a sus primeros habitantes.</p>";
    state.cats.forEach(cat=>{const row=document.createElement("div");row.className="cat-card";row.innerHTML='<span class="cat-avatar">🐈</span><div><strong></strong><small></small></div>';row.querySelector("strong").textContent=cat.name;row.querySelector("small").textContent=cat.coat.name+" · "+cat.mood;row.onclick=()=>{cat.x=50;cat.y=60;moveCat(cat)};$("catList").append(row);});
  }
  function makeCat(){const coat=rand(coats);return{id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),name:rand(names),coat,age:Math.floor(Math.random()*36)+2,hunger:rand([20,35,50]),thirst:rand([15,30,45]),energy:rand([55,70,90]),affection:Math.floor(Math.random()*60)+20,mood:"Explorando",x:20+Math.random()*60,y:54+Math.random()*35,element:null};}
  function drawCat(cat){
    const el=document.createElement("div");el.className="cat";el.style.setProperty("--fur",cat.coat.color);el.innerHTML='<span class="cat-name"></span><span class="cat-tail"></span><span class="cat-body"></span><span class="cat-head"></span><span class="cat-face">•ᴥ•</span>';el.querySelector(".cat-name").textContent=cat.name;el.title=cat.name+" · "+cat.coat.name;el.onclick=()=>{cat.mood="Recibiendo mimos";cat.affection=clamp(cat.affection+12,0,100);effect(cat.x,cat.y,"💕");log(cat.name+" recibió unos mimos.");renderStats();};$("catsLayer").append(el);cat.element=el;moveCat(cat);}
  function moveCat(cat){if(!cat.element)return;cat.x=clamp(cat.x+(Math.random()*42-21),5,95);cat.y=clamp(cat.y+(Math.random()*30-15),53,94);cat.element.style.left=cat.x+"%";cat.element.style.top=cat.y+"%";cat.element.style.transform="translate(-50%,-50%) scaleX("+(Math.random()>.5?1:-1)+")";cat.element.classList.toggle("sleep",cat.mood==="Durmiendo");}
  function effect(x,y,emoji){const el=document.createElement("span");el.className="effect";el.textContent=emoji;el.style.left=x+"%";el.style.top=y+"%";$("effectsLayer").append(el);setTimeout(()=>el.remove(),1500);}
  function arrive(){if(state.pendingArrival||$("arrivalDialog").open)return;const cat=makeCat();state.pendingArrival=cat;$("arrivalTitle").textContent=cat.name+" apareció en el callejón";$("arrivalText").textContent="Es un gato "+cat.coat.name+" de aproximadamente "+cat.age+" meses. ¿Lo incorporás al refugio o lo enviás a un hogar de tránsito?";$("arrivalDialog").showModal();}
  function addCat(cat){state.cats.push(cat);drawCat(cat);log("🐾 "+cat.name+" fue recibido en el refugio.");renderStats();}
  function arrivalDecision(accept){const cat=state.pendingArrival;if(!cat)return;state.pendingArrival=null;$("arrivalDialog").close();if(accept)addCat(cat);else log("🏡 "+cat.name+" fue enviado a un hogar de tránsito. Su historia queda registrada.");}
  function adoptionRequest(){if(!state.cats.length){log("Todavía no hay gatos para adoptar.");return;}if(state.pendingAdoption)return;const cat=rand(state.cats);state.pendingAdoption=cat;$("adoptionTitle").textContent="Una persona pregunta por "+cat.name;$("adoptionText").textContent="La persona conoció a "+cat.name+" y quiere ofrecerle un hogar. ¿Aprobás la adopción?";$("adoptionDialog").showModal();}
  function adoptionDecision(accept){const cat=state.pendingAdoption;if(!cat)return;state.pendingAdoption=null;$("adoptionDialog").close();if(accept){effect(cat.x,cat.y,"💗");cat.element?.remove();state.cats=state.cats.filter(c=>c.id!==cat.id);log("🏠 "+cat.name+" fue adoptado. ¡Que tenga una vida hermosa!");}else log("La solicitud por "+cat.name+" fue rechazada. Sigue en el refugio.");renderStats();}
  $("acceptArrival").onclick=()=>arrivalDecision(true);$("rejectArrival").onclick=()=>arrivalDecision(false);$("acceptAdoption").onclick=()=>adoptionDecision(true);$("rejectAdoption").onclick=()=>adoptionDecision(false);
  $("fillFood").onclick=()=>{state.food=clamp(state.food+35,0,100);log("🍗 Repusiste la comida del comedero.");renderStats();};
  $("fillWater").onclick=()=>{state.water=clamp(state.water+40,0,100);log("💧 El bebedero está lleno de agua fresca.");renderStats();};
  $("donationButton").onclick=()=>{const amount=rand([5,10,15,20,25]);state.money+=amount;state.donations++;log("🎁 Encontraste una donación de "+amount+" monedas.");effect(88,17,"✨");renderStats();};
  $("visitorButton").onclick=adoptionRequest;$("pauseButton").onclick=()=>{state.paused=!state.paused;$("pauseButton").textContent=state.paused?"▶ Reanudar simulación":"Ⅱ Pausar simulación";log(state.paused?"La simulación está en pausa.":"La vida continúa en el callejón.");};
  $("clearLog").onclick=()=>$("eventLog").replaceChildren();
  function tick(){
    if(state.paused)return;
    state.minutes+=5;if(state.minutes>=1440){state.minutes=0;state.day++;log("🌅 Comenzó el día "+state.day+".");}
    state.food=clamp(state.food-.12*state.cats.length,0,100);state.water=clamp(state.water-.16*state.cats.length,0,100);
    state.cats.forEach(cat=>{
      cat.hunger=clamp(cat.hunger+.35,0,100);cat.thirst=clamp(cat.thirst+.45,0,100);cat.energy=clamp(cat.energy+(cat.mood==="Durmiendo"?1.3:-.18),0,100);
      if(cat.hunger>55&&state.food>2){state.food=clamp(state.food-1.4,0,100);cat.hunger=clamp(cat.hunger-13,0,100);cat.mood="Comiendo";effect(cat.x,cat.y,"🍽️");}
      else if(cat.thirst>55&&state.water>2){state.water=clamp(state.water-1.2,0,100);cat.thirst=clamp(cat.thirst-18,0,100);cat.mood="Bebiendo";}
      else if(cat.energy<25){cat.mood="Durmiendo";}
      else if(Math.random()<.25){cat.mood=rand(["Explorando","Jugando","Sociabilizando"]);moveCat(cat);if(cat.mood==="Jugando")effect(cat.x,cat.y,"✦");}
      else if(cat.mood==="Durmiendo"&&cat.energy>70)cat.mood="Explorando";
    });
    if(state.minutes>=state.nextArrival&&!state.pendingArrival){state.nextArrival=state.minutes+Math.floor(180+Math.random()*300);arrive();}
    if(Math.random()<.012){state.money+=5;log("💰 Alguien dejó una pequeña donación de 5 monedas.");}
    renderStats();save();
  }
  function save(){try{localStorage.setItem("catWorldSave",JSON.stringify({day:state.day,minutes:state.minutes,food:state.food,water:state.water,money:state.money,cats:state.cats.map(({element,...cat})=>cat),nextArrival:state.nextArrival}));}catch(e){}}
  function load(){try{const s=JSON.parse(localStorage.getItem("catWorldSave"));if(!s)return;Object.assign(state,{day:s.day||1,minutes:s.minutes||480,food:s.food??60,water:s.water??60,money:s.money||0,nextArrival:s.nextArrival||500});(s.cats||[]).forEach(data=>{const cat={...data,element:null};state.cats.push(cat);drawCat(cat);});log("💾 Se recuperó tu partida anterior.");}catch(e){console.warn("No se pudo cargar la partida",e);}}
  load();renderStats();setInterval(tick,1000);
  setTimeout(()=>{if(!state.cats.length)arrive();},1800);
})();