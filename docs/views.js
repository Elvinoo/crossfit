"use strict";

const photo = (asset,alt="",classes="") => asset ?
  '<img class="'+classes+'" src="assets/'+h(asset)+'.webp" alt="'+h(alt)+'" loading="lazy">' :
  '<div class="photo-missing '+classes+'" aria-label="Nümayiş şəkli hazırlanır">'+icon("weight")+'</div>';
const act = (label,action,extra="",theme="",symbol="") =>
  '<button type="button" class="button '+theme+'" data-action="'+action+'" '+extra+'>'+(symbol?icon(symbol):"")+h(label)+'</button>';
const data = (key,value)=>'data-'+key+'="'+h(value)+'"';
const chip=(label,symbol="")=>'<span class="chip">'+(symbol?icon(symbol):"")+h(label)+'</span>';
const section=(title,body,css="")=>'<section class="panel section-panel '+css+'"><h2>'+h(title)+'</h2>'+body+'</section>';
const page=(title,intro="",action="")=>'<div class="page-title page-row"><div><h1>'+h(title)+'</h1>'+(intro?'<p class="muted">'+h(intro)+'</p>':"")+'</div>'+action+'</div>';
const option=(value,label,selected)=>'<option value="'+h(value)+'"'+(selected?' selected':'')+'>'+h(label)+'</option>';
const exerciseName=row=>EXERCISES[row.exercise]?.name??"Hərəkət";
const change=(name,action)=>'<select name="'+h(name)+'" data-change="'+action+'">';
const blank=(title,desc,action="")=>'<div class="panel empty"><h2>'+h(title)+'</h2><p class="muted">'+h(desc)+'</p>'+action+'</div>';
const formatBadge=plan=>chip(plan.format,"layer");
const activeLabel={warmup:"İsinmə",work:"İş",rest:"Blok fasiləsi","station-rest":"Hərəkət fasiləsi",cooldown:"Soyuma",complete:"Tamamlandı"};
const labelGear=gear=>gear.length?gear.map(key=>GEAR[key]??key).join(" · "):"Avadanlıqsız";

function mainCTA(plan) {
  if (state.active) return act("Aktiv məşqə qayıt","open-active","", "primary","play");
  if (plan.archive) return act("Redaktə edib istifadə et","copy-archive",data("id",plan.id),"primary","sliders");
  return act("Məşqə başla","start",data("id",plan.id),"primary","play");
}
function summaryValue(label,value,iconName) {
  return '<div class="summary-part"><span class="summary-icon">'+icon(iconName)+'</span><b>'+h(label)+'</b><span>'+h(value)+'</span></div>';
}
function rowPreview(row,i,quick=false) {
  const move=EXERCISES[row.exercise];
  return '<article class="exercise"><button type="button" class="exercise-photo" data-action="move" '+data("id",move.id)+' '+data("index",i)+' aria-label="'+h(move.name+" · şəkil və texnika")+'">'+photo(move.image)+'</button>'+
    '<div class="exercise-copy"><div class="exercise-title"><span>'+h(row.order||String(i+1))+'</span><h3><button type="button" data-action="move" '+data("id",move.id)+' '+data("index",i)+'>'+h(move.name)+'</button></h3></div>'+
    '<div class="chips">'+chip(formatWeight(row),"weight")+chip(formatCount(row),row.unit==="sec"?"clock":"repeat")+'</div></div>'+
    (quick?'<button type="button" class="icon-button" data-action="quick" '+data("index",i)+' aria-label="'+h(move.name+" · göstəriciləri dəyiş")+'">'+icon("sliders")+'</button>':"")+'</article>';
}
function rowsPreview(plan,quick=false) {
  let result="";
  for (let i=0;i<plan.steps.length;i++) {
    const row=plan.steps[i];
    const group=row.group&&plan.steps[i+1]?.group===row.group;
    if (group) {
      result+='<div class="group"><p class="group-note">'+icon("link")+
        '<span>Eyni disklə ardıcıl icra et.</span></p>'+rowPreview(row,i,quick)+rowPreview(plan.steps[i+1],i+1,quick)+'</div>';
      i++;
    } else {
      if (row.segment&&row.segment!==(plan.steps[i-1]?.segment??"")) result+='<h3 class="segment-title">'+(row.segment==="strength"?"Güc hissəsi":"Dözümlülük hissəsi")+'</h3>';
      result+=rowPreview(row,i,quick);
    }
  }
  return result;
}
function planCard(plan) {
  const gear=exerciseGear(plan.steps);
  return '<article class="saved-card">'+photo(plan.image||EXERCISES[plan.steps[0].exercise].image,"","card-photo")+
    '<div class="saved-card-inner"><div class="chips">'+formatBadge(plan)+(plan.archive?chip("Arxiv"):"")+'</div><h2>'+h(titleText(plan))+'</h2>'+
    '<p class="muted">'+h(plan.intro||labelGear(gear))+'</p><div class="chips">'+chip(plan.blocks+" blok","layer")+
    chip(plan.format==="AMRAP"?"Vaxt limiti":plan.steps.reduce((total,row)=>total+totalReps(row),0)*plan.blocks+" plan təkrarı","repeat")+'</div>'+
    act("Proqramı aç","plan",data("id",plan.id),"primary")+'</div></article>';
}
function showHome() {
  const facts=summarizeRecords(state.history);
  const plan=findPlan(state);
  const hero=state.active?"Aktiv məşqə qayıt":"Bugünkü məşq";
  return '<section class="hero"><div class="hero-content"><h1>CrossFit və<br>funksional məşq</h1>'+
    '<p>'+h(PLACES[state.place])+' · '+h(labelGear(state.equipment[state.place]))+'</p>'+
    act(hero,state.active?"open-active":"go",data("view","mesq"),"primary","play")+'</div></section>'+
    '<div class="dashboard"><section><div class="section-head"><h2>Məşq bölgüsü</h2>'+act("Kitabxana","go",data("view","proqramlar"),"ghost","book")+'</div>'+
    '<div class="split-grid">'+Object.entries(SPLITS).map(([key,split])=>
      '<button class="panel split-card" data-action="split" '+data("id",key)+'>'+icon(key==="full"?"grid":"weight")+'<strong>'+h(split.title)+'</strong></button>').join("")+'</div>'+
    '<section class="panel section-panel home-gear"><h2>Məşq şəraiti</h2>'+presetButtons("")+'</section></section>'+
    '<aside class="side"><div class="section-head"><h2>Məşq dəftəri</h2></div><div class="panel summary">'+
      summaryValue("Tamamlanan məşq",facts.count,"check")+summaryValue("Faktiki təkrar",facts.reps,"repeat")+
      summaryValue("Seçilmiş proqram",titleText(plan),"book")+'</div>'+act("Statistikaya bax","go",data("view","statistika"),"ghost","history")+'</aside></div>';
}
function workout() {
  const plan=findPlan(state);
  if (state.active) return activeWorkout(state.active);
  const first=plan.id===BASE_PLANS[0].id;
  const photoAsset=plan.image||EXERCISES[plan.steps[0].exercise]?.image;
  const intro=plan.format==="AMRAP"?Math.round(limitMs(plan)/60000)+" dəq. limit":plan.blocks+" blok";
  return '<section class="hero plan-hero"'+(photoAsset?' style="--hero-image:url(assets/'+h(photoAsset)+'.webp)"':"")+'><div class="hero-content">'+
    '<div class="eyebrow">'+h(first?"Əsas proqram":SOURCETYPES[plan.origin])+'</div><h1>'+h(plan.title)+'</h1>'+
    '<p>'+h(intro)+' · '+(plan.warmup/60)+' dəq. isinmə · '+h(plan.format)+'</p>'+mainCTA(plan)+'</div></section>'+
    '<div class="dashboard"><section><div class="section-head"><div><h2>Hərəkətlər</h2><p>'+h(FORMAT_HINTS[plan.format])+'</p></div>'+
    act("Redaktə et","edit",data("id",plan.id),"ghost","sliders")+'</div>'+
    (plan.archive?'<p class="notice">Bu arxiv proqramıdır. Plate Around Head texnikasını məşqçi ilə təsdiqlə. Yeni nüsxə yaradanda həmin hərəkətin çəkisi boşaldılır.</p>':"")+
    (plan.adaptation?'<p class="notice">'+h(plan.adaptation)+'</p>':"")+
    '<div class="exercise-list">'+rowsPreview(plan,true)+'</div>'+
    (plan.warmupText?'<details class="panel detail-fold"><summary>İsinmə hərəkətləri</summary><p>'+h(plan.warmupText)+'</p></details>':"")+
    (plan.cooldownText?'<details class="panel detail-fold"><summary>Soyuma hərəkətləri</summary><p>'+h(plan.cooldownText)+'</p></details>':"")+
    '</section><aside class="side"><div class="section-head"><h2>Məşq gedişi</h2></div>'+
    '<div class="panel summary">'+summaryValue("İsinmə",plan.warmup/60+" dəq.","clock")+
    summaryValue("Bloklar",intro,"layer")+summaryValue("Blok fasiləsi",plan.rest/60+" dəq.","stopwatch")+
    summaryValue("Avadanlıq",labelGear(exerciseGear(plan.steps)),"weight")+'</div>'+
    '<div class="panel tracker"><div class="tracker-head"><h3>Məşq taymeri</h3><span class="status">Başlanmayıb</span></div><div class="time">00:00</div>'+
    '<div class="rounds">'+Array.from({length:Math.min(plan.blocks,12)},(_,index)=>'<span class="round">'+(index+1)+'</span>').join("")+'</div>'+mainCTA(plan)+'</div>'+
    '</aside></div>'+section("Əzələ xəritəsi",muscleMap(planLoad(plan),"Plan üzrə təxmini yük"));
}
function blockButtons(run) {
  const plan=run.plan;
  const max=plan.format==="AMRAP"?Math.max(plan.blocks,run.blocks+1):plan.blocks;
  return '<div class="rounds" aria-label="Bloklar">'+Array.from({length:max},(_,i)=>{
    const pos=i+1;
    const done=pos<=run.blocks;
    const current=pos===run.blocks+1&&run.phase!=="complete";
    const can=current&&run.phase==="work"&&run.runningSince!==null&&!["EMOM","Tabata"].includes(plan.format);
    const label="Blok "+pos+" · "+(done?"tamamlandı":can?"tamamla":"gözləyir");
    return '<button class="round'+(done?' done':current?' current':'')+'" type="button" data-action="round-confirm" aria-label="'+h(label)+'"'+(can?"":" disabled")+'>'+(done?icon("check"):pos)+'</button>';
  }).join("")+'</div>';
}
function activeWorkout(run) {
  const plan=run.plan;
  const row=plan.steps[run.index];
  const upcoming=plan.steps[run.index+1]??(run.blocks+1<plan.blocks||plan.format==="AMRAP"?plan.steps[0]:null);
  const current=EXERCISES[row.exercise];
  const paused=run.runningSince===null&&run.phase!=="complete";
  const work=run.phase==="work";
  const total=run.actual.reduce((sum,item)=>sum+(item.skipped?0:totalReps(item)),0);
  const phaseText=activeLabel[run.phase]+(paused?" · dayandırılıb":"");
  const limit=limitMs(plan);
  return page(titleText(plan),plan.format+(run.reason?" · "+run.reason:""))+
    '<div class="active-layout"><section class="panel current-tile"><div class="active-image">'+photo(current.image,current.name)+
    '<div class="current-image-label">'+chip("Blok "+Math.min(run.blocks+1,plan.format==="AMRAP"?Infinity:plan.blocks))+chip((run.index+1)+" / "+plan.steps.length+" hərəkət")+'</div></div>'+
    '<div class="active-copy"><div class="eyebrow">'+h(work?"Cari hərəkət":run.phase==="complete"?"Son hərəkət":"Növbədə")+'</div>'+
    '<h2>'+h(current.name)+'</h2><div class="effort-grid"><div><small>Hədəf</small><strong>'+h(formatCount(row))+'</strong></div><div><small>Çəki</small><strong>'+h(formatWeight(row))+'</strong></div></div>'+
    '<p class="muted">'+(upcoming?'Sonra · '+h(exerciseName(upcoming)):'Blokun son hərəkəti')+'</p>'+
    (work?'<form id="rep-form" class="active-form"><label>'+(row.unit==="sec"?"Faktiki vaxt (san.)":row.perSide?"Faktiki təkrar, hər tərəfə":row.unit==="pair"?"Faktiki cüt sayı":"Faktiki təkrar")+
      '<input name="count" type="number" inputmode="numeric" min="1" max="999" value="'+row.count+'" required></label><button class="button primary" type="submit" '+(paused?"disabled":"")+'>'+icon("check")+' Hərəkəti tamamla</button></form>'+
      '<div class="active-tools">'+act("Çəki və təkrar","active-edit","","ghost","sliders")+act("Əvəz et","active-replace","","ghost","repeat")+act("Hərəkəti keç","skip-move","","ghost")+'</div>':"")+'</div></section>'+
    '<aside class="side"><div class="panel tracker"><div class="tracker-head"><h3>Məşq taymeri</h3><span class="status" role="status">'+h(phaseText)+'</span></div>'+
    '<div class="time" id="active-clock">'+timeText(wallTime(run,Date.now()))+'</div><p class="time-caption" id="active-caption">Ümumi məşq vaxtı</p>'+
    '<div class="small-clocks"><span id="active-total"></span>'+(limit?'<span id="active-limit"></span>':"")+'</div>'+
    '<div class="round-line"><span>Tamamlanan bloklar</span><span>'+run.blocks+(plan.format==="AMRAP"?"":" / "+plan.blocks)+'</span></div>'+blockButtons(run)+
    '<div class="round-line"><span>Faktiki təkrar</span><span>'+total+'</span></div>'+
    '<div class="tracker-actions">'+(run.phase==="complete"?act("Nəticəni saxla","finish","", "primary","check"):
      act(paused?"Davam et":"Dayandır","pause","", "primary",paused?"play":"pause")+
      (!work&&!paused?act("Mərhələni keç","skip-phase","","ghost"):""))+'</div>'+
    (run.phase!=="complete"?'<div class="tracker-actions">'+act("Məşqi bitir","finish","","ghost")+'</div>':"")+
    '</div><div class="panel summary">'+summaryValue("Plan",plan.format,"layer")+summaryValue("Şərait",PLACES[run.plan.placeContext||state.place],"weight")+'</div></aside></div>';
}
function libraryView(coachOnly=false) {
  const filter=coachOnly?"coach":ui.libraryFilter;
  const choices=[["all","Bütün proqramlar"],["coach",SOURCETYPES.coach],["own",SOURCETYPES.own],["generated",SOURCETYPES.generated],["ai",SOURCETYPES.ai],["external",SOURCETYPES.external],...CATEGORIES.map(name=>[name,name])];
  const gear=state.equipment[state.place];
  const list=allPlans(state).filter(plan=>{
    if (ui.onlyGear&&!exerciseGear(plan.steps).every(item=>gear.includes(item))) return false;
    if (filter==="all") return true;
    if (filter==="Avadanlıqsız məşqlər") return !exerciseGear(plan.steps).length;
    if (filter==="Evdə məşqlər") return exerciseGear(plan.steps).every(item=>state.equipment.home.includes(item));
    return [plan.origin,plan.category].includes(filter);
  });
  return page(coachOnly?"Mənim məşqçim":"Proqram kitabxanası","",
    coachOnly?"":act("Proqram yarat","create","","primary"))+
    (!coachOnly?'<div class="filters"><label>Kateqoriya'+change("category","library")+choices.map(([key,label])=>option(key,label,key===filter)).join("")+'</select></label>'+
      '<label class="switch-label"><input type="checkbox" data-change="gear-filter" '+(ui.onlyGear?"checked":"")+'> Yalnız seçilmiş avadanlığa uyğun</label></div>':"")+
    (filter==="external"?sourceCards():list.length?'<div class="plan-grid">'+list.map(planCard).join("")+'</div>':
      filter==="ai"?blank("AI proqramı yoxdur","Qayda əsaslı generator ayrıca işləyir. Server tərəfli AI inteqrasiyası qoşulanda onun yaratdığı proqramlar burada görünəcək.",
        act("Generatoru aç","go",data("view","ai"),"primary")):blank("Uyğun proqram tapılmadı","Avadanlıq filtrini dəyiş və ya yeni proqram yarat."))+
    (!coachOnly&&filter!=="external"?'<details class="panel detail-fold"><summary>Rəsmi proqram mənbələri</summary>'+sourceCards()+'</details>':"");
}
function sourceCards() {
  return '<div class="source-grid">'+SOURCES.map(item=>'<article class="panel section-panel"><h3>'+h(item.title)+'</h3><dl>'+
    '<dt>Müəllif</dt><dd>'+h(item.author)+'</dd><dt>Mənbə</dt><dd>'+h(item.source)+'</dd><dt>İstifadə icazəsi</dt><dd>'+h(item.permission)+'</dd></dl>'+
    '<a class="button ghost" href="'+h(item.url)+'" target="_blank" rel="noopener noreferrer">'+icon("link")+' Rəsmi mənbəni aç</a></article>').join("")+'</div>';
}
function presetButtons(selected,action="preset-gear") {
  return '<div class="preset-grid">'+Object.entries(GEAR_MODES).map(([key,label])=>act(label,action,data("id",key)+' aria-pressed="'+(selected===key)+'"',selected===key?"selected":"ghost","weight")).join("")+'</div>';
}
function generatorView() {
  return page("AI məşqçi","Qayda əsaslı generator · Mətn əmrləri və avadanlıq filtrləri")+
    '<div class="generator-grid"><section class="panel section-panel"><h2>Məşq yarat</h2><form id="generator-form" class="stack">'+
    '<label>Məşq bölgüsü<select name="split">'+Object.entries(SPLITS).map(([key,item])=>option(key,item.title,ui.split===key)).join("")+'</select></label>'+
    '<fieldset class="focus-picker" '+(ui.split==="custom"?"":"hidden")+'><legend>Əzələ qrupları (1–3)</legend><div class="focus-options">'+
    Object.entries(FOCUS_CHOICES).map(([key,label])=>'<label class="focus-chip"><input type="checkbox" name="focus-muscle" value="'+key+'" '+(ui.focusMuscles.includes(key)?"checked":ui.focusMuscles.length>=3?"disabled":"")+'><span>'+h(label)+'</span></label>').join("")+
    '</div><p class="muted" data-focus-count>'+ui.focusMuscles.length+' / 3 seçilib</p></fieldset>'+
    '<label>Bu gün hansı məşqi istəyirsən?<textarea name="prompt" rows="4" maxlength="450" placeholder="Bu gün sinə və kürək yönümlü 45 dəqiqəlik məşq hazırla.">'+h(ui.prompt)+'</textarea></label>'+
    '<fieldset><legend>Avadanlıq</legend>'+presetButtons(ui.generatorGear,"generator-gear")+
    '<p class="muted">Kənddə məşq: birləşən qantel-ştanq dəsti üçün bir quruluş, eyni çəki; bloklar arasında söküb-yığma yoxdur.</p>'+
    '<label>Və ya saxlanmış şərait<select name="place">'+Object.entries(PLACES).map(([key,name])=>option(key,name,key===ui.generatorPlace)).join("")+'</select></label></fieldset>'+
    '<label>Bugünkü yorğunluq<select name="fatigue">'+scaleOptions(state.profile.fatigue)+'</select></label>'+
    '<button type="submit" class="button primary">'+icon("bolt")+' Məşq hazırla</button></form>'+
    (ui.generatorFeedback?'<div class="notice" role="status">'+h(ui.generatorFeedback)+(ui.safety?' <a href="https://www.heart.org/en/health-topics/heart-attack/warning-signs-of-a-heart-attack" target="_blank" rel="noopener noreferrer">AHA məlumatı</a>':"")+'</div>':"")+'</section>'+
    '<aside>'+section("Mətn əmrləri",'<div class="prompt-list">'+
      ["Bu gün sinə və kürək yönümlü məşq hazırla.","4 piramida bloku yarat.","Burpee-ni başqa hərəkətlə əvəz et.","Bu məşqi 45 dəqiqəyə uyğunlaşdır.","Renegade Row-u Barbell Row ilə əvəz et.","Rayondayam, yalnız iki qantelim var.","Müəllimimin son proqramına uyğun yeni proqram hazırla."].map(prompt=>act(prompt,"prompt",data("prompt",prompt),"ghost")).join("")+'</div>')+'</aside></div>'+
    (ui.generated?'<section class="panel section-panel generated-result"><h2>'+h(titleText(ui.generated))+'</h2><div class="chips">'+formatBadge(ui.generated)+chip(ui.generated.blocks+" blok")+chip("Hədəf · "+ui.generated.target+" dəq.")+'</div>'+
    '<p class="muted">'+h(ui.generated.adaptation)+'</p><div class="exercise-list">'+rowsPreview(ui.generated)+'</div>'+
    act("Kitabxanaya saxla","save-generated","","primary","check")+'</section>':"");
}
function scaleOptions(value) {
  return [1,2,3,4,5].map(i=>option(i,[null,"1 · Çox az","2 · Az","3 · Orta","4 · Yüksək","5 · Çox yüksək"][i],i===value)).join("");
}
function exerciseView() {
  const shown=exerciseEntries.filter(move=>(!ui.exerciseSearch||normalizeWords(move.name+" "+move.technique).includes(normalizeWords(ui.exerciseSearch)))&&
    (!ui.muscle||move.primary.includes(ui.muscle))&&(!ui.exerciseGear||
    (ui.exerciseGear==="none"?!move.gear.length:move.gear.includes(ui.exerciseGear))));
  return page("Hərəkətlər",exerciseEntries.length+" hərəkət və variant")+
    '<form id="search-form" class="filters"><label>Hərəkət axtar<input name="search" type="search" value="'+h(ui.exerciseSearch)+'" placeholder="Məsələn, Barbell Row"></label>'+
    '<label>Əsas əzələ'+change("muscle","muscle")+option("","Bütün əzələlər",!ui.muscle)+Object.entries(MUSCLES).map(([key,name])=>option(key,name,key===ui.muscle)).join("")+'</select></label>'+
    '<label>Avadanlıq'+change("gear","ex-gear")+option("","Hamısı",!ui.exerciseGear)+option("none","Avadanlıqsız",ui.exerciseGear==="none")+
    Object.entries(GEAR).map(([key,name])=>option(key,name,key===ui.exerciseGear)).join("")+'</select></label>'+
    '<button type="submit" class="button ghost">Axtar</button></form><p class="muted results-count">'+shown.length+' nəticə</p>'+
    (shown.length?'<div class="exercise-grid">'+shown.map(move=>'<article class="saved-card"><button type="button" class="photo-button" data-action="move" '+data("id",move.id)+' aria-label="'+h(move.name)+'">'+photo(move.image)+'</button>'+
      '<div class="saved-card-inner"><h2>'+h(move.name)+'</h2><p class="muted">'+h(move.primary.map(key=>MUSCLES[key]).join(" · "))+'</p>'+
      '<div class="chips">'+chip(difficulties[move.difficulty])+chip(labelGear(move.gear))+'</div>'+
      act("Texnikaya bax","move",data("id",move.id),"ghost")+'</div></article>').join("")+'</div>':blank("Hərəkət tapılmadı","Axtarış sözünü və filtrləri dəyiş."));
}
function equipmentView() {
  return page("Avadanlıqlar","Məşq şəraiti hər proqramın avadanlıq seçimini müəyyən edir.")+
    section("Hazır şəraitlər",presetButtons("", "preset-gear"))+
    '<div class="plan-grid place-grid">'+Object.entries(PLACES).map(([key,label])=>'<form class="panel section-panel equipment-form" '+data("place",key)+'>'+
    '<div class="page-row"><h2>'+h(label)+'</h2>'+(state.place===key?chip("Seçilib","check"):"")+'</div>'+
    '<label class="switch-label"><input type="checkbox" data-change="no-equipment" '+data("place",key)+(state.equipment[key].length?"":" checked")+'> No Equipment</label>'+
    Object.entries(GEAR).map(([gear,name])=>'<label class="switch-label"><input type="checkbox" name="gear" value="'+gear+'" '+(state.equipment[key].includes(gear)?"checked":"")+'> '+h(name)+'</label>').join("")+
    '<button class="button '+(state.place===key?"ghost":"primary")+'" type="submit">Yadda saxla və seç</button></form>').join("")+'</div>';
}
function settingsView() {
  const p=state.profile;
  return page("Parametrlər","Profil və məşq seçimlərini tənzimlə.")+
    '<div class="generator-grid"><section class="panel section-panel"><h2>Məşq profili</h2><form class="stack" id="profile-form">'+
    '<div class="input-grid"><label>Boy (sm)<input required type="number" name="height" min="80" max="250" value="'+p.height+'"></label>'+
    '<label>Çəki (kq)<input required type="number" inputmode="decimal" name="weight" min="20" max="400" step="0.1" value="'+p.weight+'"></label>'+
    '<label>Həftədə məşq sayı<input required type="number" name="weekly" min="1" max="7" value="'+p.weekly+'"></label>'+
    '<label>Hədəf müddət (dəq.)<input required type="number" name="duration" min="15" max="120" value="'+p.duration+'"></label></div>'+
    '<label>Hazırlıq səviyyəsi<select name="level">'+["Başlanğıc","Orta","İrəli"].map(level=>option(level,level,p.level===level)).join("")+'</select></label>'+
    '<label>Məqsəd<input name="focus" maxlength="200" value="'+h(p.focus)+'"></label>'+
    '<label>Yorğunluq<select name="fatigue">'+scaleOptions(p.fatigue)+'</select></label>'+
    '<label class="switch-label"><input type="checkbox" name="sound" '+(p.sound?"checked":"")+'> Taymer səsi</label>'+
    '<label class="switch-label"><input type="checkbox" name="keepAwake" '+(p.keepAwake?"checked":"")+'> Aktiv məşq zamanı ekranı açıq saxla</label>'+
    '<button type="submit" class="button primary">Parametrləri saxla</button></form></section>'+
    '<aside class="stack">'+section("Ehtiyat nüsxə",'<p class="muted">Planları, tarixçəni, profili və avadanlığı JSON faylı ilə başqa brauzerə keçirə bilərsən.</p><div class="form-actions">'+
    act("JSON ixrac et","backup","","primary")+act("JSON idxal et","import","","ghost")+'</div><input type="file" id="restore-file" accept=".json,application/json" hidden>')+
    section("Oflayn məşq",'<p class="muted" id="offline-info">'+h(ui.offlineStatus)+'</p>'+act("Oflayn faylları hazırla","offline","","ghost"))+
    section("Hərəkət seçimləri",'<p class="muted"><b>Bəyəndiklərin</b> · '+h(p.likes.map(key=>EXERCISES[key]?.name).filter(Boolean).join(", ")||"Seçilməyib")+'</p>'+
    '<p class="muted"><b>Qaçındıqların</b> · '+h(p.dislikes.map(key=>EXERCISES[key]?.name).filter(Boolean).join(", ")||"Seçilməyib")+'</p>'+act("Hərəkətlərə bax","go",data("view","hereketler"),"ghost"))+'</aside></div>';
}

const bodyContours = [
  ["chest","M40 38 Q50 33 59 41 L59 61 43 60 34 50Z M61 41 Q71 33 80 38 L86 50 77 60 61 61Z"],
  ["shoulders","M35 38 Q25 40 22 57 L33 60 40 46Z M85 38 Q95 40 98 57 L87 60 80 46Z"],
  ["biceps","M23 57 L33 60 29 82 21 81Z M97 57 L87 60 91 82 99 81Z"],
  ["core","M43 62 L59 64 77 62 75 85 70 96 60 104 50 96 45 85Z"],
  ["quads","M45 90 59 105 55 137 50 152 40 149 36 131 37 110Z M75 90 61 105 65 137 70 152 80 149 84 131 83 110Z"],
  ["calves","M40 155 50 154 49 177 47 195 40 195 37 175Z M80 155 70 154 71 177 73 195 80 195 83 175Z"],
  ["grip","M20 82 29 84 24 105 18 111 16 101Z M100 82 91 84 96 105 102 111 104 101Z"]
];
const backContours = [
  ["shoulders",bodyContours[1][1]],["triceps",bodyContours[2][1]],["grip",bodyContours[6][1]],
  ["back","M42 37 58 36 60 53 62 36 78 37 86 49 77 68 69 75 61 69 58 62 53 76 43 69 34 49Z"],
  ["lowerback","M49 72 59 65 70 72 74 84 63 90 57 90 46 84Z"],
  ["glutes","M44 86 56 91 59 101 53 111 40 109 35 101Z M76 86 64 91 61 101 67 111 80 109 85 101Z"],
  ["hamstrings","M38 109 55 113 55 127 50 150 41 149 36 131Z M82 109 65 113 65 127 70 150 79 149 84 131Z"],
  ["calves",bodyContours[5][1]]
];
const silhouette="M47 26 Q40 17 46 8 Q51 0 60 1 Q69 0 74 8 Q80 17 73 26 L69 32 Q91 33 97 45 L104 77 110 107 105 119 99 121 95 111 90 91 85 75 84 93 87 109 86 136 82 155 86 178 83 194 92 202 91 207 72 207 70 197 68 184 66 159 65 139 60 117 55 139 54 159 52 184 50 197 48 207 29 207 28 202 37 194 34 178 38 155 34 136 33 109 36 93 35 75 30 91 25 111 21 121 15 119 10 107 16 77 23 45 Q29 33 51 32Z";
function muscleMap(load,subtitle) {
  const drawing=(side,paths)=>'<figure><svg class="body-map" viewBox="0 0 120 210" role="img" aria-label="'+side+' · əzələlərin yükü"><path class="body-outline" d="'+silhouette+'"/>'+
    paths.map(([key,path])=>'<path class="heat-'+loadLevel(load[key]||0)+'" d="'+path+'"><title>'+h(MUSCLES[key]+' · '+["Birbaşa işlənməyib","Az","Orta","Yüksək"][loadLevel(load[key]||0)])+'</title></path>').join("")+
    '</svg><figcaption>'+side+'</figcaption></figure>';
  return '<div class="map-layout"><div class="body-pair">'+drawing("Ön",bodyContours)+drawing("Arxa",backContours)+'</div><div class="map-key">'+
    '<p class="muted">'+h(subtitle)+'</p><div class="legend">'+["Birbaşa işlənməyib","Az","Orta","Yüksək"].map((label,i)=>'<span><i class="heat-'+i+'"></i>'+label+'</span>').join("")+'</div>'+
    '<div class="heat-list">'+Object.entries(load).filter(([,value])=>value>0).sort((a,b)=>b[1]-a[1]).map(([name,value])=>'<div><span>'+h(MUSCLES[name])+'</span><i class="heat-'+loadLevel(value)+'"></i><span>'+["","Az","Orta","Yüksək"][loadLevel(value)]+'</span></div>').join("")+'</div>'+
    '<p class="muted">Təkrar, müddət və çəkiyə əsaslanan təxmini model. Köməkçi əzələlərə daha az yük yazılır.</p></div></div>';
}
function historyView() {
  return page("Məşq tarixçəsi","Plan və faktiki nəticələr hər məşq üçün ayrıca saxlanılır.")+
    (state.history.length?'<div class="history-list">'+state.history.map(record=>{
      const count=record.actual?.reduce((sum,row)=>sum+(row.skipped?0:totalReps(row)),0);
      return '<article class="record"><div><h2>'+h(titleText(record.plan))+'</h2><p class="muted">'+h(dateText(record.date))+' · '+record.blocks+
      ' blok · '+timeText(record.elapsed)+(count===undefined?"":" · "+count+" faktiki təkrar")+(record.completed===false?" · Yarımçıq":"")+'</p></div>'+
      '<div class="record-buttons">'+act("Nəticəyə bax","record",data("id",record.id),"ghost")+act("Yenidən istifadə et","reuse",data("id",record.id))+'</div></article>';
    }).join("")+'</div>':blank("Hələ məşq qeydi yoxdur","İlk məşqinin nəticəsini saxlayanda burada görünəcək.",act("Bugünkü məşq","go",data("view","mesq"),"primary")));
}
function calendarMarkup(records) {
  const current=Date.now();
  const [year,month,day]=todayKey(current).split("-").map(Number);
  const anyDay=Date.UTC(year,month-1,day,12);
  const viewed=new Date(ui.calendarMode==="month" ? Date.UTC(year,month-1+ui.calendarOffset,1,12) : anyDay+ui.calendarOffset*7*86400000);
  const dayMs=86400000;
  const y=viewed.getUTCFullYear();
  const m=viewed.getUTCMonth();
  const mondayOffset=(viewed.getUTCDay()+6)%7;
  const first=viewed.getTime()-mondayOffset*dayMs;
  const size=ui.calendarMode==="month"?Math.ceil((mondayOffset+new Date(Date.UTC(y,m+1,0)).getUTCDate())/7)*7:7;
  const byDay={};
  for (const record of records) {
    const key=todayKey(record.date);
    byDay[key]=(byDay[key]??0)+1;
  }
  const labels=["B.e.","Ç.a.","Çər.","C.a.","Cüm.","Şən.","Baz."];
  return '<div class="page-row calendar-tools"><div class="chips">'+act("Həftə","calendar-mode",data("id","week"),ui.calendarMode==="week"?"selected":"ghost")+
    act("Ay","calendar-mode",data("id","month"),ui.calendarMode==="month"?"selected":"ghost")+'</div><div class="chips">'+
    act("Əvvəlki","calendar-prev","","ghost")+act("Sonrakı","calendar-next","","ghost")+'</div></div>'+
    '<p class="muted calendar-title">'+(ui.calendarMode==="month"?months[m]+" "+y:
      h(dateText(first).split(",")[0])+" – "+h(dateText(first+6*dayMs).split(",")[0]))+'</p><div class="calendar">'+
    labels.map(label=>'<div class="calendar-label">'+label+'</div>').join("")+
    Array.from({length:size},(_,i)=>{
      const date=new Date(first+i*dayMs);
      const key=todayKey(date.getTime());
      const minutes=byDay[key]??0;
      return '<div class="calendar-day'+(minutes?' logged':'')+(key===todayKey(current)?' today':'')+(ui.calendarMode==="month"&&date.getUTCMonth()!==m?' off':'')+'">'+
        '<b>'+date.getUTCDate()+'</b>'+(minutes?'<span class="muted">'+minutes+' məşq</span>':"")+'</div>';
    }).join("")+'</div>';
}
function statCard(title,value,symbol) {
  return '<div class="panel stat-card"><span>'+icon(symbol)+h(title)+'</span><strong>'+h(value)+'</strong></div>';
}
function statsView() {
  const summary=summarizeRecords(state.history);
  const weekly=state.history.filter(row=>row.date>Date.now()-7*86400000);
  const weights=[...state.profile.weightLog].sort((a,b)=>a.date.localeCompare(b.date));
  const progress=[...summary.progress.entries()].sort((a,b)=>b[1].lastDate-a[1].lastDate);
  const weightRows=weights.length?'<div class="weight-history">'+weights.slice(-12).map(row=>'<div><span>'+h(row.date)+'</span><strong>'+h(row.weight)+' kq</strong></div>').join("")+'</div>':'<p class="muted">İlk ölçünü Parametrlərdən saxla.</p>';
  const delta=weights.length>1?weights.at(-1).weight-weights[0].weight:null;
  const fatigue=state.history.filter(row=>row.fatigue).slice(0,7);
  return page("Statistika","Faktiki məşq qeydlərinə əsaslanan göstəricilər.")+
    '<div class="stats-grid">'+statCard("Tamamlanan məşqlər",summary.count,"check")+
    statCard("Ümumi məşq vaxtı",Math.floor(summary.duration/60000)+" dəq.","clock")+
    statCard("Faktiki təkrarlar",summary.reps,"repeat")+
    statCard("Təxmini aktiv kalori",summary.calorieCount?summary.calorieLow+"–"+summary.calorieHigh+" kkal":"—","bolt")+'</div>'+
    '<div class="stats-layout">'+section("Məşq təqvimi",calendarMarkup(state.history))+
    section("Bədən çəkisi",'<p class="current-weight">'+h(state.profile.weight)+' kq</p>'+
    (delta!==null?'<p class="muted">İlk ölçüdən '+(delta>0?"+":"")+h(Number(delta.toFixed(1)))+' kq</p>':"")+weightRows+
    act("Çəki qeyd et","go",data("view","parametrler"),"ghost"))+'</div>'+
    section("Son 7 gündə əzələ yükü",muscleMap(muscleLoad(weekly.flatMap(row=>row.actual??[])),"Faktiki hərəkətlər əsasında"))+
    section("Hərəkətlər üzrə inkişaf və rekordlar",progress.length?
      '<div class="table-scroll"><table><thead><tr><th>Hərəkət</th><th>İlk / son çəki</th><th>Ən ağır çəki</th><th>Ən çox təkrar və ya vaxt</th><th>Cəmi təkrar</th></tr></thead><tbody>'+
      progress.map(([key,s])=>'<tr><th>'+h(EXERCISES[key].name)+'</th><td>'+s.firstWeight+' / '+s.lastWeight+' kq</td><td>'+h(formatWeight({weight:s.maxWeight,implements:s.implements}))+
      '</td><td>'+h(s.maxSeconds?s.maxSeconds+" san.":s.maxReps+" təkrar")+'</td><td>'+s.reps+'</td></tr>').join("")+'</tbody></table></div>':'<p class="muted">Faktiki hərəkətləri qeyd etdikdə burada görünəcək.</p>')+
    section("Məşqdən sonrakı yorğunluq",fatigue.length?'<div class="weight-history">'+fatigue.map(row=>'<div><span>'+h(dateText(row.date))+'</span><strong>'+row.fatigue+' / 5</strong></div>').join("")+'</div>':'<p class="muted">Məşqi bitirəndə 1–5 arasında yorğunluq səviyyəni seç.</p>')+
    '<p class="muted">Aktiv kalori intervalı məşq vaxtı, həmin gündəki bədən çəkisi və qeyd etdiyin intensivliyə əsaslanır.</p>';
}

function exerciseDetail(move,row) {
  const selected=state.profile.likes.includes(move.id)?"like":state.profile.dislikes.includes(move.id)?"dislike":"";
  const swaps=alternatives(move,state.equipment[state.place]);
  return photo(move.image,move.name,"dialog-photo")+
    (move.id==="plate-around"?'<p class="notice">Məşqçi ilə dəqiq texnikanı təsdiqlə. Bu hərəkət avtomatik generatora daxil edilmir.</p>':"")+
    (row?'<div class="chips">'+chip(formatWeight(row),"weight")+chip(formatCount(row),"repeat")+'</div>':"")+
    '<p>'+h(row?.tip||move.technique)+'</p><dl class="detail-list"><dt>Əsas əzələlər</dt><dd>'+h(move.primary.map(key=>MUSCLES[key]).join(", "))+
    '</dd><dt>Köməkçi əzələlər</dt><dd>'+h(move.secondary.map(key=>MUSCLES[key]).join(", "))+
    '</dd><dt>Avadanlıq</dt><dd>'+h(labelGear(move.gear))+'</dd><dt>Çətinlik</dt><dd>'+h(difficulties[move.difficulty])+
    '</dd><dt>Kardio yükü</dt><dd>'+h(cardioLabels[move.cardio])+'</dd><dt>Tipik səhvlər</dt><dd>'+h(move.errors)+'</dd></dl>'+
    '<div class="chips">'+act("Bəyənirəm","preference",data("id",move.id)+' data-pref="like"',selected==="like"?"selected":"ghost")+
    act("Qaçınıram","preference",data("id",move.id)+' data-pref="dislike"',selected==="dislike"?"selected":"ghost")+'</div>'+
    (swaps.length?'<h3>Alternativlər</h3><div class="chips">'+swaps.map(other=>act(other.name,"move",data("id",other.id),"ghost")).join("")+'</div>':"");
}
function recordDetail(record) {
  const workoutPlan=record.plan;
  const counts=record.actual?.reduce((sum,row)=>sum+(row.skipped?0:totalReps(row)),0);
  const range=energyRange(record.elapsed/60000,record.weight,record.rating);
  let block=0;
  return '<p class="muted">'+h(dateText(record.date))+' · '+timeText(record.elapsed)+' · '+record.blocks+' faktiki blok'+(counts===undefined?"":" · "+counts+" təkrar")+'</p>'+
    (range?'<p>Təxmini aktiv kalori · '+range[0]+'–'+range[1]+' kkal</p>':"")+
    (record.fatigue?'<p>Yorğunluq · '+record.fatigue+' / 5</p>':"")+
    (record.note?'<p class="record-note"><strong>Qeyd</strong><br>'+h(record.note)+'</p>':"")+
    '<details class="panel detail-fold"><summary>Plan · '+workoutPlan.blocks+' blok</summary>'+
    '<div class="simple-rows">'+workoutPlan.steps.map(row=>'<div><strong>'+h(exerciseName(row))+'</strong><span>'+h(formatCount(row)+" · "+formatWeight(row))+'</span></div>').join("")+'</div></details>'+
    (record.actual!==null?'<details class="panel detail-fold" open><summary>Faktiki hərəkətlər</summary><div class="simple-rows">'+(record.actual.length?record.actual.map(row=>{
      const header=row.block!==block?'<h3>Blok '+row.block+'</h3>':"";
      block=row.block;
      return header+'<div><strong>'+h(exerciseName(row))+'</strong><span>'+h(row.skipped?"Keçildi":formatCount(row)+" · "+formatWeight(row))+'</span></div>';
    }).join(""):'<p>Heç bir hərəkət qeydə alınmayıb.</p>')+'</div></details>':
      '<p class="notice">Bu köhnə qeyddə bloklar və vaxt saxlanılıb. Faktiki təkrarlar ayrıca qeyd edilməyib.</p>')+
    (record.actual?.length?muscleMap(muscleLoad(record.actual),"Faktiki təxmini yük"):"")+
    '<div class="form-actions">'+act("Yenidən istifadə et","reuse",data("id",record.id),"primary")+'</div>';
}
