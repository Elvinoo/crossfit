"use strict";

const app = document.querySelector("#app");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");
const state = readState();
const ui = {
  libraryFilter:"all",onlyGear:false,exerciseSearch:"",exerciseGear:"",muscle:"",
  split:"full",focusMuscles:[],prompt:"",generatorPlace:state.place,generatorGear:"",generated:null,generatorFeedback:"",
  calendarMode:"week",calendarOffset:0,offlineStatus:"Oflayn rejim yoxlanılır."
};
let toastTimeout;
let dialogOpener;
let editing = null;
let wakeLock = null;
let tone = null;
let deferredInstall = null;
let lastMovementCue = "";
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit", hourCycle:"h23", timeZone:"Asia/Baku"
});
const months = ["yanvar","fevral","mart","aprel","may","iyun","iyul","avqust","sentyabr","oktyabr","noyabr","dekabr"];

function dateText(date) {
  const {day,month,year,hour,minute} = Object.fromEntries(
    timeFormatter.formatToParts(date).map(({type,value}) => [type,value])
  );
  return Number(day) + " " + months[Number(month) - 1] + " " + year + ", " + hour + ":" + minute;
}

function announce(message) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 3500);
}

function persist() {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(state));
    return true;
  } catch {
    announce("Brauzer məlumatı saxlaya bilmədi. Dəyişikliklər bu açıq səhifədə qalır.");
    return false;
  }
}

function icon(name) {
  return '<svg aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
}

function h(text) {
  return String(text ?? "").replace(/[&<>"']/g, (char) => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}

function timeText(ms, countdown = false) {
  const seconds = Math.max(0, countdown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return String(minutes).padStart(2,"0") + ":" + String(seconds % 60).padStart(2,"0");
}

const routes = {
  ana:showHome,mesq:workout,proqramlar:()=>libraryView(),mesqci:()=>libraryView(true),ai:generatorView,
  hereketler:exerciseView,tarixce:historyView,statistika:statsView,avadanliq:equipmentView,parametrler:settingsView
};
function titleText(plan) {return plan.title.replace(/\s+/g," ");}
function getRoute() {
  const name=location.hash.slice(1);
  return Object.hasOwn(routes,name)?name:"ana";
}
function navigate(view) {
  if (getRoute()===view) render();
  else location.hash=view;
  window.scrollTo(0,0);
}
function choosePlan(id) {
  if (!allPlans(state).some(plan=>plan.id===id)) return;
  state.selected=id;
  persist();
  navigate("mesq");
}
function render() {
  const view=getRoute();
  document.querySelectorAll("nav [data-view]").forEach(link=>{
    if (link.dataset.view===view) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  app.innerHTML=routes[view]();
  updateClock();
}
function showDialog(title,body,{wide=false}={}) {
  if (!dialog.open) dialogOpener=document.activeElement;
  dialog.classList.toggle("wide",wide);
  dialog.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+h(title)+'</h2><button type="button" class="icon-button" data-action="close" aria-label="Bağla">'+icon("x")+'</button></div><div class="dialog-body">'+body+'</div>';
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener("close",()=>{
  if (dialog.open) return;
  editing=null;
  if (dialogOpener?.isConnected) dialogOpener.focus();
});
function allowSound() {
  if (!state.profile.sound) return;
  const Audio=window.AudioContext??window.webkitAudioContext;
  if (!Audio) return;
  try {tone??=new Audio();tone.resume().catch(()=>{});} catch {}
}
function beep(high=false) {
  if (!tone||tone.state!=="running"||!state.profile.sound) return;
  const oscillator=tone.createOscillator();
  const amplitude=tone.createGain();
  const now=tone.currentTime;
  oscillator.type="sine";
  oscillator.frequency.setValueAtTime(high?920:640,now);
  amplitude.gain.setValueAtTime(.001,now);
  amplitude.gain.exponentialRampToValueAtTime(.095,now+.026);
  amplitude.gain.exponentialRampToValueAtTime(.001,now+.24);
  oscillator.connect(amplitude).connect(tone.destination);
  oscillator.start(now);oscillator.stop(now+.25);
}
async function updateWake() {
  const desired=state.active?.runningSince!=null&&state.profile.keepAwake&&document.visibilityState==="visible";
  if (!desired) {
    if (wakeLock) {await wakeLock.release().catch(()=>{});wakeLock=null;}
    return;
  }
  if (!wakeLock&&navigator.wakeLock?.request) {
    try {
      const acquired=await navigator.wakeLock.request("screen");
      wakeLock=acquired;
      acquired.addEventListener("release",()=>{if (wakeLock===acquired) wakeLock=null;});
    } catch {}
  }
}
function updateClock(now=Date.now()) {
  const run=state.active;
  const clock=document.querySelector("#active-clock");
  if (!run||!clock) return;
  const length=stageLength(run);
  const cap=limitMs(run.plan);
  const entry=run.plan.steps[run.index];
  const movementTimer=run.phase==="work"&&entry.unit==="sec"&&!length;
  clock.textContent=length?timeText(length-stageTime(run,now),true):timeText(wallTime(run,now));
  document.querySelector("#active-caption").textContent=length?"Mərhələnin qalan vaxtı":"Ümumi məşq vaxtı";
  document.querySelector("#active-total").textContent=length?"Ümumi · "+timeText(wallTime(run,now)):
    movementTimer?"Hərəkət · "+timeText(entry.count*1000-stageTime(run,now),true):"";
  const cue=run.id+"-"+run.blocks+"-"+run.index;
  if (movementTimer&&lastMovementCue!==cue&&stageTime(run,now)>=entry.count*1000) {
    lastMovementCue=cue;
    beep();
  }
  const limit=document.querySelector("#active-limit");
  if (cap&&limit) limit.textContent="Vaxt limiti · "+timeText(cap-workTime(run,now),true);
}
function tick(now=Date.now()) {
  const run=state.active;
  if (run&&advanceDue(run,now)) {
    beep(run.phase==="complete");
    persist();
    refreshWorkout();
    updateWake();
  }
  updateClock(now);
}
function refreshWorkout() {
  if (getRoute()!=="mesq") return;
  const current=document.activeElement?.dataset.action;
  render();
  if (current&&!dialog.open) app.querySelector('[data-action="'+CSS.escape(current)+'"]')?.focus({preventScroll:true});
}
function markRun(callback) {
  const run=state.active;
  if (!run) return;
  const now=Date.now();
  advanceDue(run,now);
  callback(run,now);
  if (run.phase==="complete") beep(true);
  persist();
  refreshWorkout();
  updateWake();
}
function startWorkout(planId) {
  if (state.active) return navigate("mesq");
  const plan=findPlan(state,planId);
  if (plan.archive) return openEditor(plan,true);
  if (unsafeSequence(plan)) {
    announce("Burpee-dən dərhal sonrakı yüksək kardio hərəkətini dəyiş.");
    return openEditor(plan);
  }
  allowSound();
  state.selected=plan.id;
  state.active=createRun(plan,Date.now());
  persist();
  navigate("mesq");
  updateWake();
}
function finish() {
  const run=state.active;
  const before=run.phase==="complete";
  const count=run.actual.reduce((sum,row)=>sum+(row.skipped?0:totalReps(row)),0);
  showDialog("Məşq nəticəsini saxla",'<p class="muted">'+run.blocks+' blok · '+count+' faktiki təkrar · '+timeText(wallTime(run,Date.now()))+'</p>'+
    (!before?'<p class="notice">Bu məşq yarımçıq nəticə kimi saxlanacaq.</p>':"")+
    '<form id="finish-form" class="stack"><div class="input-grid"><label>İntensivlik<select name="rating" required>'+scaleOptions(3)+
    '</select></label><label>Məşqdən sonrakı yorğunluq<select name="fatigue" required>'+scaleOptions(3)+'</select></label></div>'+
    '<label>Qeyd (istəyə bağlı)<textarea name="note" maxlength="500" rows="3"></textarea></label>'+
    '<div class="form-actions">'+act("Geri qayıt","close","","ghost")+'<button type="submit" class="button primary">Nəticəni saxla</button></div></form>');
}
function completeRecord(fields) {
  const run=state.active;
  if (!run) return;
  const now=Date.now();
  advanceDue(run,now);
  state.history.unshift({id:run.id,date:now,plan:clone(run.original??run.plan),performedPlan:clone(run.plan),actual:clone(run.actual),blocks:run.blocks,
    elapsed:wallTime(run,now),note:String(fields.get("note")??"").trim(),rating:Number(fields.get("rating")),
    fatigue:Number(fields.get("fatigue")),weight:state.profile.weight,completed:run.phase==="complete"&&
      (run.plan.format==="AMRAP"||run.blocks>=run.plan.blocks)&&
      (run.importedBlocks>0||run.actual.some(row=>!row.skipped&&row.count>0)),legacy:!!run.importedBlocks});
  state.active=null;
  const saved=persist();
  dialog.close();
  navigate("tarixce");
  updateWake();
  if (saved) announce("Məşq nəticəsi saxlanıldı.");
}
function exerciseOptions(selected,filter=()=>true) {
  return [...exerciseEntries].sort((a,b)=>a.name.localeCompare(b.name))
    .filter(move=>move.id===selected||filter(move)).map(move=>option(move.id,move.name,move.id===selected)).join("");
}
function draftRow(row,index) {
  return '<div class="edit-row" '+data("index",index)+'><div class="sequence"><span>'+h(row.order||String(index+1))+'</span>'+
    act("Yuxarı","step-up",data("index",index),"ghost")+act("Aşağı","step-down",data("index",index),"ghost")+
    act("Sil","step-remove",data("index",index),"ghost")+'</div><div class="edit-fields">'+
    '<label>Hərəkət<select name="exercise-'+index+'">'+exerciseOptions(row.exercise)+'</select></label>'+
    '<label>Say<input name="count-'+index+'" type="number" inputmode="numeric" min="1" max="999" value="'+row.count+'" required></label>'+
    '<label>Ölçü<select name="measure-'+index+'">'+[["rep","Təkrar"],["side","Hər tərəfə"],["sec","Saniyə"],["pair","Cüt"]].map(([key,name])=>option(key,name,(row.perSide?"side":row.unit)===key)).join("")+'</select></label>'+
    '<label>Çəki (kq)<input name="weight-'+index+'" type="number" inputmode="decimal" min="0" max="300" step="0.25" value="'+row.weight+'"></label>'+
    '<label class="second-field">Alət sayı<select name="implements-'+index+'">'+option(1,"1",row.implements!==2)+option(2,"2 · hər əldə",row.implements===2)+'</select></label>'+
    (editing.format==="Strength + Conditioning"?'<label class="second-field">Hissə<select name="segment-'+index+'">'+option("strength","Güc",row.segment!=="conditioning")+option("conditioning","Dözümlülük",row.segment==="conditioning")+'</select></label>':"")+
    '</div></div>';
}
function openEditor(plan=null,archiveCopy=false) {
  editing=plan?clone(plan):{
    id:id(),title:"",origin:"own",format:"Circuit",category:"Full Body",blocks:4,warmup:300,rest:120,cooldown:0,target:45,
    work:60,intervalRest:10,limit:0,steps:[step("air-squat",12)],image:"hero",archive:false
  };
  if (archiveCopy) {
    editing.id=id();editing.origin="own";editing.archive=false;editing.title=titleText(plan)+" · yeni nüsxə";
    editing.steps=editing.steps.map(row=>row.exercise==="plate-around"?step("shoulder-db",10,0):row);
    editing.intro="Arxivdən uyğunlaşdırılıb. Dəqiq texnikası təsdiqlənməyən Plate Around Head nüsxədə Dumbbell Shoulder Press ilə əvəz edilib.";
  }
  renderEditor();
}
function numericField(label,name,value,min,max,increment=1) {
  return '<label>'+h(label)+'<input name="'+name+'" type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+increment+'" value="'+value+'" required></label>';
}
function renderEditor({focus="none"}={}) {
  const p=editing;
  const timed=["EMOM","Tabata"].includes(p.format);
  showDialog("Proqram redaktoru",'<form id="plan-form" class="stack"><label>Proqramın adı<input name="title" maxlength="100" value="'+h(titleText(p))+'" required></label>'+
    '<div class="input-grid"><label>Format<select name="format" data-change="edit-format">'+FORMATS.map(name=>option(name,name,p.format===name)).join("")+'</select></label>'+
    '<label>Kateqoriya<select name="category">'+CATEGORIES.map(name=>option(name,name,p.category===name)).join("")+'</select></label></div>'+
    '<p class="muted">'+h(FORMAT_HINTS[p.format])+'</p>'+
    (p.archive?'<p class="notice">Bu qeydi redaktə edə bilərsən. Məşq etmək üçün ayrıca təhlükəsiz nüsxə aç.</p>':"")+
    '<div class="input-grid editor-numbers">'+numericField(p.format==="AMRAP"?"Nümayiş olunan bloklar":"Blok sayı","blocks",p.blocks,1,30)+
    numericField("İsinmə (san.)","warmup",p.warmup,0,900)+numericField("Fasilə (san.)","rest",p.rest,0,900)+numericField("Soyuma (san.)","cooldown",p.cooldown,0,900)+
    numericField("Hədəf müddət (dəq.)","target",p.target,5,180)+numericField("Vaxt limiti (san.)","limit",p.limit,0,7200)+
    (timed?numericField("İş intervalı (san.)","work",p.work,5,180):"")+(p.format==="Tabata"?numericField("Tabata fasiləsi (san.)","intervalRest",p.intervalRest,0,120):"")+
    '</div><h3>Hərəkət ardıcıllığı</h3><div class="edit-rows">'+p.steps.map(draftRow).join("")+'</div>'+
    '<div class="form-actions">'+act("Hərəkət əlavə et","step-add",p.steps.length>=36?"disabled":"","ghost")+
    act("Ləğv et","close","","ghost")+'<button type="submit" class="button primary">Proqramı saxla</button></div></form>',{wide:true});
  if (focus==="add") dialog.querySelector('[name="exercise-'+(p.steps.length-1)+'"]')?.focus();
}
function captureEditor() {
  const form=dialog.querySelector("#plan-form");
  if (!form||!editing) return;
  const fields=new FormData(form);
  const format=String(fields.get("format"));
  if (editing.format!==format) Object.assign(editing,primaryStyle(format));
  const changedFormat=editing.format!==format;
  editing.format=format;
  editing.title=String(fields.get("title"));
  editing.category=String(fields.get("category"));
  for (const name of ["blocks","warmup","rest","cooldown","target","limit","work","intervalRest"]) {
    if (fields.has(name)&&!(changedFormat&&(name==="work"||name==="intervalRest"))) editing[name]=Number(fields.get(name));
  }
  editing.steps=editing.steps.map((row,index)=>{
    const exercise=String(fields.get("exercise-"+index));
    const measure=String(fields.get("measure-"+index));
    const measureData={unit:measure==="side"?"rep":measure,perSide:measure==="side"};
    const values={exercise,count:integerIn(fields.get("count-"+index),1,999,row.count),weight:numberIn(fields.get("weight-"+index),0,300,row.weight),
      implements:Number(fields.get("implements-"+index)),segment:fields.get("segment-"+index)??row.segment,...measureData};
    return exercise===row.exercise?{...row,...values}:{...step(exercise,values.count),...values};
  });
}
function savePlan() {
  captureEditor();
  const plan=safePlan(editing);
  if (!plan) return announce("Proqramın adını və ən azı bir hərəkəti daxil et.");
  if (plan.format==="Strength + Conditioning"&&(!plan.steps.some(row=>row.segment==="conditioning")||!plan.steps.some(row=>row.segment!=="conditioning"))) {
    return announce("Güc və dözümlülük hissələrinin hərəsinə ən azı bir hərəkət əlavə et.");
  }
  if (unsafeSequence(plan)) {
    return announce("Yüksək kardio hərəkətini Burpee-dən dərhal sonraya yerləşdirmə.");
  }
  dialog.close();
  state.plans[plan.id]=plan;
  choosePlan(plan.id);
  announce("Proqram saxlanıldı.");
}
function quickEditor(index,active=false) {
  const plan=active?state.active.plan:findPlan(state);
  const row=plan.steps[index];
  const move=EXERCISES[row.exercise];
  const locked=move.gear.length===0;
  if (!row) return;
  const field=(name,fieldLabel,value,min,max,stepSize,readonly=false)=>'<label>'+fieldLabel+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+stepSize+'" value="'+value+'" required '+(readonly?"readonly":"")+'></label>';
  const presets=!active&&row.variants?
    '<div class="variants">'+row.variants.map(([weight,count,tip],i)=>act(["Yüngül","Standart","İntensiv"][i],"quick-preset",
      data("weight",weight)+" "+data("count",count)+' title="'+h(tip||weight+" kq · "+count)+'"',row.weight===weight&&row.count===count?"selected":"ghost")).join("")+'</div>':"";
  showDialog(move.name,'<form id="quick-form" class="stack" '+data("index",index)+' '+data("active",active)+
    '>'+presets+'<div class="input-grid">'+field("weight","Çəki (kq)",row.weight,0,300,.25,locked)+
    field("count",row.unit==="sec"?"Saniyə":row.perSide?"Hər tərəfə":row.unit==="pair"?"Cüt":"Təkrar",row.count,1,999,1)+'</div>'+
    (row.alternate?'<label>Hərəkət variantı<select name="alternate">'+option(row.exercise,move.name,true)+
      option(row.alternate,EXERCISES[row.alternate].name,false)+'</select></label>':"")+
    (row.group?'<p class="muted">Eyni disk qrupu həmin çəki ilə yenilənəcək.</p>':"")+
    '<div class="form-actions">'+act("Ləğv et","close","","ghost")+'<button type="submit" class="button primary">Dəyişiklikləri saxla</button></div></form>');
}
function saveQuick(form,fields) {
  const active=form.dataset.active==="true";
  const plan=active?state.active?.plan:clone(findPlan(state));
  const index=Number(form.dataset.index);
  const row=plan?.steps[index];
  if (!row) return;
  const chosen=String(fields.get("alternate")??row.exercise);
  const replacing=chosen!==row.exercise;
  const next=EXERCISES[chosen];
  row.count=Number(fields.get("count"));
  row.weight=next.gear.length?Number(fields.get("weight")):0;
  if (replacing) {row.alternate=row.exercise;row.exercise=chosen;row.tip=next.technique;}
  if (row.group) for (const other of plan.steps) if (other.group===row.group) other.weight=row.weight;
  if (!active) state.plans[plan.id]=plan;
  const saved=persist();
  dialog.close();
  render();
  if (saved) announce("Dəyişikliklər saxlanıldı.");
}
function replaceActive() {
  const run=state.active;
  const row=run?.plan.steps[run.index];
  if (!row) return;
  const move=EXERCISES[row.exercise];
  const gear=run.plan.gearContext??state.equipment[state.place];
  const swaps=alternatives(move,gear);
  showDialog("Hərəkəti əvəz et",'<form id="replace-form" class="stack" '+data("index",run.index)+'><label>Yeni hərəkət<select name="exercise" required>'+
    '<optgroup label="Uyğun alternativlər">'+swaps.map(item=>option(item.id,item.name,false)).join("")+'</optgroup>'+
    '<optgroup label="Bütün avadanlığa uyğun hərəkətlər">'+exerciseOptions("",item=>item.gear.every(tool=>gear.includes(tool))&&item.id!=="plate-around"&&!swaps.includes(item))+
    '</optgroup></select></label><p class="muted">Dəyişiklik cari məşqə tətbiq olunur.</p>'+
    '<div class="form-actions">'+act("Ləğv et","close","","ghost")+'<button class="button primary" type="submit">Əvəz et</button></div></form>');
}
function saveReplacement(form,fields) {
  const run=state.active;
  const move=EXERCISES[fields.get("exercise")];
  if (!move||run?.phase!=="work") return;
  if (Number(form.dataset.index)!==run.index) {
    dialog.close();
    return announce("Məşq növbəti hərəkətə keçdi. Əvəzetməni yenidən aç.");
  }
  const steps=clone(run.plan.steps);
  steps[run.index]=suggestedStep(move,loadAnalysis(state),run.plan.category);
  if (unsafeSequence({...run.plan,steps})) {
    return announce("Bu ardıcıllıqda Burpee-dən sonra yüksək kardio yükü yaranır.");
  }
  run.plan.steps=steps;
  dialog.close();persist();render();announce("Hərəkət əvəz olundu.");
}
function saveGenerator(form,fields) {
  ui.prompt=String(fields.get("prompt")).slice(0,450);
  ui.split=String(fields.get("split"));
  ui.focusMuscles=[...new Set(fields.getAll("focus-muscle"))].filter(key=>Object.hasOwn(FOCUS_CHOICES,key)).slice(0,3);
  ui.generatorPlace=String(fields.get("place"));
  state.profile.fatigue=Number(fields.get("fatigue"));
  persist();
  const split=["full","custom"].includes(ui.split)?"":SPLITS[ui.split].title+". ";
  if (ui.split==="custom"&&!ui.focusMuscles.length) {ui.generated=null;ui.safety=false;ui.generatorFeedback="Ən azı bir əzələ qrupu seç.";render();return;}
  const recent=ui.generated?[ui.generated.steps.map(row=>row.exercise).join(",")]:[];
  const presetPlace={none:"home",basic:"region",village:"village",full:"gym"}[ui.generatorGear];
  const result=generateWorkout({...state,place:presetPlace??ui.generatorPlace},split+ui.prompt,GEAR_PRESETS[ui.generatorGear]??null,Date.now(),Math.random,recent,ui.split==="custom"?ui.focusMuscles:[]);
  ui.generated=result.plan??null;
  ui.safety=!!result.safety;
  ui.generatorFeedback=result.safety?"Məşqi dayandır və intensiv məşqə başlama. Sinə ağrısı, yeni və ya ağır nəfəs darlığı kimi əlamətlərdə təcili tibbi yardım çağır.":result.error??"";
  render();
  if (ui.generated) app.querySelector(".generated-result")?.scrollIntoView({block:"start"});
}
function saveProfile(fields) {
  const p=state.profile;
  const weight=Number(fields.get("weight"));
  p.height=Number(fields.get("height"));p.weekly=Number(fields.get("weekly"));p.duration=Number(fields.get("duration"));
  p.focus=String(fields.get("focus")).slice(0,200);p.level=String(fields.get("level"));p.fatigue=Number(fields.get("fatigue"));
  p.sound=fields.has("sound");p.keepAwake=fields.has("keepAwake");
  if (weight!==p.weight||!p.weightLog.length) {
    p.weight=weight;
    const date=todayKey();
    p.weightLog=p.weightLog.filter(row=>row.date!==date);
    p.weightLog.push({date,weight});
  }
  const saved=persist();render();updateWake();
  if (saved) announce("Parametrlər saxlanıldı.");
}
function downloadBackup() {
  const payload={application:"Məşq dəftəri",format:"mesq-defteri-backup",exportedAt:Date.now(),data:state};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="mesq-defteri-"+todayKey()+".json";
  link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let pendingRestore=null;
async function selectBackup(file) {
  if (!file) return;
  try {
    if (file.size>20*1024*1024) throw Error("Fayl 20 MB-dan böyükdür.");
    pendingRestore=normalizeBackup(JSON.parse(await file.text()));
    showDialog("Ehtiyat nüsxəni idxal et",'<p>Faylda '+pendingRestore.history.length+
      ' məşq nəticəsi və '+Object.keys(pendingRestore.plans).length+' fərdi proqram var.</p>'+
      '<p class="notice">İdxal bu brauzerdəki mövcud qeydləri əvəz edir. İstəsən əvvəlcə həmin qeydləri ixrac et.</p>'+
      '<div class="form-actions">'+act("Cari qeydləri ixrac et","backup","","ghost")+act("Ləğv et","close","","ghost")+
      act("Fayldan bərpa et","restore","","primary")+'</div>');
  } catch (error) {
    announce(error instanceof SyntaxError?"JSON faylını oxumaq mümkün olmadı.":error.message);
  }
}
function pickGearPreset(key) {
  if (!Object.hasOwn(GEAR_PRESETS,key)) return;
  const place=key==="none"?"home":key==="full"?"gym":key==="village"?"village":"region";
  state.equipment[place]=clone(GEAR_PRESETS[key]);
  state.place=place;
  ui.generatorPlace=place;
  if (persist()) announce(PLACES[place]+" seçildi · "+labelGear(state.equipment[place]));
  render();
}

document.addEventListener("click",event=>{
  const button=event.target.closest("button[data-action]");
  if (!button||button.disabled) return;
  const {action,id:choice,view,pref,prompt}=button.dataset;
  const index=Number(button.dataset.index);
  if (action==="go") navigate(view);
  else if (action==="open-active") navigate("mesq");
  else if (action==="plan") {
    choosePlan(choice);
    if (state.active) showDialog(titleText(findPlan(state)),'<p class="muted">Davam edən məşq var. Bu proqramı bitirdikdən sonra başlada bilərsən.</p>'+act("Proqramı redaktə et","edit",data("id",choice),"ghost"));
  }
  else if (action==="start") startWorkout(choice);
  else if (action==="pause") {allowSound();markRun(togglePause);}
  else if (action==="skip-phase") markRun((run,now)=>{
    if (run.phase==="cooldown") changePhase(run,"complete",now);
    else if (run.pendingAdvance) {run.pendingAdvance=false;advanceIndex(run,now);}
    else if (run.phase!=="work"&&run.phase!=="complete") changePhase(run,"work",now);
  });
  else if (action==="skip-move") markRun((run,now)=>recordStep(run,run.plan.steps[run.index],0,now,true));
  else if (action==="round-confirm") showDialog("Bloku tamamla",
    '<p>Bu blokda qalan hərəkətlər plan üzrə görülmüş kimi qeyd olunacaq.</p><div class="form-actions">'+act("Geri qayıt","close","","ghost")+
    act("Plan üzrə tamamladım","round-ok","","primary","check")+'</div>');
  else if (action==="round-ok") {dialog.close();markRun(recordBlock);}
  else if (action==="active-edit"&&state.active) quickEditor(state.active.index,true);
  else if (action==="active-replace") replaceActive();
  else if (action==="finish") finish();
  else if (action==="quick") quickEditor(index);
  else if (action==="quick-preset") {
    const form=dialog.querySelector("#quick-form");
    form.elements.weight.value=button.dataset.weight;
    form.elements.count.value=button.dataset.count;
    form.querySelectorAll(".variants button").forEach(item=>item.classList.toggle("selected",item===button));
  }
  else if (action==="move") {
    const item=EXERCISES[choice];
    if (!item) return;
    const row=findPlan(state).steps[index];
    showDialog(item.name,exerciseDetail(item,row?.exercise===item.id?row:null));
  }
  else if (action==="preference"&&EXERCISES[choice]) {
    const key=pref==="like"?"likes":"dislikes";
    const other=key==="likes"?"dislikes":"likes";
    const shouldAdd=!state.profile[key].includes(choice);
    state.profile[key]=state.profile[key].filter(item=>item!==choice);
    state.profile[other]=state.profile[other].filter(item=>item!==choice);
    if (shouldAdd) state.profile[key].push(choice);
    persist();showDialog(EXERCISES[choice].name,exerciseDetail(EXERCISES[choice]));
  }
  else if (action==="edit") openEditor(findPlan(state,choice));
  else if (action==="create") openEditor();
  else if (action==="copy-archive") openEditor(findPlan(state,choice),true);
  else if (["step-up","step-down","step-add","step-remove"].includes(action)) {
    captureEditor();
    const steps=editing.steps;
    if (action==="step-add"&&steps.length<36) steps.push(step("air-squat",12));
    if (action==="step-remove"&&steps.length>1) steps.splice(index,1);
    if (action==="step-up"&&index>0) [steps[index-1],steps[index]]=[steps[index],steps[index-1]];
    if (action==="step-down"&&index<steps.length-1) [steps[index+1],steps[index]]=[steps[index],steps[index+1]];
    if (action!=="step-add"&&steps.some((row,i)=>row.order&&row.order!==String(i+1))) {
      steps.forEach(row=>{row.order="";});
    }
    renderEditor({focus:action==="step-add"?"add":"none"});
  }
  else if (action==="split") {
    ui.split=choice;ui.focusMuscles=[];ui.prompt="";ui.generated=null;ui.generatorFeedback="";
    ui.generatorPlace=state.place;ui.generatorGear="";
    navigate("ai");
  }
  else if (action==="preset-gear") pickGearPreset(choice);
  else if (action==="generator-gear") {
    const form=button.closest("form");
    if (!form) return;
    ui.generatorGear=ui.generatorGear===choice?"":choice;
    form.querySelectorAll('[data-action="generator-gear"]').forEach(item=>{
      const selected=item.dataset.id===ui.generatorGear;
      item.classList.toggle("selected",selected);
      item.classList.toggle("ghost",!selected);
      item.setAttribute("aria-pressed",String(selected));
    });
  }
  else if (action==="prompt") {
    const field=app.querySelector("#generator-form textarea");
    field.value=prompt;field.focus();
  }
  else if (action==="save-generated"&&ui.generated) {
    state.plans[ui.generated.id]=clone(ui.generated);
    choosePlan(ui.generated.id);announce("Məşq kitabxanaya əlavə olundu.");ui.generated=null;
  }
  else if (action==="record") {
    const record=state.history.find(row=>row.id===choice);
    if (record) showDialog(titleText(record.plan),recordDetail(record),{wide:true});
  }
  else if (action==="reuse") {
    const record=state.history.find(row=>row.id===choice);
    if (!record) return;
    if (state.active) return announce("Əvvəlcə davam edən məşqi tamamla.");
    if (dialog.open) dialog.close();
    const plan=clone(record.performedPlan??record.plan);
    if (plan.archive) return openEditor(plan,true);
    state.plans[plan.id]=plan;
    choosePlan(plan.id);announce("Əvvəlki göstəricilər tətbiq olundu.");
  }
  else if (action==="calendar-mode") {ui.calendarMode=choice;ui.calendarOffset=0;render();}
  else if (action==="calendar-prev") {ui.calendarOffset--;render();}
  else if (action==="calendar-next") {ui.calendarOffset++;render();}
  else if (action==="backup") downloadBackup();
  else if (action==="import") document.querySelector("#restore-file")?.click();
  else if (action==="restore"&&pendingRestore) {
    Object.assign(state,pendingRestore);
    pendingRestore=null;
    if (persist()) announce("Ehtiyat nüsxə bərpa olundu.");
    dialog.close();render();
  }
  else if (action==="offline") prepareOffline(true);
  else if (action==="install"&&deferredInstall) {
    deferredInstall.prompt();deferredInstall=null;button.hidden=true;
  }
  else if (action==="close") dialog.close();
});

document.addEventListener("change",event=>{
  const field=event.target;
  const changeType=field.dataset.change;
  if (field.id==="restore-file") return selectBackup(field.files[0]);
  if (changeType==="library") {ui.libraryFilter=field.value;render();}
  if (changeType==="gear-filter") {ui.onlyGear=field.checked;render();}
  if (changeType==="muscle"||changeType==="ex-gear") {
    ui.exerciseSearch=field.form.elements.search.value;
    if (changeType==="muscle") ui.muscle=field.value;else ui.exerciseGear=field.value;
    render();
  }
  if (changeType==="edit-format") {captureEditor();renderEditor();}
  if (field.name==="alternate"&&field.form?.id==="quick-form") {
    const index=Number(field.form.dataset.index);
    const plan=field.form.dataset.active==="true"?state.active.plan:findPlan(state);
    const weight=field.form.elements.weight;
    const move=EXERCISES[field.value];
    weight.readOnly=!move.gear.length;
    weight.value=weight.readOnly?0:
      (plan.steps[index].exercise===move.id?plan.steps[index].weight:BASE_PLANS.flatMap(item=>item.steps).find(row=>row.exercise===move.id)?.weight??0);
  }
  if (field.form?.id==="generator-form" && field.name==="split") {
    ui.split=field.value;
    field.form.querySelector(".focus-picker").hidden=field.value!=="custom";
  }
  if (field.form?.id==="generator-form" && field.name==="focus-muscle") {
    const boxes=[...field.form.querySelectorAll('[name="focus-muscle"]')];
    const checked=boxes.filter(item=>item.checked);
    if (checked.length>3) field.checked=false;
    ui.focusMuscles=boxes.filter(item=>item.checked).map(item=>item.value);
    for (const item of boxes) item.disabled=!item.checked&&ui.focusMuscles.length>=3;
    field.form.querySelector("[data-focus-count]").textContent=ui.focusMuscles.length+" / 3 seçilib";
  }
  if (field.name==="place"&&field.form?.id==="generator-form") {
    ui.generatorGear="";
    field.form.querySelectorAll('[data-action="generator-gear"]').forEach(item=>{
      item.classList.remove("selected");item.classList.add("ghost");item.setAttribute("aria-pressed","false");
    });
  }
  if (changeType==="no-equipment"&&field.checked) field.form.querySelectorAll('[name="gear"]').forEach(item=>{item.checked=false;});
  if (field.name==="gear"&&field.form?.classList.contains("equipment-form")) {
    field.form.querySelector('[data-change="no-equipment"]').checked=!field.form.querySelector('[name="gear"]:checked');
  }
});
document.addEventListener("submit",event=>{
  event.preventDefault();
  const form=event.target;
  const fields=new FormData(form);
  if (form.id==="rep-form") {
    const index=state.active?.index;
    markRun((run,now)=>{if (run.index===index) recordStep(run,run.plan.steps[run.index],Number(fields.get("count")),now);});
  } else if (form.id==="finish-form") completeRecord(fields);
  else if (form.id==="plan-form") savePlan();
  else if (form.id==="quick-form") saveQuick(form,fields);
  else if (form.id==="replace-form") saveReplacement(form,fields);
  else if (form.id==="generator-form") saveGenerator(form,fields);
  else if (form.id==="profile-form") saveProfile(fields);
  else if (form.id==="search-form") {ui.exerciseSearch=String(fields.get("search"));render();}
  else if (form.classList.contains("equipment-form")) {
    const place=form.dataset.place;
    state.equipment[place]=fields.getAll("gear").filter(key=>Object.hasOwn(GEAR,key));
    state.place=place;ui.generatorPlace=place;ui.generatorGear="";
    if (persist()) announce("Avadanlıqlar saxlanıldı.");
    render();
  }
});

let offlineRegistration;
async function prepareOffline(announceResult=false) {
  if (!("serviceWorker" in navigator)) {
    ui.offlineStatus="Bu brauzerdə oflayn quraşdırma dəstəklənmir.";
  } else {
    try {
      offlineRegistration??=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
      const registration=await navigator.serviceWorker.ready;
      const worker=registration.active;
      const channel=new MessageChannel();
      const reply=new Promise(resolve=>{
        const timer=setTimeout(()=>resolve(false),12000);
        channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data?.ready===true);};
      });
      worker.postMessage({type:"CACHE_STATUS"},[channel.port2]);
      ui.offlineStatus=await reply?"Oflayn fayllar bu cihazda hazırdır. Aktiv məşq internet olmadan davam edir.":"Oflayn faylları tam yoxlamaq mümkün olmadı.";
    } catch {
      ui.offlineStatus="Oflayn fayllar hələ hazır deyil. İnternetlə saytı yenidən aç.";
    }
  }
  const status=document.querySelector("#offline-info");
  if (status) status.textContent=ui.offlineStatus;
  if (announceResult) announce(ui.offlineStatus);
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();deferredInstall=event;
  document.querySelector("#install-site").hidden=false;
});
window.addEventListener("appinstalled",()=>{document.querySelector("#install-site").hidden=true;});
window.addEventListener("hashchange",render);
window.addEventListener("storage",event=>{
  if (event.key!==CURRENT_KEY) return;
  Object.assign(state,readState());
  if (dialog.open) dialog.close();
  render();
});
document.addEventListener("visibilitychange",()=>{tick();updateWake();});
setInterval(tick,250);
if (state.active&&advanceDue(state.active,Date.now())) persist();
render();
prepareOffline();
