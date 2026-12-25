(() => {
  const $ = id => document.getElementById(id);
  const names=["Mora","Michi","Nube","Tizón","Luna","Milo","Canela","Pixel","Copo","Oliva","Simba","Menta","Trufa","Pipa","Bowie","Miel","Tomillo","Kiwi"];
  const coatGenes=[{name:"atigrado",color:"#b77c4d",pattern:"rayas"},{name:"negro",color:"#35383b",pattern:"sólido"},{name:"blanco",color:"#eee8d9",pattern:"sólido"},{name:"naranja",color:"#d98b43",pattern:"sólido"},{name:"gris",color:"#89949a",pattern:"sólido"},{name:"carey",color:"#80604c",pattern:"carey"},{name:"crema",color:"#e5c99b",pattern:"sólido"},{name:"gris azulado",color:"#778894",pattern:"sólido"}];
  const breeds=["Doméstico de pelo corto","Siamés","Maine Coon","Persa","Bengalí","British Shorthair","Ragdoll","Bosque de Noruega","Mestizo"],eyes=["ámbar","verdes","azules","cobres","miel"];
  const state={day:1,minutes:480,totalMinutes:480,food:60,water:60,money:0,cats:[],registry:[],foster:[],paused:false,pendingArrival:null,pendingAdoption:null,nextArrival:720,donations:0,nextMatingCheck:0};
  const rand=a=>a[Math.floor(Math.random()*a.length)],chance=p=>Math.random()<p,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const uid=()=>window.crypto&&crypto.randomUUID?crypto.randomUUID():"cat-"+Date.now()+"-"+Math.random().toString(36).slice(2);
  const timeText=()=>String(Math.floor(state.minutes/60)%24).padStart(2,"0")+":"+String(state.minutes%60).padStart(2,"0");
  function notify(message){const li=document.createElement("li");li.textContent=message;$("eventLog").prepend(li);while($("eventLog").children.length>35)$("eventLog").lastElementChild.remove();}
  function record(cat,event,details={}){cat.history=cat.history||[];cat.history.push(Object.assign({day:state.day,time:timeText(),event},details));}
  function makeGenes(){const coat=rand(coatGenes);return{coat:coat.name,color:coat.color,pattern:coat.pattern,eyes:rand(eyes),earShape:rand(["erguidas","redondeadas","grandes"]),tail:rand(["larga","corta","esponjosa"]),fur:rand(["corto","semilargo","largo"])};}
  function appearanceText(cat){return cat.genes.coat+", pelaje "+cat.genes.pattern+", ojos "+cat.genes.eyes+", orejas "+cat.genes.earShape+" y cola "+cat.genes.tail;}
  function newCat(data={}){
    const genes=data.genes||makeGenes(),coat=coatGenes.find(c=>c.name===genes.coat)||coatGenes[0];
    return Object.assign({id:uid(),name:rand(names),sex:rand(["hembra","macho"]),breed:rand(breeds),genes,coat:{name:genes.coat,color:genes.color||coat.color},ageDays:Math.floor(Math.random()*900)+60,birthMinute:null,stage:"adulto",motherId:null,fatherId:null,siblingIds:[],litterSize:0,hunger:rand([20,35,50]),thirst:rand([15,30,45]),energy:rand([55,70,90]),affection:Math.floor(Math.random()*60)+20,mood:"Explorando",x:20+Math.random()*60,y:54+Math.random()*35,element:null,pregnancy:null,history:[{day:state.day,time:timeText(),event:"Registro creado"}],lastNursed:0},data,{genes,coat:{name:genes.coat,color:genes.color||coat.color}});
  }
  function drawCat(cat){
    const el=document.createElement("div");el.className="cat";el.dataset.catId=cat.id;el.style.setProperty("--fur",cat.genes.color||cat.coat.color);
    el.innerHTML='<span class="cat-name"></span><span class="cat-tail"></span><span class="cat-body"></span><span class="cat-head"></span><span class="cat-face">•ᴥ•</span>';
    el.querySelector(".cat-name").textContent=cat.name;el.title=cat.name+" · "+cat.breed+" · "+cat.sex;
    el.onclick=()=>{cat.affection=clamp(cat.affection+12,0,100);cat.mood="Recibiendo mimos";effect(cat.x,cat.y,"💕");notify(cat.name+" recibió unos mimos.");};
    $("catsLayer").append(el);cat.element=el;updateCatVisual(cat);moveCat(cat);
  }
  function updateCatVisual(cat){
    if(!cat.element)return;
    const age=cat.birthMinute===null?cat.ageDays:Math.max(0,Math.floor((state.totalMinutes-cat.birthMinute)/1440));
    cat.stage=age>=3?"adulto":age===2?"independiente":age===1?"siguiendo":"recién nacido";
    cat.element.classList.toggle("sleep",cat.mood==="Durmiendo");cat.element.classList.toggle("pregnant",!!cat.pregnancy);cat.element.classList.toggle("kitten",cat.stage!=="adulto");
    const size=cat.stage==="recién nacido"?.52:cat.stage==="siguiendo"?.68:cat.stage==="independiente"?.84:1;
    cat.element.style.setProperty("--cat-scale",size);
    cat.element.style.setProperty("--belly",cat.pregnancy?String(.15+Math.min(1,(state.totalMinutes-cat.pregnancy.startMinute)/1440)*.65):"0");
  }
  function moveCat(cat){
    if(!cat.element||cat.stage==="recién nacido"||cat.mood==="Amamantando")return;
    const pace=cat.stage==="siguiendo"?9:cat.stage==="independiente"?16:22;
    cat.x=clamp(cat.x+(Math.random()*pace*2-pace),5,95);cat.y=clamp(cat.y+(Math.random()*pace-pace/2),34,94);
    cat.element.style.left=cat.x+"%";cat.element.style.top=cat.y+"%";cat.element.style.transform="translate(-50%,-50%) scale(var(--cat-scale,1)) scaleX("+(Math.random()>.5?1:-1)+")";
  }
  function effect(x,y,emoji){const el=document.createElement("span");el.className="effect";el.textContent=emoji;el.style.left=x+"%";el.style.top=y+"%";$("effectsLayer").append(el);setTimeout(()=>el.remove(),1500);}
  function arrive(){
    if(state.pendingArrival||$("arrivalDialog").open)return;
    const cat=newCat();cat.ageDays=180+Math.floor(Math.random()*1800);state.registry.push(cat);state.pendingArrival=cat;
    $("arrivalTitle").textContent=cat.name+" apareció en el callejón";$("arrivalPortrait").innerHTML='<span class="arrival-cat-sprite" style="--fur:'+cat.genes.color+'">🐈</span>';
    $("arrivalText").textContent=(cat.sex==="hembra"?"Hembra":"Macho")+" · "+cat.ageDays+" días · "+cat.breed+". Apariencia: "+appearanceText(cat)+". Parece "+rand(["cansado, pero alerta","asustado y algo deshidratado","curioso, aunque necesita alimento","tranquilo, pero busca refugio"])+". ¿Qué hacemos?";
    record(cat,"Llegada al callejón");$("arrivalDialog").showModal();
  }
  function addCat(cat){if(!state.cats.some(c=>c.id===cat.id)){state.cats.push(cat);cat.location="callejón";record(cat,"Aceptado en el callejón");drawCat(cat);}notify("🐾 "+cat.name+" fue recibido en el refugio.");renderStats();save();}
  function arrivalDecision(accept){
    const cat=state.pendingArrival;if(!cat)return;state.pendingArrival=null;$("arrivalDialog").close();
    if(accept)addCat(cat);else{cat.location="hogar de tránsito";cat.fosterDay=state.day;record(cat,"Enviado a hogar de tránsito",{day:state.day});state.foster.push(cat);notify("🏡 "+cat.name+" será llevado a un hogar de tránsito temporal, donde recibirá cuidados, alimento y protección.");const leaving=document.createElement("div");leaving.className="departure-cat";leaving.textContent="🐈‍⬛";leaving.style.left="50%";leaving.style.top="70%";$("effectsLayer").append(leaving);setTimeout(()=>leaving.remove(),1800);save();}
  }
  function adoptionRequest(){if(!state.cats.length){notify("Todavía no hay gatos para adoptar.");return;}if(state.pendingAdoption)return;const cat=rand(state.cats);state.pendingAdoption=cat;$("adoptionTitle").textContent="Una persona pregunta por "+cat.name;$("adoptionText").textContent="La persona conoció a "+cat.name+" y quiere ofrecerle un hogar. ¿Aprobás la adopción?";$("adoptionDialog").showModal();}
  function adoptionDecision(accept){const cat=state.pendingAdoption;if(!cat)return;state.pendingAdoption=null;$("adoptionDialog").close();if(accept){effect(cat.x,cat.y,"💗");cat.element&&cat.element.remove();state.cats=state.cats.filter(c=>c.id!==cat.id);cat.location="adoptado";record(cat,"Adopción",{day:state.day});notify("🏠 "+cat.name+" fue adoptado. Su identidad e historial quedan guardados.");}else{record(cat,"Solicitud de adopción rechazada");notify("La solicitud por "+cat.name+" fue rechazada. Sigue en el refugio.");}renderStats();save();}
  function inheritGenes(mother,father){
    const a=mother.genes,b=father.genes,pick=(x,y)=>rand([x,y]);
    const coatName=pick(a.coat,b.coat),coat=coatGenes.find(c=>c.name===coatName)||rand(coatGenes);
    return{coat:coat.name,color:coat.color,pattern:pick(a.pattern,b.pattern),eyes:pick(a.eyes,b.eyes),earShape:pick(a.earShape,b.earShape),tail:pick(a.tail,b.tail),fur:pick(a.fur,b.fur)};
  }
  function pregnancyCheck(){
    if(state.totalMinutes<state.nextMatingCheck)return;
    state.nextMatingCheck=state.totalMinutes+rand([1,2,3])*5;
    const females=state.cats.filter(c=>c.sex==="hembra"&&!c.pregnancy&&c.stage==="adulto"&&c.ageDays>180);
    const males=state.cats.filter(c=>c.sex==="macho"&&c.stage==="adulto"&&c.ageDays>180);
    if(!females.length||!males.length||!chance(.12))return;
    const mother=rand(females),father=rand(males);mother.pregnancy={fatherId:father.id,startMinute:state.totalMinutes,dueMinute:state.totalMinutes+1440};
    mother.hunger=clamp(mother.hunger+8,0,100);mother.energy=clamp(mother.energy-5,0,100);record(mother,"Embarazo iniciado",{fatherId:father.id,dueDay:state.day+1});
    notify("🐾 ¡Nuevo embarazo! "+mother.name+" está esperando gatitos. Padre: "+father.name+". Parto esperado: día "+(state.day+1)+".");effect(mother.x,mother.y,"💕");save();
  }
  function nurse(mother){
    const litter=state.cats.filter(c=>c.motherId===mother.id&&c.birthMinute!==null&&state.totalMinutes-c.birthMinute<1440);
    if(!litter.length)return;
    mother.mood="Amamantando";mother.x=clamp(mother.x+(50-mother.x)*.35,10,90);mother.y=76;
    if(mother.element){mother.element.style.left=mother.x+"%";mother.element.style.top=mother.y+"%";mother.element.classList.add("nursing");}
    litter.forEach((kitten,i)=>{kitten.mood="Amamantándose";kitten.x=67+(i%3)*3;kitten.y=83+Math.floor(i/3)*2;});
    mother.lastNursed=state.totalMinutes;effect(mother.x,mother.y,"💕");
  }
  function giveBirth(mother){
    const father=state.registry.find(c=>c.id===mother.pregnancy.fatherId)||state.cats.find(c=>c.id===mother.pregnancy.fatherId);
    const count=1+Math.floor(Math.random()*9),litter=[],usedGenotypes=new Set();
    for(let i=0;i<count;i++){
      let genes=father?inheritGenes(mother,father):makeGenes(),signature=JSON.stringify(genes),attempts=0;
      while(usedGenotypes.has(signature)&&attempts<40){genes=father?inheritGenes(mother,father):makeGenes();signature=JSON.stringify(genes);attempts++;}
      if(usedGenotypes.has(signature)){const alternate=rand(coatGenes.filter(g=>g.name!==genes.coat));genes=Object.assign({},genes,{coat:alternate.name,color:alternate.color,pattern:alternate.pattern});signature=JSON.stringify(genes);}
      usedGenotypes.add(signature);
      const kitten=newCat({name:rand(["Mimi","Nini","Pompón","Chispa","Bubu","Mota","Lichi","Pochi"]),sex:rand(["hembra","macho"]),breed:father?rand([mother.breed,father.breed,"Mestizo"]):"Mestizo",genes,ageDays:0,birthMinute:state.totalMinutes,stage:"recién nacido",motherId:mother.id,fatherId:father?father.id:null,hunger:20,thirst:10,energy:90,x:67+(i%3)*3,y:83+Math.floor(i/3)*2});
      litter.push(kitten);state.cats.push(kitten);state.registry.push(kitten);
    }
    const ids=litter.map(k=>k.id);
    litter.forEach(k=>{k.siblingIds=ids.filter(id=>id!==k.id);k.litterSize=count;record(k,"Nacimiento",{motherId:mother.id,fatherId:father?father.id:null,litterSize:count});drawCat(k);});
    mother.pregnancy=null;mother.litterSize=count;record(mother,"Parto",{litterSize:count,kittenIds:ids});
    notify("🐱 ¡Nacieron gatitos! "+mother.name+" tuvo "+count+" "+(count===1?"cría":"crías")+". Toda la camada está junta en la caja-nido.");nurse(mother);renderStats();save();
  }
  function growthCheck(cat){
    if(cat.birthMinute===null)return;
    const age=Math.floor((state.totalMinutes-cat.birthMinute)/1440),stage=age>=3?"adulto":age===2?"independiente":age===1?"siguiendo":"recién nacido";
    if(stage!==cat.stage){cat.stage=stage;record(cat,"Crecimiento",{stage});if(stage==="siguiendo")notify("🐾 "+cat.name+" abrió sus patitas y ahora sigue a su mamá.");if(stage==="independiente")notify("🌱 "+cat.name+" ya explora el callejón y juega con sus hermanos.");if(stage==="adulto")notify("🎉 "+cat.name+" completó su crecimiento y ya es adulto.");updateCatVisual(cat);}
  }
  function updateKitten(cat){
    if(cat.birthMinute===null)return;
    const mother=state.cats.find(c=>c.id===cat.motherId),age=Math.floor((state.totalMinutes-cat.birthMinute)/1440);
    if(age===0){cat.mood="En la caja-nido";cat.element&&cat.element.classList.add("in-nest");cat.x=67+(state.cats.filter(k=>k.motherId===cat.motherId&&k.id<cat.id).length%3)*3;cat.y=83;}
    else if(age===1&&mother){cat.mood="Siguiendo a mamá";cat.x=clamp(mother.x+(Math.random()*12-6),5,95);cat.y=clamp(mother.y+Math.random()*8,35,95);if(cat.element){cat.element.style.left=cat.x+"%";cat.element.style.top=cat.y+"%";}}
    else if(age>=2){cat.mood=chance(.3)?"Jugando con hermanos":"Explorando";if(chance(.25))moveCat(cat);}
    updateCatVisual(cat);
  }
  function renderStats(){
    $("dayLabel").textContent="Día "+state.day;$("clockLabel").textContent=timeText();$("catCount").textContent=state.cats.length;$("foodLevel").textContent=Math.round(state.food)+"%";$("waterLevel").textContent=Math.round(state.water)+"%";$("money").textContent="💰 "+state.money;
    $("foodMeter").style.width=state.food+"%";$("waterMeter").style.width=state.water+"%";$("scene").classList.toggle("night",state.minutes>=1080||state.minutes<360);$("populationNote").textContent=state.cats.length?state.cats.length+" habitantes bajo cuidado":"Esperando visitantes...";$("sceneHint").textContent=state.cats.length?"Una comunidad tomando forma":"El callejón está tranquilo";
    $("catList").replaceChildren();if(!state.cats.length){const p=document.createElement("p");p.className="empty";p.textContent="Todavía no hay gatos. El callejón espera a sus primeros habitantes.";$("catList").append(p);}
    state.cats.forEach(cat=>{const row=document.createElement("div");row.className="cat-card";row.innerHTML='<span class="cat-avatar">🐈</span><div><strong></strong><small></small></div>';row.querySelector("strong").textContent=cat.name;row.querySelector("small").textContent=cat.breed+" · "+cat.stage+" · "+cat.mood;row.onclick=()=>{cat.x=50;cat.y=60;moveCat(cat);};$("catList").append(row);});
  }
  function tick(){
    if(state.paused)return;
    state.totalMinutes+=5;state.minutes=(state.minutes+5)%1440;const newDay=Math.floor(state.totalMinutes/1440)+1;
    if(newDay>state.day){state.day=newDay;state.cats.filter(c=>c.birthMinute===null).forEach(c=>c.ageDays=(c.ageDays||0)+1);notify("🌅 Comenzó el día "+state.day+".");}
    state.food=clamp(state.food-.12*state.cats.length,0,100);state.water=clamp(state.water-.16*state.cats.length,0,100);
    state.cats.slice().forEach(cat=>{
      if(cat.pregnancy){cat.hunger=clamp(cat.hunger+.5,0,100);cat.energy=clamp(cat.energy-.25,0,100);if(chance(.08))cat.mood="Buscando un rincón tranquilo";if(state.totalMinutes>=cat.pregnancy.dueMinute)giveBirth(cat);}
      if(cat.birthMinute!==null){growthCheck(cat);updateKitten(cat);return;}
      cat.hunger=clamp(cat.hunger+.35,0,100);cat.thirst=clamp(cat.thirst+.45,0,100);cat.energy=clamp(cat.energy+(cat.mood==="Durmiendo"?1.3:-.18),0,100);
      if(cat.hunger>55&&state.food>2){state.food=clamp(state.food-1.4,0,100);cat.hunger=clamp(cat.hunger-13,0,100);cat.mood="Comiendo";}
      else if(cat.thirst>55&&state.water>2){state.water=clamp(state.water-1.2,0,100);cat.thirst=clamp(cat.thirst-18,0,100);cat.mood="Bebiendo";}
      else if(cat.energy<25)cat.mood="Durmiendo";else if(chance(.25)){cat.mood=rand(["Explorando","Jugando","Sociabilizando"]);moveCat(cat);}else if(cat.mood==="Durmiendo"&&cat.energy>70)cat.mood="Explorando";
      if(cat.pregnancy)updateCatVisual(cat);
    });
    state.cats.filter(c=>!c.pregnancy&&c.sex==="hembra").forEach(mother=>{const babies=state.cats.some(k=>k.motherId===mother.id&&k.birthMinute!==null&&state.totalMinutes-k.birthMinute<1440);if(babies&&state.totalMinutes-mother.lastNursed>=60)nurse(mother);});
    pregnancyCheck();
    if(state.totalMinutes>=state.nextArrival&&!state.pendingArrival){state.nextArrival=state.totalMinutes+rand([180,240,300,360,420]);arrive();}
    if(chance(.012)){state.money+=5;notify("💰 Alguien dejó una pequeña donación de 5 monedas.");}
    renderStats();save();
  }
  function save(){try{const active=state.cats.map(({element,...c})=>c);active.forEach(cat=>{const i=state.registry.findIndex(old=>old.id===cat.id);if(i>=0)state.registry[i]=cat;else state.registry.push(cat);});localStorage.setItem("catWorldSave",JSON.stringify({day:state.day,minutes:state.minutes,totalMinutes:state.totalMinutes,food:state.food,water:state.water,money:state.money,cats:active,registry:state.registry,foster:state.foster,nextArrival:state.nextArrival,nextMatingCheck:state.nextMatingCheck,donations:state.donations}));}catch(e){console.warn("No se pudo guardar la partida",e);}}
  function load(){
    try{const s=JSON.parse(localStorage.getItem("catWorldSave"));if(!s)return;
      Object.assign(state,{day:s.day||1,minutes:s.minutes??480,totalMinutes:s.totalMinutes??((s.day-1)*1440+(s.minutes??480)),food:s.food??60,water:s.water??60,money:s.money||0,nextArrival:s.nextArrival||720,nextMatingCheck:s.nextMatingCheck||0,donations:s.donations||0,registry:s.registry||[],foster:s.foster||[]});
      (s.cats||[]).forEach(data=>{const cat=Object.assign({element:null,genes:data.genes||makeGenes(),history:data.history||[],birthMinute:data.birthMinute===undefined?null:data.birthMinute},data);state.cats.push(cat);if(!state.registry.some(c=>c.id===cat.id))state.registry.push(cat);drawCat(cat);});
      state.registry=state.registry.map(c=>Object.assign({},c,{element:null}));notify("💾 Se recuperó tu partida anterior.");
    }catch(e){console.warn("No se pudo cargar la partida",e);}
  }
  $("acceptArrival").onclick=()=>arrivalDecision(true);$("rejectArrival").onclick=()=>arrivalDecision(false);$("acceptAdoption").onclick=()=>adoptionDecision(true);$("rejectAdoption").onclick=()=>adoptionDecision(false);
  $("fillFood").onclick=()=>{state.food=clamp(state.food+35,0,100);notify("🍗 Repusiste la comida del comedero.");renderStats();save();};
  $("fillWater").onclick=()=>{state.water=clamp(state.water+40,0,100);notify("💧 El bebedero está lleno de agua fresca.");renderStats();save();};
  $("donationButton").onclick=()=>{const amount=rand([5,10,15,20,25]);state.money+=amount;state.donations++;notify("🎁 Encontraste una donación de "+amount+" monedas.");effect(88,17,"✨");renderStats();save();};
  $("visitorButton").onclick=adoptionRequest;$("pauseButton").onclick=()=>{state.paused=!state.paused;$("pauseButton").textContent=state.paused?"▶ Reanudar simulación":"Ⅱ Pausar simulación";notify(state.paused?"La simulación está en pausa.":"La vida continúa en el callejón.");};$("clearLog").onclick=()=>$("eventLog").replaceChildren();
  load();renderStats();setInterval(tick,1000);setTimeout(()=>{if(!state.cats.length&&!state.pendingArrival)arrive();},1800);
})();