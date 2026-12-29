"use strict";

const normalizeWords = value => String(value).toLocaleLowerCase("az").normalize("NFD").replace(/\p{Diacritic}/gu,"").replace(/ə/g,"e").replace(/ı/g,"i").replace(/[^a-z0-9+ -]+/g," ").replace(/\s+/g," ").trim();
const namesByLength = [...exerciseEntries].sort((a,b)=>b.name.length-a.name.length);
const emergency = input => /sine\s*(a[gq]ri|sixil|tezyiq)|tengnefes|nefes.*(dar|cet|kes)|bas\s*gic|hu[sş].*(itir|itme)|chest pain|shortness of breath/i.test(normalizeWords(input));

function matchMove(input) {
  const text=normalizeWords(input);
  return namesByLength.find(move=>text.includes(normalizeWords(move.name))) ??
    (/\bburpee\b/.test(text)?EXERCISES.burpee:null) ??
    (/\bsquat\b/.test(text)?EXERCISES["air-squat"]:null);
}
function mentionedMoves(text) {
  const found=namesByLength.flatMap(move=>{
    const name=normalizeWords(move.name);
    const at=text.indexOf(name);
    return at<0?[]:[{at,name,move}];
  });
  if (/\bburpee\b/.test(text)) found.push({at:text.indexOf("burpee"),name:"burpee",move:EXERCISES.burpee});
  const matches=[];
  let until=-1;
  found.sort((a,b)=>a.at-b.at||b.name.length-a.name.length);
  for (const item of found) if (item.at>=until) {
    matches.push(item.move);
    until=item.at+item.name.length;
  }
  return matches;
}
function explicitGear(text) {
  if (/avadanliqsiz|hecnesiz|hec ne(siz)?|no equipment/.test(text)) return [];
  if (/tam techizat|her sey(l[iı]| olan)|full gym/.test(text)) return clone(GEAR_PRESETS.full);
  if (!/yalniz|ancaq|sadece|tekce|only/.test(text)) return null;
  const terms={bar:/stanq|shtang|barbell/,db:/qantel|dumbbell/,kb:/girya|gira|kettlebell/,plate:/\bdisk|plate/,bench:/skamya|bench/,bag:/boks kise|boxing bag/,band:/rezin|band/,pull:/turnik|pull.up bar/};
  const gear=Object.entries(terms).filter(([,query])=>query.test(text)).map(([key])=>key);
  return gear.length?gear:null;
}
function classify(text) {
  if (/sine|kurek|upper|qol|ciyin/.test(text)&&!/ayaq|asagi/.test(text)) return "Upper Body";
  if (/ayaq|lower|omba/.test(text)) return "Lower Body";
  if (/d[oö]zuml|endurance/.test(text)) return "Endurance";
  if (/conditioning|kardio|cardio/.test(text)) return "Conditioning";
  if (/strength|\bguc\b/.test(text)) return "Strength";
  return "Full Body";
}
function assessFormat(text,coach) {
  if (/piramida|pyramid/.test(text)) return "Pyramid";
  for (const format of FORMATS) if (normalizeWords(format).length>1&&text.includes(normalizeWords(format))) return format;
  return coach?"Pyramid":"Circuit";
}
function restHours(history, now=Date.now()) {
  if (!history.length) return Infinity;
  return Math.max(0,(now-Math.max(...history.map(session=>session.date)))/3600000);
}
function muscleLoad(rows) {
  const result=Object.fromEntries(Object.keys(MUSCLES).map(muscle=>[muscle,0]));
  for (const row of rows) {
    const move=EXERCISES[row.exercise];
    if (!move||row.skipped) continue;
    const volume=(row.unit==="sec"?row.count/4:totalReps(row))*(1+Math.min(row.weight*(row.implements??1),80)/75);
    for (const muscle of move.primary) result[muscle]+=volume;
    for (const muscle of move.secondary) result[muscle]+=volume*.32;
  }
  return result;
}
function planLoad(plan) {
  return muscleLoad(plan.steps.map(row=>({...row,count:row.count*plan.blocks})));
}
function loadLevel(value) {
  return value===0?0:value<28?1:value<80?2:3;
}
function loadAnalysis(state, now) {
  const recent=state.history.filter(session=>now-session.date<7*86400000).slice(0,8);
  const weekly=muscleLoad(recent.flatMap(session=>session.actual??[]));
  const used=recent.flatMap((session,index)=>(session.actual??[]).filter(row=>!row.skipped).map(row=>({...row,age:index})));
  const weights=new Map();
  for (const row of used) if (row.weight>0&&!weights.has(row.exercise)) weights.set(row.exercise,row.weight);
  const fatigue = Math.max(state.profile.fatigue,recent[0]&&now-recent[0].date<48*3600000 ? recent[0].fatigue??1 : 1);
  return {weekly,used,weights,fatigue,rest:restHours(state.history,now)};
}
const suggestedWeights = {bar:20,db:6,kb:8,plate:5};
function suggestedStep(move,history,category) {
  const recent=history.weights.get(move.id);
  const gear=move.gear.find(tool=>suggestedWeights[tool]);
  const weight=gear?recent??suggestedWeights[gear]:0;
  const timeMove=["plank","side-plank","wall-sit","hollow","walk","boxing-timed","march","farmer","carry-kb","rack-kb","db-suitcase"].includes(move.id);
  const both=["self-curl","lunge","reverse-lunge","lateral-lunge","walking-lunge","forward-lunge","renegade","single-row","single-rdl","dead-bug","bird","single-calf","step-up","box-pistol","bulgarian","row-kb","press-kb","bridge-one"].includes(move.id);
  const doubleGear=move.gear.includes("db")&&!["single-row","single-rdl","goblet-db","db-suitcase","triceps-db","bridge"].includes(move.id);
  const count=timeMove?30:isBurpee(move.id)?6:both?6:category==="Strength"?8:move.cardio===3?10:12;
  return step(move.id,count,history.fatigue>=4&&weight?Math.floor(weight*.8*4)/4:weight,{unit:timeMove?"sec":"rep",perSide:both,implements:doubleGear?2:1});
}

const FOCUS = {
  "Upper Body":[["chest"],["back"],["shoulders"],["triceps","biceps"],["core"],["chest","back"]],
  "Lower Body":[["quads"],["hamstrings"],["glutes"],["calves"],["core"],["quads"]],
  "Strength":[["quads"],["back"],["chest"],["hamstrings"],["shoulders"],["core"]],
  "Endurance":[["calves"],["quads"],["shoulders"],["core"],["glutes"],["back"]],
  "Conditioning":[["quads"],["core"],["shoulders"],["glutes"],["calves"],["back"]],
  "Full Body":[["quads"],["back"],["chest"],["hamstrings","glutes"],["shoulders","core"],["core","calves"]]
};
function requestParts(prompt) {
  const text=normalizeWords(prompt);
  const requestedMinutes=text.match(/(\d{1,3})\s*(?:deqiqe|deq|minute|min)\b/)?.[1];
  const blocks=text.match(/(\d{1,2})\s*(?:(?:piramida|pyramid)\s*)?(?:blok|raund|round)/)?.[1];
  return {text,requestedMinutes,blocks,coach:/muellim|mesqci.*son|coach/.test(text),replacement:/evez|replace|deyis/.test(text)};
}
function generateWorkout(state,prompt,chosenGear=null,now=Date.now(),random=Math.random,avoid=[],chosenMuscles=[]) {
  const custom=[...new Set(chosenMuscles)].filter(key=>Object.hasOwn(FOCUS_CHOICES,key)).slice(0,3);
  const request=requestParts(prompt);
  const {text,requestedMinutes,blocks,coach,replacement}=request;
  if (emergency(prompt)) return {safety:true};
  const location=/\bkend(de|deyem|deyam|deki)?\b/.test(text)?"village":/rayon/.test(text)?"region":/zal/.test(text)?"gym":/aciq hava|colde/.test(text)?"outside":/\bev(de)?\b/.test(text)?"home":state.place;
  let gear=explicitGear(text)??chosenGear??state.equipment[location]??[];
  const village=location==="village";
  let villageMode="";
  if (village) {
    const modes=["db","bar","kb","plate"].filter(item=>gear.includes(item));
    const requestedMoves=mentionedMoves(text);
    const wantedMove=replacement?requestedMoves.at(-1):requestedMoves[0];
    const requestedMode=wantedMove?.gear.find(item=>modes.includes(item));
    const lastMode=state.history.find(item=>item.plan?.placeContext==="village")?.plan?.gearContext?.[0];
    const mainModes=modes.filter(item=>item==="db"||item==="bar");
    const pool=mainModes.length?mainModes:modes;
    const preferred=pool.filter(item=>item!==lastMode);
    const options=preferred.length?preferred:pool;
    villageMode=requestedMode??options[Math.floor(random()*options.length)]??"";
    gear=villageMode?[villageMode]:[];
  }
  const history=loadAnalysis(state,now);
  const available=move=>move.gear.every(item=>gear.includes(item)) && move.id!=="plate-around" && (!village || !["renegade"].includes(move.id));
  const tired=history.fatigue>=4||history.rest<20;
  const [from,to]=replacement?mentionedMoves(text):[];
  if (to && !available(to)) return {error:to.name+" üçün lazımi avadanlıq seçilməyib."};
  const source=findPlan(state);
  const adjustment=Boolean(replacement||!custom.length&&requestedMinutes&&!coach&&/bu (mesq|proqram)/.test(text));
  if (replacement&&!from) return {error:"Əvəz ediləcək hərəkətin ingiliscə adını yaz."};
  const split = /ciyin.*ayaq.*triseps|triseps.*ciyin.*ayaq/.test(text)?"legs":
    /sine.*(qarin|garin).*biseps|biseps.*sine.*(qarin|garin)/.test(text)?"chest":
    /kurek.*ayaq.*(biseps|triseps)|ayaq.*kurek.*(biseps|triseps)/.test(text)?"back":"full";
  const category=adjustment?source.category:custom.length?(custom.some(key=>["quads","glutes","hamstrings","calves"].includes(key))?(custom.every(key=>["quads","glutes","hamstrings","calves"].includes(key))?"Lower Body":"Full Body"):"Upper Body"):split==="chest"?"Upper Body":split==="legs"?"Lower Body":split==="back"?"Full Body":classify(text);
  const format=adjustment?source.format:assessFormat(text,coach);
  const candidates=exerciseEntries.filter(move=>available(move)&&move.id!=="burpee-push"&&move.family!=="mobility"&&
    move.id!==from?.id&&move.difficulty<=(tired?2:state.profile.level==="Başlanğıc"?1:3)&&
    (!tired||move.cardio<3)&&(!state.profile.dislikes.includes(move.id)||move.id==="burpee"&&/\bburpee\b/.test(text)&&!replacement));
  if (!candidates.length) return {error:"Seçilən şərtlərə uyğun hərəkət tapılmadı."};
  const wordMuscles = [["sine","chest"],["kurek","back"],["ciyin","shoulders"],["qarin|garin","core"],["biseps","biceps"],["triseps","triceps"],["ayaq","quads"]]
    .filter(([word])=>new RegExp("\\b(?:"+word+")\\b").test(text)).map(([,key])=>key);
  const freeFocus = wordMuscles.length ? Array.from({length:6},(_,i)=>i<4?[wordMuscles[i%wordMuscles.length]]:FOCUS[category][i]) : null;
  const focus=custom.length?Array.from({length:6},(_,i)=>[custom[i%custom.length]]):SPLITS[split].muscles??freeFocus??FOCUS[category];
  if (custom.length && !adjustment) {
    const missing=custom.filter(key=>!candidates.some(move=>move.primary.includes(key)));
    if(missing.length) return {error:"Bu şəraitdə əsas əzələ kimi işlədən uyğun hərəkət tapılmadı: "+missing.map(key=>FOCUS_CHOICES[key]).join(", ")+". Avadanlığı və ya seçimi dəyiş."};
  }
  const selected=[];
  const generatedRecent=allPlans(state).filter(plan=>plan.origin==="generated").slice(-5);
  const signatures=new Set([...generatedRecent.map(plan=>plan.steps.map(row=>row.exercise).join(",")),...avoid]);
  const score=(move,wanted) => {
    const overlap=move.primary.filter(muscle=>wanted.includes(muscle)).length;
    const secondary=move.secondary.filter(muscle=>wanted.includes(muscle)).length;
    const weekly=move.primary.reduce((sum,muscle)=>sum+history.weekly[muscle],0)/move.primary.length;
    const recent=history.used.find(row=>row.exercise===move.id);
    const specificity=overlap&&["biceps","triceps"].includes(wanted[0])&&(move.primary[0]===wanted[0]||move.family==="arms")?12:0;
    return overlap*20+specificity+secondary*1.5+(move.image?2:0)+(gear.length&&move.gear.length?2:0)+(state.profile.likes.includes(move.id)?3:0)+
      (["Conditioning","Endurance"].includes(category)?move.cardio:0)-Math.min(8,weekly/(tired?23:48))-(recent?3/(recent.age+1):0)+random()*5;
  };
  function pick(wanted, family="", exclude=[]) {
    return candidates.filter(move=>!exclude.includes(move.id)).map(move=>[move,score(move,wanted)+(move.family===family?7:0)])
      .sort((a,b)=>b[1]-a[1])[0]?.[0]??candidates[0];
  }
  if (adjustment) {
    if (replacement&&!source.steps.some(row=>row.exercise===from.id||from.id==="burpee"&&isBurpee(row.exercise))) return {error:"Açıq proqramda "+from.name+" yoxdur."};
    for (const row of source.steps) {
      const existing=EXERCISES[row.exercise];
      const replace=from&&(row.exercise===from.id||from.id==="burpee"&&isBurpee(row.exercise));
      if (!replace&&available(existing)) selected.push(clone(row));
      else {
        const move=(replace&&to)||pick(existing.primary,existing.family,selected.slice(-1).map(item=>item.exercise));
        selected.push({...suggestedStep(move,history,category),segment:row.segment,order:row.order});
      }
    }
  } else {
    const anchor=coach?COACH_PLANS[1]:null;
    const requested=matchMove(text);
    const iterations=format==="Pyramid"?5:format==="Tabata"?4:6;
    for (let attempt=0;attempt<5;attempt++) {
      selected.length=0;
      for (let index=0;index<iterations;index++) {
        const prototype=anchor?EXERCISES[anchor.steps[index].exercise]:null;
        const matched=index===0&&requested&&!replacement&&candidates.includes(requested)?requested:null;
        const family=prototype?.family??"";
        const focusMuscles=!custom.length&&category==="Full Body"&&prototype?prototype.primary:focus[index%focus.length];
        const exclude=selected.map(row=>row.exercise);
        if (isBurpee(selected.at(-1)?.exercise)) exclude.push(...candidates.filter(move=>move.cardio===3).map(move=>move.id));
        let move;
        if (custom.length) {
          const cardio=index===iterations-1?candidates.filter(item=>["cardio","boxing"].includes(item.family)&&item.cardio>=2&&!exclude.includes(item.id)): [];
          const primary=candidates.filter(item=>item.primary.some(key=>focusMuscles.includes(key)));
          const fresh=primary.filter(item=>!exclude.includes(item.id));
          const pool=cardio.length?cardio:fresh.length?fresh:primary;
          move=pool.map(item=>[item,score(item,focusMuscles)]).sort((a,b)=>b[1]-a[1])[0]?.[0]??pick(focusMuscles,family,exclude);
        } else move=matched??pick(focusMuscles,family,exclude);
        const row=suggestedStep(move,history,category);
        if (format==="Strength + Conditioning") row.segment=index<3?"strength":"conditioning";
        if (format==="Tabata") {row.unit="sec";row.perSide=false;row.count=20;}
        selected.push(row);
      }
      if (format==="Pyramid") for (const index of [3,2,1]) selected.push(clone(selected[index]));
      if (!signatures.has(selected.map(row=>row.exercise).join(","))) break;
    }
  }
  for (let i=1;i<selected.length;i++) {
    if (isBurpee(selected[i-1].exercise)&&EXERCISES[selected[i].exercise].cardio===3) {
      if (to?.id===selected[i].exercise) return {error:"Seçilən sıra Burpee-dən dərhal sonra yüksək kardio yükü yaradır. Ardıcıllığı dəyiş."};
      const next=pick(EXERCISES[selected[i].exercise].primary,"",candidates.filter(move=>move.cardio===3).map(move=>move.id));
      selected[i]=suggestedStep(next,history,category);
    }
  }
  if (selected.length>1&&isBurpee(selected.at(-1).exercise)&&EXERCISES[selected[0].exercise].cardio===3) {
    if (to?.id===selected[0].exercise) return {error:"Blokun sonunda Burpee-dən sonra yüksək kardio hərəkəti gəlir. Ardıcıllığı dəyiş."};
    const next=pick(EXERCISES[selected[0].exercise].primary,"",candidates.filter(move=>move.cardio===3).map(move=>move.id));
    selected[0]=suggestedStep(next,history,category);
  }
  if (custom.length && !adjustment && custom.some(key=>!selected.some(row=>EXERCISES[row.exercise].primary.includes(key)))) return {error:"Seçilən əzələ qrupları bu formatda tam əhatə olunmur. Formatı və ya avadanlığı dəyiş."};
  if (villageMode) {
    // This convertible set shares all plates. Keep every loaded movement at one conservative setting.
    const fixedWeight={bar:10,db:5,kb:6,plate:5}[villageMode];
    for (const row of selected) if (EXERCISES[row.exercise].gear.includes(villageMode)) row.weight=fixedWeight;
  }
  const target=integerIn(requestedMinutes??state.profile.duration,15,90,45);
  const warmup=300;
  const cooldown=300;
  const activeSec=target*60-warmup-cooldown;
  const defaults=primaryStyle(format);
  const estimatedSeconds=selected.reduce((sum,row)=>sum+(row.unit==="sec"?row.count:totalReps(row)*2.8)+9,0);
  const baseRest=tired?150:format==="For Time"?0:90;
  const blockCount=integerIn(blocks??(adjustment&&!requestedMinutes?source.blocks:null),1,20,
    format==="EMOM"?Math.max(1,Math.floor(activeSec/(60*selected.length))):format==="Tabata"?Math.max(1,Math.floor(activeSec/(30*selected.length))):
      Math.max(2,Math.min(7,Math.round((activeSec+baseRest)/(estimatedSeconds+baseRest)))));
  const intervalRest=adjustment?source.intervalRest:defaults.intervalRest;
  const work=format==="EMOM"&&!adjustment?integerIn(activeSec/(selected.length*blockCount),30,120,60):adjustment?source.work:defaults.work;
  const timeLimit=format==="AMRAP"?activeSec:format==="For Time"?activeSec:0;
  const notes=[PLACES[location]??"Seçilmiş şərait",gear.length?gear.map(item=>GEAR[item]).join(" · "):"Avadanlıqsız",
    village?(villageMode?"Bütün məşqdə bir quruluş və eyni çəki. Qıfılları və dəstin icazə verilən yükünü yoxla, çəkini imkanına uyğun redaktə et.":"Avadanlıqsız kənd məşqi"):"",
    history.rest<20?"Son məşqdən 20 saat keçməyib":"",tired?"Yük azaldılıb":"",coach?"Məşqçi proqramının blok quruluşu nümunə götürülüb":""].filter(Boolean).join(" · ");
  const plan=safePlan({...source,id:id(),title:custom.length&&!adjustment?custom.map(key=>FOCUS_CHOICES[key]).join(" · "):split!=="full"?SPLITS[split].title:category==="Full Body"?"Bütün bədən məşqi":category,origin:"generated",category,format,target,
    blocks:blockCount,steps:selected,warmup,cooldown,rest:baseRest,work,intervalRest,limit:timeLimit,archive:false,image:selected.map(row=>EXERCISES[row.exercise].image).find(Boolean)??"",
    adaptation:notes,gearContext:gear,placeContext:location,intro:"Qayda əsaslı, orijinal məşq planı.",
    warmupText:"Rahat yeriş, çiyin dövrələri və bu proqramdakı hərəkətlərin çəkisiz, yavaş nümunələri.",cooldownText:"Tempi azaldaraq yeri və nəfəs ritmini rahatlaşdır."});
  return {plan,notes};
}

function energyRange(minutes,kg,intensity) {
  if (!minutes||!kg||!intensity) return null;
  const intensityRanges=[[2,3],[2.8,4.3],[4,6],[5.5,7.8],[7,10]];
  const range=intensityRanges[integerIn(intensity,1,5)-1];
  return range.map(met=>Math.round((met-1)*3.5*kg/200*minutes));
}
function summarizeRecords(records) {
  const progress=new Map();
  let reps=0,duration=0,calorieLow=0,calorieHigh=0,calorieCount=0;
  for (const record of [...records].sort((a,b)=>a.date-b.date)) {
    duration+=record.elapsed;
    const energy=energyRange(record.elapsed/60000,record.weight,record.rating);
    if (energy) {calorieLow+=energy[0];calorieHigh+=energy[1];calorieCount++;}
    for (const row of record.actual??[]) {
      if (row.skipped||!row.count) continue;
      const count=totalReps(row);
      reps+=count;
      const current=progress.get(row.exercise)??{maxWeight:0,maxReps:0,maxSeconds:0,firstWeight:row.weight,lastWeight:0,sets:0,reps:0,implements:row.implements,lastDate:record.date};
      if (row.weight>=current.maxWeight) {current.maxWeight=row.weight;current.implements=row.implements;}
      current.maxReps=Math.max(current.maxReps,count);
      current.maxSeconds=Math.max(current.maxSeconds,row.unit==="sec"?row.count:0);
      current.lastWeight=row.weight;current.sets++;current.reps+=count;current.lastDate=record.date;
      progress.set(row.exercise,current);
    }
  }
  return {duration,reps,progress,calorieLow,calorieHigh,calorieCount,count:records.filter(row=>row.completed!==false).length};
}
