"use strict";

const FORMATS = ["Circuit","Pyramid","AMRAP","EMOM","Tabata","For Time","Superset","Strength + Conditioning","Custom Workout"];
const FORMAT_HINTS = {
  Circuit:"Eyni ardıcıllığı seçilən blok sayı qədər təkrarla.",
  Pyramid:"Hərəkətlərin irəli və geri sırasını sərbəst qur. Bütün sıra bir blokdur.",
  AMRAP:"Vaxt bitənə qədər mümkün qədər çox tam blok icra et.",
  EMOM:"Hər hərəkət seçilmiş intervalın əvvəlində başlayır. Qalan vaxt fasilədir.",
  Tabata:"Hər iş intervalını qısa fasilə izləyir. İş və fasilənin saniyəsini dəyişə bilərsən.",
  "For Time":"Müəyyən edilmiş blokları tamamla. İstəsən vaxt limiti qoy.",
  Superset:"Cüt hərəkətləri ardıcıl icra et. Cütlər arasında seçdiyin fasilə sayılır.",
  "Strength + Conditioning":"Hər blokun güc hissəsi əvvəl, dözümlülük hissəsi sonra gəlir.",
  "Custom Workout":"Ardıcıllığı, çəkiləri, həcmi və fasilələri özün təyin et."
};
const CATEGORIES = ["Evdə məşqlər","Avadanlıqsız məşqlər","Full Body","Upper Body","Lower Body","Strength","Endurance","Conditioning"];
const SOURCETYPES = {saved:"Saxlanmış proqram",coach:"Şəxsi məşqçimin proqramları",own:"Mənim yaratdığım proqramlar",generated:"Qayda əsaslı generator",ai:"AI tərəfindən yaradılmış proqramlar",external:"Məşhur məşqçilər və rəsmi mənbələr"};
const SPLITS = {
  full:{title:"Full Body",muscles:null},
  custom:{title:"Öz bölgünü seç",muscles:null},
  legs:{title:"Çiyin · Ayaq · Triseps",muscles:[["shoulders"],["quads"],["triceps"],["glutes","hamstrings"],["shoulders"],["triceps"]]},
  chest:{title:"Sinə · Qarın · Biseps",muscles:[["chest"],["core"],["biceps"],["chest"],["core"],["biceps"]]},
  back:{title:"Kürək · Ayaq · Biseps və triseps",muscles:[["back"],["quads"],["biceps"],["glutes","hamstrings"],["back"],["triceps"]]}
};
const FOCUS_CHOICES = {chest:"Sinə",back:"Kürək",shoulders:"Çiyin",quads:"Ayaq",biceps:"Biseps",triceps:"Triseps",core:"Qarın",glutes:"Omba",hamstrings:"Arxa bud",calves:"Baldır"};
const GEAR_PRESETS = {none:[],basic:["bar","db","kb"],village:["bar","db","kb","plate"],full:Object.keys(GEAR)};
const GEAR_MODES = {none:"Avadanlıqsız ev məşqi",basic:"Ştanq · Qantel · Girya",village:"Kənddə məşq · 5-i 1-də dəst",full:"Tam təchizatlı zal"};
const CURRENT_KEY = "mesq-defteri-v2";
const LEGACY_KEY = "mesq-defteri-v1";
const clone = value => structuredClone(value);
const id = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
const numberIn = (value,min,max,fallback=min) => Number.isFinite(Number(value)) && value!=="" && value!==null ? Math.min(max,Math.max(min,Number(value))) : fallback;
const integerIn = (value,min,max,fallback=min) => Math.round(numberIn(value,min,max,fallback));
const todayKey = (ms=Date.now()) => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit"}).format(ms);
const step = (exercise,count,weight=0,more={}) => ({exercise,count,weight,unit:"rep",perSide:false,implements:1,group:"",segment:"",...more});

function legacyStep(move, setting = move) {
  const item = setting.alternate === true && move.alternate ? move.alternate : move;
  return step(item.image,setting.count,item.bodyweight ? 0 : setting.weight,{
    unit:move.unit==="saniyə"?"sec":move.unit==="cüt"?"pair":"rep",perSide:!!move.pair,
    implements:item.implements ?? move.implements ?? 1,group:move.group ?? "",order:move.order,
    tip:item.tip,variants:move.variants ?? null,alternate:item===move?move.alternate?.image:move.image
  });
}

const BASE_PLANS = PLANS.map(plan => ({
  id:plan.id,title:plan.title,origin:"saved",format:"Circuit",blocks:plan.rounds,warmup:plan.warmup,
  rest:plan.rest,cooldown:plan.cooldown||0,steps:plan.moves.map(move=>legacyStep(move)),
  image:plan.id==="butun-beden"?"hero":EXERCISES[plan.image].image,intro:plan.intro,
  warmupText:plan.warmupText,cooldownText:plan.cooldownText ?? "",category:"Full Body",
  target:45,limit:0,work:60,intervalRest:10
}));

const COACH_PLANS = [
  {
    id:"coach-six",title:"Məşqçi proqramı · 6 blok",origin:"coach",format:"Circuit",blocks:6,category:"Full Body",image:"coach-1",
    steps:[step("air-squat",20),step("pushup",20),step("plate-front",20,10,{group:"disk"}),step("plate-press",20,10,{group:"disk"}),step("curl-bar",20,20),step("toe-touch",20)],
    intro:"Plate Front Raise-dən dərhal sonra eyni disklə Plate Shoulder Press et."
  },
  {
    id:"coach-pyramid",title:"Məşqçi proqramı · 4 piramida",origin:"coach",format:"Pyramid",blocks:4,category:"Strength",image:"coach-5",
    steps:[step("burpee",10),step("situp",15),step("plate-around",10,20,{perSide:true}),step("curl-bar",15,25),step("pushup",15),step("curl-bar",15,25),step("plate-around",10,20,{perSide:true}),step("situp",15)],
    archive:true,intro:"22 dekabr 2026 · Plate Around Head texnikasını məşqçi ilə təsdiqlə."
  },
  {
    id:"own-dec26",title:"Şəxsi proqram · 26 dekabr 2026",origin:"own",format:"Pyramid",blocks:4,category:"Full Body",image:"coach-10",
    steps:[step("burpee",10),step("reverse-lunge",6,0,{perSide:true}),step("press-bar",12,20),step("curl-bar",12,20),step("renegade",5,8,{perSide:true,implements:2}),step("bicycle",30),step("renegade",5,8,{perSide:true,implements:2}),step("curl-bar",12,20),step("press-bar",12,20),step("reverse-lunge",6,0,{perSide:true})],
    intro:"Dörd blok · Blokun sonunda Reverse Lunge ilə tamamla."
  }
].map(plan=>({warmup:300,rest:120,cooldown:0,target:45,limit:0,work:60,intervalRest:10,...plan}));

const HOME_PLANS = [
  ["home-full","Full Body","Full Body",["air-squat","prone-pull","pushup","glute-bridge","bird","step-jack"],"coach-1"],
  ["home-legs","Çiyin · Ayaq · Triseps","Lower Body",["pike","reverse-lunge","sphinx","glute-bridge","plank-reach","diamond"],"mobil-7"],
  ["home-chest","Sinə · Qarın · Biseps","Upper Body",["pushup","dead-bug","self-curl","wide-push","bicycle","self-curl"],"coach-2"],
  ["home-back","Kürək · Ayaq · Biseps və triseps","Full Body",["prone-pull","air-squat","self-curl","reverse-lunge","bird","sphinx"],"home-extra-2"]
].map(([id,title,category,moves,image])=>({id,title,category,origin:"saved",format:"Circuit",blocks:5,warmup:300,rest:120,cooldown:300,
  target:45,limit:0,work:60,intervalRest:10,image,intro:"Evdə avadanlıqsız · ehtiyacına uyğun təkrarları dəyiş.",
  steps:moves.map(move=>step(move,move==="air-squat"?18:move==="step-jack"?28:move==="bicycle"?20:move==="pushup"?12:move==="wide-push"?10:8,0,
    {perSide:["reverse-lunge","bird","self-curl","dead-bug","plank-reach"].includes(move)}))
}));
const DEFAULT_PROFILE = {
  height:175,weight:100,weekly:3,duration:45,level:"Orta",focus:"Tədricən çəki itkisi, əzələ gücü və dözümlülük",
  fatigue:2,likes:[],dislikes:["burpee","burpee-push"],sound:true,keepAwake:true,weightLog:[]
};

function emptyState() {
  return {version:2,selected:BASE_PLANS[0].id,plans:{},history:[],active:null,profile:clone(DEFAULT_PROFILE),
    equipment:{gym:clone(GEAR_PRESETS.full),home:[],region:clone(GEAR_PRESETS.basic),village:clone(GEAR_PRESETS.village),outside:[]},place:"home",revision:0};
}
function allPlans(state) {
  return [...new Map([...BASE_PLANS,...COACH_PLANS,...HOME_PLANS,...Object.values(state.plans)].map(plan=>[plan.id,plan])).values()];
}
function findPlan(state,planId=state.selected) {
  return state.plans[planId] ?? BASE_PLANS.find(plan=>plan.id===planId) ?? COACH_PLANS.find(plan=>plan.id===planId) ?? HOME_PLANS.find(plan=>plan.id===planId) ?? BASE_PLANS[0];
}
function totalReps(entry) {
  return entry.unit==="sec" ? 0 : entry.count * (entry.perSide || entry.unit==="pair" ? 2:1);
}
function formatCount(entry) {
  if (entry.unit==="sec") return entry.count+" san.";
  if (entry.unit==="pair") return entry.count+" cüt · "+totalReps(entry)+" zərbə";
  if (entry.perSide) return entry.count+" + "+entry.count+" təkrar";
  return entry.count+" təkrar";
}
function formatWeight(entry) {
  return entry.weight ? (entry.implements===2?"2 × ":"")+String(entry.weight).replace(".",",")+" kq":"Çəkisiz";
}
function exerciseGear(steps) {
  return [...new Set(steps.flatMap(item=>EXERCISES[item.exercise]?.gear ?? []))];
}
function primaryStyle(format) {
  return format==="Tabata" ? {work:20,intervalRest:10} : {work:60,intervalRest:10};
}
function safeStep(raw) {
  const exercise = EXERCISES[raw?.exercise];
  if (!exercise) return null;
  return step(exercise.id,integerIn(raw.count,1,999),exercise.gear.length?numberIn(raw.weight,0,300):0,{
    unit:["rep","sec","pair"].includes(raw.unit)?raw.unit:"rep",perSide:raw.unit!=="sec"&&!!raw.perSide,
    implements:raw.implements===2?2:1,group:String(raw.group??"").slice(0,24),segment:raw.segment==="conditioning"?"conditioning":raw.segment==="strength"?"strength":"",
    order:String(raw.order??"").slice(0,5),tip:String(raw.tip??"").slice(0,500),
    alternate:EXERCISES[raw.alternate]?raw.alternate:"",
    variants:Array.isArray(raw.variants)?raw.variants.slice(0,3).map(row=>[numberIn(row?.[0],0,300),integerIn(row?.[1],1,999),String(row?.[2]??"").slice(0,100)]):null
  });
}
function safePlan(raw) {
  if (!raw || typeof raw.id!=="string" || !/^[a-z0-9-]{1,75}$/i.test(raw.id) || !Array.isArray(raw.steps)) return null;
  const steps = raw.steps.slice(0,36).map(safeStep).filter(Boolean);
  if (!steps.length || !String(raw.title??"").trim()) return null;
  const format=FORMATS.includes(raw.format)?raw.format:"Custom Workout";
  if (format==="Strength + Conditioning") steps.sort((a,b)=>Number(a.segment==="conditioning")-Number(b.segment==="conditioning"));
  return {id:raw.id,title:String(raw.title).slice(0,100),steps,format,blocks:integerIn(raw.blocks,1,30,4),
    warmup:integerIn(raw.warmup,0,900,300),rest:integerIn(raw.rest,0,900,120),cooldown:integerIn(raw.cooldown,0,900),
    target:integerIn(raw.target,5,180,45),limit:integerIn(raw.limit,0,7200),
    work:integerIn(raw.work,5,180,primaryStyle(format).work),intervalRest:integerIn(raw.intervalRest,0,120,10),
    origin:["saved","own","coach","generated","ai"].includes(raw.origin)?raw.origin:"own",
    category:CATEGORIES.includes(raw.category)?raw.category:"Full Body",archive:!!raw.archive,
    image:/^[a-z0-9-]{1,40}$/.test(raw.image??"")?raw.image:"",
    intro:String(raw.intro??"").slice(0,350),warmupText:String(raw.warmupText??"").slice(0,800),cooldownText:String(raw.cooldownText??"").slice(0,800),
    model:raw.origin==="ai"?String(raw.model??"").slice(0,65):"",adaptation:String(raw.adaptation??"").slice(0,350),
    gearContext:Array.isArray(raw.gearContext)?Object.keys(GEAR).filter(gear=>raw.gearContext.includes(gear)):null,
    placeContext:Object.hasOwn(PLACES,raw.placeContext)?raw.placeContext:""
  };
}

function legacyState(saved) {
  const result=emptyState();
  if (!saved || typeof saved!=="object") return result;
  if (BASE_PLANS.some(plan=>plan.id===saved.selected)) result.selected=saved.selected;
  const adjusted=(planId,settings) => {
    const original=PLANS.find(plan=>plan.id===planId);
    const base=BASE_PLANS.find(plan=>plan.id===planId);
    if (!original || !base) return null;
    return {...clone(base),steps:original.moves.map((move,i)=>legacyStep(move,settings?.[i]??move))};
  };
  for (const planId of Object.keys(saved.custom??{})) {
    const plan=adjusted(planId,saved.custom[planId]);
    if (plan) result.plans[plan.id]=plan;
  }
  result.history=(Array.isArray(saved.history)?saved.history:[]).flatMap(record=>{
    const plan=adjusted(record.planId,record.settings);
    return plan ? [{id:String(record.id),date:record.date,plan,elapsed:record.elapsed,blocks:record.rounds,
      actual:null,note:String(record.note??""),rating:null,fatigue:null,weight:null,legacy:true}] : [];
  });
  if (saved.active) {
    const prior=saved.active;
    const plan=adjusted(prior.planId,prior.settings);
    if (plan) {
      const run=createRun(plan,Date.now());
      const elapsed=prior.elapsed+prior.phaseSpent+(prior.runningSince===null?0:Math.max(0,Date.now()-prior.runningSince));
      run.elapsed=Math.max(0,elapsed);
      run.worked=0;
      run.blocks=prior.roundsDone;
      run.phase=prior.phase==="round"?"work":prior.phase;
      run.phaseElapsed=Math.max(0,prior.phaseSpent);
      run.runningSince=prior.runningSince===null||run.phase==="complete"?null:Date.now();
      run.importedBlocks=prior.roundsDone;
      result.active=run;
    }
  }
  return result;
}

function readState() {
  try {
    const current=JSON.parse(localStorage.getItem(CURRENT_KEY));
    if (current?.version===2 && current.plans && Array.isArray(current.history)) {
      current.equipment={...emptyState().equipment,...current.equipment};
      return current;
    }
    return legacyState(JSON.parse(localStorage.getItem(LEGACY_KEY)));
  } catch {return emptyState();}
}
function normalizeBackup(raw) {
  const source=raw?.data??raw;
  if (source?.version!==2) {
    if (source && Array.isArray(source.history)&&source.custom) return legacyState(source);
    throw Error("Bu fayl Məşq dəftərinin ehtiyat nüsxəsi deyil.");
  }
  if (!source.plans || !Array.isArray(source.history)) throw Error("Ehtiyat nüsxənin quruluşu uyğun gəlmir.");
  const clean=emptyState();
  for (const value of Object.values(source.plans).slice(0,600)) {
    const plan=safePlan(value);
    if (plan) Object.defineProperty(clean.plans,plan.id,{value:plan,enumerable:true,writable:true,configurable:true});
  }
  clean.history=source.history.slice(0,2500).flatMap(record=>{
    const plan=safePlan(record.plan);
    const date=numberIn(record.date,0,Date.now()+86400000,-1);
    if (!plan || date<0) return [];
    const actual=Array.isArray(record.actual)?record.actual.slice(0,20000).flatMap(row=>{
      const item=safeStep(row);
      return item?[{...item,count:integerIn(row.count,0,999,0),block:integerIn(row.block,1,500),index:integerIn(row.index,0,35),skipped:!!row.skipped,duration:integerIn(row.duration,0,7200)}]:[];
    }):null;
    return [{id:String(record.id??id()).slice(0,100),date,plan,performedPlan:safePlan(record.performedPlan)??plan,actual,elapsed:numberIn(record.elapsed,0,1e9),
      blocks:integerIn(record.blocks,0,500),note:String(record.note??"").slice(0,500),
      rating:record.rating==null?null:integerIn(record.rating,1,5),fatigue:record.fatigue==null?null:integerIn(record.fatigue,1,5),
      weight:record.weight==null?null:numberIn(record.weight,20,400),legacy:!!record.legacy,completed:record.completed!==false}];
  });
  for (const key of Object.keys(PLACES)) if (key!=="village" || Array.isArray(source.equipment?.[key])) clean.equipment[key]=Object.keys(GEAR).filter(gear=>source.equipment?.[key]?.includes(gear));
  clean.place=Object.hasOwn(PLACES,source.place)?source.place:"home";
  clean.selected=allPlans(clean).some(plan=>plan.id===source.selected)?source.selected:BASE_PLANS[0].id;
  const p=source.profile??{};
  clean.profile={...clean.profile,height:integerIn(p.height,80,250,175),weight:numberIn(p.weight,20,400,100),weekly:integerIn(p.weekly,1,7,3),
    duration:integerIn(p.duration,15,120,45),level:["Başlanğıc","Orta","İrəli"].includes(p.level)?p.level:"Orta",
    focus:String(p.focus??DEFAULT_PROFILE.focus).slice(0,200),fatigue:integerIn(p.fatigue,1,5,2),
    likes:Array.isArray(p.likes)?p.likes.filter(move=>Object.hasOwn(EXERCISES,move)):[],dislikes:Array.isArray(p.dislikes)?p.dislikes.filter(move=>Object.hasOwn(EXERCISES,move)):[],
    sound:p.sound!==false,keepAwake:p.keepAwake!==false,
    weightLog:Array.isArray(p.weightLog)?p.weightLog.slice(0,1000).filter(row=>/^\d{4}-\d{2}-\d{2}$/.test(row.date??"")&&Number(row.weight)>=20&&Number(row.weight)<=400).map(row=>({date:row.date,weight:Number(row.weight)})):[]};
  const backupRun=source.active;
  const activePlan=safePlan(backupRun?.plan);
  if (activePlan && ["warmup","work","rest","station-rest","cooldown","complete"].includes(backupRun.phase)) {
    const active=createRun(activePlan,Date.now());
    Object.assign(active,{original:safePlan(backupRun.original)??clone(activePlan),pendingAdvance:!!backupRun.pendingAdvance,phase:backupRun.phase,blocks:integerIn(backupRun.blocks,0,500),index:integerIn(backupRun.index,0,activePlan.steps.length-1),
      elapsed:numberIn(backupRun.elapsed,0,1e9),worked:numberIn(backupRun.worked,0,1e9),phaseElapsed:numberIn(backupRun.phaseElapsed,0,1e9),restFor:numberIn(backupRun.restFor,0,1e7),
      runningSince:null,endedAt:backupRun.endedAt?numberIn(backupRun.endedAt,0,Date.now()):null,
      reason:backupRun.reason==="Vaxt limiti bitdi"?"Vaxt limiti bitdi":"",
      actual:Array.isArray(backupRun.actual)?backupRun.actual.slice(0,20000).flatMap(row=>{
        const item=safeStep(row);
        return item?[{...item,count:integerIn(row.count,0,999,0),block:integerIn(row.block,1,500),index:integerIn(row.index,0,35),skipped:!!row.skipped,duration:integerIn(row.duration,0,7200)}]:[];
      }):[],importedBlocks:integerIn(backupRun.importedBlocks,0,500)
    });
    clean.active=active;
  }
  return clean;
}

function createRun(plan,now) {
  return {plan:clone(plan),original:clone(plan),id:id(),startedAt:now,runningSince:now,elapsed:0,worked:0,phaseElapsed:0,
    phase:plan.warmup?"warmup":"work",restFor:0,blocks:0,index:0,actual:[],endedAt:null,reason:""};
}
function liveDelta(run,now) {
  return run.runningSince===null ? 0 : Math.max(0,now-run.runningSince);
}
const activeClockPhases = ["work","rest","station-rest"];
const wallTime = (run,now)=>run.elapsed+liveDelta(run,now);
const workTime = (run,now)=>run.worked+(activeClockPhases.includes(run.phase)?liveDelta(run,now):0);
const stageTime = (run,now)=>run.phaseElapsed+liveDelta(run,now);
function collectTime(run,now) {
  const delta=liveDelta(run,now);
  run.elapsed+=delta;
  if (activeClockPhases.includes(run.phase)) run.worked+=delta;
  run.phaseElapsed+=delta;
  if (run.runningSince!==null) run.runningSince=now;
}
function changePhase(run,phase,now,restFor=0) {
  collectTime(run,now);
  run.phase=phase;
  run.phaseElapsed=0;
  run.restFor=restFor;
  if (phase==="complete") {
    run.runningSince=null;
    run.endedAt=now;
  }
}
function limitMs(plan) {
  if (plan.format==="AMRAP") return (plan.limit||plan.target*60)*1000;
  return plan.limit*1000;
}
function stageLength(run) {
  const plan=run.plan;
  if (run.phase==="warmup") return plan.warmup*1000;
  if (run.phase==="cooldown") return plan.cooldown*1000;
  if (run.phase==="rest"||run.phase==="station-rest") return run.restFor;
  if (run.phase==="work"&&["EMOM","Tabata"].includes(plan.format)) return plan.work*1000;
  return 0;
}
function conclude(run,now,reason="") {
  run.reason=reason;
  changePhase(run,run.plan.cooldown?"cooldown":"complete",now);
}
function advanceIndex(run,now) {
  const next=run.index+1;
  const plan=run.plan;
  if (next>=plan.steps.length) {
    run.blocks++;
    run.index=0;
    if (plan.format!=="AMRAP"&&run.blocks>=plan.blocks) {
      conclude(run,now);
      return;
    }
    const rest=["Tabata","EMOM"].includes(plan.format)?(plan.format==="Tabata"?plan.intervalRest:0):plan.rest;
    changePhase(run,rest?"rest":"work",now,rest*1000);
    return;
  }
  run.index=next;
  const crossing=plan.format==="Strength + Conditioning"&&plan.steps[next-1].segment!=="conditioning"&&plan.steps[next].segment==="conditioning";
  const paired=plan.format==="Superset"&&next%2===0;
  const delay=plan.format==="Tabata"?plan.intervalRest:crossing||paired?plan.rest:0;
  changePhase(run,delay?"station-rest":"work",now,delay*1000);
}
function pushActual(run,entry,count,now,skip=false) {
  run.actual.push({...entry,count,block:run.blocks+1,index:run.index,skipped:skip,duration:Math.floor(stageTime(run,now)/1000)});
}
function recordStep(run,entry,count,now,skip=false) {
  if (run.phase!=="work" || run.runningSince===null) return false;
  pushActual(run,entry,count,now,skip);
  if (["EMOM","Tabata"].includes(run.plan.format)) {
    const rest=stageLength(run)-stageTime(run,now);
    if (rest>0) {
      changePhase(run,"station-rest",now,rest);
      run.pendingAdvance=true;
      return true;
    }
  }
  advanceIndex(run,now);
  return true;
}
function recordBlock(run,now) {
  if (run.phase!=="work"||run.runningSince===null||["EMOM","Tabata"].includes(run.plan.format)) return false;
  const remaining=run.plan.steps.slice(run.index);
  for (const item of remaining) {
    pushActual(run,item,item.count,now);
    run.index++;
  }
  run.index=run.plan.steps.length-1;
  advanceIndex(run,now);
  return true;
}
function advanceDue(run,now) {
  let changed=false;
  for (let check=0;check<12000&&run.runningSince!==null;check++) {
    const length=stageLength(run);
    const cap=activeClockPhases.includes(run.phase)?limitMs(run.plan):0;
    const toStage=length?length-stageTime(run,now):Infinity;
    const toCap=cap?cap-workTime(run,now):Infinity;
    const due=Math.min(toStage,toCap);
    if (due>0) break;
    changed=true;
    const at=now+due;
    if (toCap<toStage || toCap===toStage&&run.phase!=="work") {
      conclude(run,at,"Vaxt limiti bitdi");
      continue;
    }
    if (run.phase==="cooldown") changePhase(run,"complete",at);
    else if (run.phase==="work") {
      const entry=run.plan.steps[run.index];
      pushActual(run,entry,0,at,true);
      advanceIndex(run,at);
    } else if (run.pendingAdvance) {
      run.pendingAdvance=false;
      advanceIndex(run,at);
    } else changePhase(run,"work",at);
  }
  return changed;
}
function togglePause(run,now) {
  if (run.runningSince===null) run.runningSince=now;
  else {
    collectTime(run,now);
    run.runningSince=null;
  }
}

function isBurpee(exercise) {return String(exercise??"").includes("burpee");}
function unsafeSequence(plan) {
  return plan.steps.some((row,index)=>{
    const previous=plan.steps[index-1]??((plan.blocks>1||plan.format==="AMRAP")?plan.steps.at(-1):null);
    return isBurpee(previous?.exercise)&&EXERCISES[row.exercise].cardio===3;
  });
}
