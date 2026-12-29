"use strict";

const assert=require("node:assert/strict");
const {readFileSync,existsSync}=require("node:fs");
const {resolve}=require("node:path");
const {test}=require("node:test");
const vm=require("node:vm");

const deployRoot=existsSync(resolve(__dirname,"../dist/index.html"))?"../dist":"../docs";
const base=resolve(__dirname,deployRoot);
const scripts=["plans","catalog","engine","coach"];
function check(source) {
  const context=vm.createContext({assert,structuredClone});
  for (const name of scripts) vm.runInContext(readFileSync(resolve(base,name+".js"),"utf8"),context);
  return vm.runInContext(source,context);
}

test("Previous and coach programs retain their set totals and current names",()=>{
  check(`
    assert.equal(BASE_PLANS.length,3);
    assert.equal(BASE_PLANS[0].steps.map(totalReps).join(","),"30,12,15,15,15");
    assert.equal(BASE_PLANS[0].warmup,300);
    assert.equal(BASE_PLANS[0].rest,120);
    assert.equal(COACH_PLANS.map(plan=>plan.steps.reduce((sum,row)=>sum+totalReps(row),0)*plan.blocks).join(","),"720,500,528");
    assert.equal(COACH_PLANS[1].archive,true);
    assert.equal(HOME_PLANS.length,4);
    for (const plan of HOME_PLANS) assert.equal(exerciseGear(plan.steps).length,0);
    assert.equal(unsafeSequence(COACH_PLANS[1]),false);
    assert.equal(unsafeSequence({...COACH_PLANS[1],steps:[step("burpee",8),step("thruster",10)]}),true);
    assert.equal(unsafeSequence({...COACH_PLANS[1],steps:[step("thruster",10),step("step-burpee",8)]}),true);
  `);
});

test("Workout state records planned and actual values separately and restores phase timings",()=>{
  check(`
    const base=BASE_PLANS[0];
    const run=createRun(base,1000);
    assert.equal(advanceDue(run,300999),false);
    assert.equal(advanceDue(run,301000),true);
    assert.equal(run.phase,"work");
    assert.equal(wallTime(run,301000),300000);
    recordStep(run,run.plan.steps[0],9,304000);
    assert.equal(totalReps(run.actual[0]),18);
    assert.equal(run.original.steps[0].count,15);
    recordStep(run,run.plan.steps[1],0,306000,true);
    assert.equal(run.actual[1].skipped,true);
    assert.equal(run.actual[1].count,0);
    recordBlock(run,307000);
    assert.equal(run.blocks,1);
    assert.equal(run.phase,"rest");
    togglePause(run,308000);
    assert.equal(stageTime(run,500000),1000);
    togglePause(run,500000);
    assert.equal(advanceDue(run,619000),true);
    assert.equal(run.phase,"work");
    assert.equal(run.blocks,1);
    assert.equal(run.actual.length,base.steps.length);
  `);
});

test("Timer-specific formats handle EMOM, Tabata, AMRAP and For Time",()=>{
  check(`
    const base={...BASE_PLANS[0],blocks:2,warmup:0,cooldown:0,steps:[step("air-squat",10)],work:60,rest:0};
    const emom=createRun({...base,format:"EMOM"},0);
    recordStep(emom,emom.plan.steps[0],7,10000);
    assert.equal(emom.phase,"station-rest");
    assert.equal(stageLength(emom),50000);
    advanceDue(emom,60000);
    assert.equal(emom.blocks,1);
    advanceDue(emom,120000);
    assert.equal(emom.phase,"complete");
    assert.equal(emom.actual[1].skipped,true);
    const tab=createRun({...base,format:"Tabata",work:20,intervalRest:10,steps:[step("plank",20,0,{unit:"sec"})]},0);
    recordStep(tab,tab.plan.steps[0],14,15000);
    assert.equal(stageLength(tab),5000);
    advanceDue(tab,20000);
    assert.equal(tab.phase,"rest");
    assert.equal(stageLength(tab),10000);
    advanceDue(tab,50000);
    assert.equal(tab.phase,"complete");
    assert.equal(tab.actual[0].count,14);
    assert.equal(tab.actual[1].count,0);
    const amrap=createRun({...base,format:"AMRAP",blocks:1,limit:90},0);
    for(let i=1;i<=4;i++) recordBlock(amrap,i*10000);
    assert.equal(amrap.blocks,4);
    assert.equal(amrap.phase,"work");
    advanceDue(amrap,91000);
    assert.equal(amrap.phase,"complete");
    assert.equal(wallTime(amrap,101000),90000);
    const fortime=createRun({...base,format:"For Time",limit:20},0);
    advanceDue(fortime,21000);
    assert.equal(fortime.blocks,0);
    assert.equal(fortime.phase,"complete");
  `);
});

test("Superset rests after pairs and Strength + Conditioning switches segments",()=>{
  check(`
    const base={...BASE_PLANS[0],blocks:2,warmup:0,cooldown:0,steps:[step("air-squat",10),step("pushup",10),step("plank",10,0,{unit:"sec"})],rest:60};
    const superSet=createRun({...base,format:"Superset"},0);
    recordStep(superSet,superSet.plan.steps[0],10,10000);
    assert.equal(superSet.phase,"work");
    recordStep(superSet,superSet.plan.steps[1],10,20000);
    assert.equal(superSet.phase,"station-rest");
    const combined=createRun({...base,format:"Strength + Conditioning",steps:base.steps.map((row,i)=>({...row,segment:i===2?"conditioning":"strength"}))},0);
    recordStep(combined,combined.plan.steps[0],10,10000);
    assert.equal(combined.phase,"work");
    recordStep(combined,combined.plan.steps[1],10,20000);
    assert.equal(combined.phase,"station-rest");
    assert.equal(combined.index,2);
  `);
});

test("Generator respects all exercise equipment presets and requested muscle splits",()=>{
  check(`
    const state=emptyState();
    for(const gear of Object.values(GEAR_PRESETS)) {
      for(const split of Object.values(SPLITS)) {
        const result=generateWorkout(state,split.title,gear,100000,()=>.4);
        assert.ok(result.plan,split.title);
        assert.equal(unsafeSequence(result.plan),false,split.title);
        assert.ok(exerciseGear(result.plan.steps).every(item=>gear.includes(item)),split.title);
        for(const wanted of split.muscles??[]) assert.ok(result.plan.steps.some(row=>EXERCISES[row.exercise].primary.some(key=>wanted.includes(key))),wanted);
      }
    }
    const limited=generateWorkout(state,"Rayondayam, yalnız iki qantelim var.",null,1,()=>.5).plan;
    assert.ok(exerciseGear(limited.steps).every(item=>item==="db"));
    const pyramid=generateWorkout(state,"4 piramida bloku yarat.",null,1,()=>.5).plan;
    assert.equal(pyramid.format,"Pyramid");
    assert.equal(pyramid.blocks,4);
    assert.equal(pyramid.steps[3].exercise,pyramid.steps[5].exercise);
    assert.equal(pyramid.steps[2].exercise,pyramid.steps[6].exercise);
    assert.ok(generateWorkout(state,"Qeyri-adi təngnəfəslik və sinə ağrısı hiss edirəm.").safety);
    state.selected="own-dec26";
    const replacement=generateWorkout(state,"Renegade Row-u Barbell Row ilə əvəz et.",["bar","db"],1,()=>.5).plan;
    assert.equal(replacement.steps.filter(row=>row.exercise==="barbell-row").length,2);
    assert.ok(!replacement.steps.some(row=>row.exercise==="renegade"));
    const duration=generateWorkout(state,"Bu məşqi 45 dəqiqəyə uyğunlaşdır.",["bar","db"],1,()=>.5).plan;
    assert.equal(duration.target,45);
  `);
});

test("History migration, backup and estimates preserve data and weight context",()=>{
  check(`
    const old={selected:"butun-beden",custom:{},history:[{id:"legacy",planId:"butun-beden",date:10,rounds:4,elapsed:750000}]};
    const migrated=legacyState(old);
    assert.equal(migrated.history.length,1);
    assert.equal(migrated.history[0].blocks,4);
    assert.equal(migrated.history[0].actual,null);
    const normal=emptyState();
    normal.plans["home-full"]={...HOME_PLANS[0],blocks:7};
    normal.active=createRun(HOME_PLANS[0],Date.now());
    normal.profile.weightLog=[{date:"2026-12-26",weight:100}];
    const restored=normalizeBackup({data:normal});
    assert.equal(restored.plans["home-full"].blocks,7);
    assert.equal(restored.active.plan.id,HOME_PLANS[0].id);
    assert.equal(restored.active.runningSince,null);
    assert.equal(restored.profile.weightLog[0].weight,100);
    assert.equal(muscleLoad([step("burpee",20)]).chest,0);
    assert.ok(energyRange(50,100,4)[0]>energyRange(25,100,4)[0]);
    assert.ok(energyRange(50,100,4)[1]>energyRange(50,85,4)[1]);
  `);
});

test("All catalog records are valid and referenced illustrations exist",()=>{
  const assets=check(`
    assert.ok(exerciseEntries.length>=100);
    assert.equal(Object.keys(EXERCISES).length,exerciseEntries.length);
    assert.equal(exerciseEntries.filter(row=>!row.image).length,1);
    for(const item of exerciseEntries) {
      assert.ok(item.technique&&item.errors&&item.primary.length&&item.secondary.length);
      for(const label of [...item.primary,...item.secondary]) assert.ok(MUSCLES[label]);
    }
    exerciseEntries.filter(item=>item.image).map(item=>item.image);
  `);
  for(const name of assets) assert.ok(existsSync(resolve(base,"assets",name+".webp")),name);
});

 test("Village convertible set uses a single setup and weight, including pyramid rounds",()=>{
  check(`
    const state=emptyState();
    state.place="village";
    assert.equal(state.equipment.village.join(","),"bar,db,kb,plate");
    for (const random of [0,.3,.6,.9]) for (const split of Object.values(SPLITS)) {
      const {plan}=generateWorkout(state,split.title+" 4 piramida bloku",null,100000,()=>random);
      assert.ok(plan);
      assert.equal(plan.placeContext,"village");
      assert.ok(exerciseGear(plan.steps).length<=1);
      assert.ok(new Set(plan.steps.filter(row=>row.weight>0).map(row=>row.weight)).size<=1);
      assert.equal(unsafeSequence(plan),false);
    }
    const explicit=generateWorkout(state,"Kənddə yalnız qantel ilə 4 blok",null,100000,()=>.5).plan;
    assert.ok(exerciseGear(explicit.steps).every(gear=>gear==="db"));
    const noGear=generateWorkout(state,"Kənddə avadanlıqsız",null,100000,()=>.5).plan;
    assert.equal(exerciseGear(noGear.steps).length,0);
    const old=emptyState(); delete old.equipment.village;
    assert.equal(normalizeBackup(old).equipment.village.join(","),GEAR_PRESETS.village.join(","));
  `);
});

 test("Custom muscle selection targets each selected group and preserves village setup",()=>{
  check(`
    const state=emptyState();
    state.place="village";
    for (const focus of [["chest","back"],["shoulders","back"],["chest","core","biceps"],["quads","shoulders","triceps"]]) for (const random of [0,.3,.7,.99]) {
      const result=generateWorkout(state,"4 piramida bloku",null,100000,()=>random,[],focus);
      assert.ok(result.plan, result.error);
      assert.equal(result.plan.title,focus.map(key=>FOCUS_CHOICES[key]).join(" · "));
      for(const key of focus) assert.ok(result.plan.steps.some(row=>EXERCISES[row.exercise].primary.includes(key)),key);
      assert.ok(exerciseGear(result.plan.steps).length<=1);
      assert.ok(new Set(result.plan.steps.filter(row=>row.weight>0).map(row=>row.weight)).size<=1);
    }
    const gym=generateWorkout({...state,place:"gym"},"",null,100000,()=>.4,[],["chest","back"]).plan;
    assert.equal(gym.title,"Sinə · Kürək");
  `);
});
