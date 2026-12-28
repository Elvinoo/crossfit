"use strict";

const MUSCLES = {chest:"Sinə", shoulders:"Çiyinlər", biceps:"Biseps", triceps:"Triseps", back:"Kürək", lowerback:"Bel", core:"Qarın və gövdə", quads:"Ön bud", hamstrings:"Arxa bud", glutes:"Omba", calves:"Baldır", grip:"Tutma və ön qol"};
const GEAR = {bar:"Barbell", db:"Dumbbell", plate:"Weight Plate", kb:"Kettlebell", bench:"Bench", bag:"Boxing Bag", band:"Resistance Band", pull:"Pull-up Bar"};
const PLACES = {gym:"İdman zalı",home:"Ev",region:"Rayon",village:"Kənddə məşq",outside:"Açıq hava"};
const difficulties = ["","Yüngül","Orta","Çətin"];
const cardioLabels = ["","Az","Orta","Yüksək"];
const FAMILIES = {
  squat:["quads glutes","core hamstrings","Dabanların qalxması, dizlərin içəri yığılması."],
  hinge:["hamstrings glutes","back lowerback core grip","Belin yuvarlaqlaşması, ağırlığın bədəndən uzaqlaşması."],
  lunge:["quads glutes","hamstrings core calves","Ön dizin içəri əyilməsi və tarazlığın itməsi."],
  push:["chest triceps","shoulders core","Ombanın sallanması və dirsəklərin həddən artıq açılması."],
  row:["back biceps","shoulders grip core","Gövdəni fırlatmaq və çəkini sürətlə dartmaq."],
  press:["shoulders triceps","core","Belin həddən artıq arxaya əyilməsi."],
  arms:["biceps","grip","Dirsəklərin hərəkət etməsi və ağırlığı yelləmək."],
  raise:["shoulders","core grip","Ağırlığı dartıb atmaq və çiyinləri qulaqlara qaldırmaq."],
  bridge:["glutes hamstrings","core","Ombanı qaldırarkən belin həddən artıq əyilməsi."],
  calf:["calves","core","Topuğu nəzarətsiz buraxmaq və dizlə təkan vermək."],
  abs:["core","quads","Boynu çəkmək və hərəkəti sürətlə bitirmək."],
  plank:["core","shoulders glutes","Ombanın sallanması və nəfəsi saxlamaq."],
  cardio:["quads calves","core glutes","Yerə sərt enmək və duruş pozulduqda tempi saxlamaq."],
  boxing:["shoulders","core triceps calves","Biləyi bükmək və dirsəyi zərbədə kilidləmək."],
  carry:["grip core","back shoulders calves","Gövdənin yana əyilməsi və həddən uzun addımlar."],
  pull:["back biceps","grip core shoulders","Ayaqları yelləmək və çiyin nəzarətini itirmək."],
  mobility:["core","back shoulders","Hərəkəti məcbur etmək və nəfəsi saxlamaq."]
};
const LEGACY_DETAILS = {
  "boxing":["Shadow Boxing (Jab + Cross)","boxing","",1,2],
  "barbell-row":["Barbell Row","row","bar",2,1],
  "plate-squat":["Plate Squat","squat","plate",2,2],
  "calf-raise":["Standing Plate Calf Raise","calf","plate",1,1],
  "incline-pushup":["Incline Push-up","push","bench",1,1],
  "stiff-bar":["Barbell Romanian Deadlift","hinge","bar",2,1,"classic-1"],
  "bench-press":["Barbell Bench Press","push","bar bench",2,1,"weights-11"],
  "step-up":["Dumbbell Step-up","lunge","db bench",2,2,"classic-2"],
  "dead-bug":["Dead Bug","abs","",1,1,"conditioning-8"],
  "chest-row":["Chest-Supported Dumbbell Row","row","db bench",2,1,"classic-3"],
  "farmer":["Dumbbell Farmer’s Carry","carry","db",2,2,"weights-12"],
  "pushup":["Push-up","push","",2,1,"coach-2"],
  "stiff-dumbbell":["Dumbbell Romanian Deadlift","hinge","db",2,1,"weights-2"],
  "floor-press":["Dumbbell Floor Press","push","db",2,1,"weights-3"],
  "lunge":["Dumbbell Reverse Lunge","lunge","db",2,2,"more-11"],
  "single-row":["Single-Arm Dumbbell Row","row","db bench",2,1,"weights-7"],
  "bridge":["Dumbbell Glute Bridge","bridge","db",1,1,"classic-4"],
  "boxing-timed":["Shadow Boxing (Timed)","boxing","",1,2,"classic-5"]
};

const EXTRA_MOVES = `
air-squat|Air Squat|squat||1|2|coach-1|Ayaqları çiyin enində aç, ombanı aşağı və arxaya apar, dabanlardan itələyib qalx.
plate-front|Plate Front Raise|raise|plate|2|1|coach-3|Diski iki əllə tut və dirsəkləri yumşaq saxlayıb çiyin hündürlüyünə qaldır.
plate-press|Plate Shoulder Press|press|plate|2|1|coach-4|Diski sinə önündən başın üzərinə qaldır, qarını gərgin və qabırğaları aşağı saxla.
curl-bar|Barbell Biceps Curl|arms|bar|2|1|coach-5|Ştanqı ovuc yuxarı tutuşla qaldır, dirsəkləri gövdəyə yaxın və sabit saxla.
toe-touch|Standing Toe Touch|hinge||1|1|refine-6|Dizləri yumşaq saxla, ombadan əyilib əlinlə ayaq ucuna doğru uzan və düzəl.
burpee|Burpee (No Push-up)|cardio||2|3|coach-7|Oturub əlləri yerə qoy, ayaqları plank vəziyyətinə apar, geri gətir və qalx. Sinə yerə endirilmir.|quads glutes core|shoulders calves
situp|Sit-up|abs||2|1|coach-8|Dizləri bük, kürəyi yerdən qaldırıb otur və nəzarətlə geri en.
plate-around|Plate Around Head|raise|plate|3|1||Arxiv qeydində disk baş ətrafında hər iki istiqamətdə aparılır. İcra trayektoriyasını və uyğun çəkini məşqçi ilə təsdiqlə.
press-bar|Barbell Shoulder Press|press|bar|2|1|coach-9|Ştanqı çiyinlərdən baş üzərinə düz xətt üzrə itələ, ayaqları sabit saxla.
renegade|Renegade Row|row|db|3|2|coach-10|İki sabit qantel üzərində plank qur, ayaqları aralı saxla və bir qanteli ombaya doğru çək.|back core|biceps shoulders grip
bicycle|Bicycle Crunch|abs||2|2|coach-11|Dizləri növbə ilə qarşı dirsəyə yaxınlaşdır, çiyinləri gövdədən fırlat.
jump-squat|Jump Squat|squat||3|3|body-1|Çömbəlmədən yuxarı sıçra və yumşaq dizlərlə başlama duruşuna en.
reverse-lunge|Reverse Lunge|lunge||1|2|body-2|Bir addım arxaya at, ön ayaqdan itələnib başlanğıca qayıt.
forward-lunge|Forward Lunge|lunge||2|2|body-3|Önə addımla, dizi nəzarətlə bük və ön ayaqla geri itələ.
lateral-lunge|Lateral Lunge|lunge||2|2|body-4|Yana addımla, həmin dizdə otur və digər ayağı düz saxla.
bulgarian|Bulgarian Split Squat|lunge|bench|3|2|body-5|Arxa ayağın üstünü skamyaya qoy, çəkini ön ayaqda saxlayaraq aşağı en.
box-pistol|Box Pistol Squat|squat|bench|3|2|body-6|Bir ayaq üstündə ombanı skamyaya endir və həmin ayaqdan qalx.
glute-bridge|Glute Bridge|bridge||1|1|body-7|Dabanları yerə bas və ombanı qaldırıb qısa saxla.
single-calf|Single-Leg Calf Raise|calf||2|1|refine-1|Bir ayaqda dayan, dabanı nəzarətlə qaldırıb endir.
wall-sit|Wall Sit|squat||1|1|body-9|Kürəyi divara söykə və dizləri büküb vəziyyəti saxla.
good-morning|Bodyweight Good Morning|hinge||1|1|body-10|Əllər sinədə, dizləri az bük və ombanı arxaya apar.
walking-lunge|Walking Lunge|lunge||2|2|body-11|Ardıcıl ön addımlar at, hər addımda dizləri nəzarətlə bük.
side-leg|Side-Lying Leg Raise|bridge||1|1|body-12|Yan üstə uzan, yuxarı ayağı bədəni döndərmədən qaldır.|glutes|core
mountain|Mountain Climber|plank||2|3|conditioning-1|Hündür plankdan dizləri növbə ilə sinəyə çək, ombanı sabit saxla.
jack|Jumping Jack|cardio||1|3|conditioning-2|Ayaqları yana açıb əlləri baş üzərinə apar, yumşaq en.
step-jack|Step Jack|cardio||1|2|refine-5|Sıçramadan bir ayağı yana aç və qolları yuxarı apar.
knees|High Knees|cardio||2|3|conditioning-4|Dizləri növbəli qaldır, kiçik addımlarla və dik duruşda get.
fast-feet|Fast Feet|cardio||2|3|conditioning-5|Yüngül yarıoturuşda kiçik və sürətli addımlar at.
skater|Skater Hop|lunge||3|3|conditioning-6|Yana sıçra və bir ayağa sakit en, digər ayağı arxadan keçir.
bear|Bear Crawl|plank||2|2|conditioning-7|Dizləri yerdən azca qaldır və qarşı qol-ayaqla qısa addımla.
plank|Forearm Plank|plank||1|1|conditioning-9|Dirsəkləri çiyin altına qoy, bədəni düz xəttdə saxla.
side-plank|Side Plank|plank||2|1|conditioning-10|Dirsək çiyin altında, ombanı qaldırıb yan xətti düz saxla.
hollow|Hollow Body Hold|plank||3|1|conditioning-11|Bel yerdə qalmaqla çiyinləri və ayaqları azca qaldır.
shoulder-tap|Plank Shoulder Tap|plank||2|2|refine-4|Plankda bir əllə qarşı çiyinə toxun, ombanı döndərmə.
goblet-db|Dumbbell Goblet Squat|squat|db|2|2|weights-1|Bir qanteli sinədə şaquli tutaraq dabanlar üstündə çömbəl.
shoulder-db|Dumbbell Shoulder Press|press|db|2|1|weights-4|Qantelləri çiyindən yuxarı itələ, gövdəni sabit saxla.
hammer|Dumbbell Hammer Curl|arms|db|1|1|weights-5|Ovuclar bir-birinə baxmaqla qantelləri dirsəkdən bükərək qaldır.
lateral-db|Dumbbell Lateral Raise|raise|db|2|1|weights-6|Dirsəkləri az büküb qolları iki yana çiyin hündürlüyünə qaldır.
swing|Kettlebell Swing (Russian)|hinge|kb|3|3|weights-8|Ombanı güclə irəli gətir, ağırlığı sinə hündürlüyünə qədər sərbəst hərəkət etdir.
sumo-kb|Kettlebell Sumo Deadlift|hinge|kb|2|1|weights-9|Ayaqları geniş qoy, ağırlığı iki ayaq arasından sabit kürəklə qaldır.
deadlift|Barbell Deadlift|hinge|bar|3|2|weights-10|Ayaqlardan itələn, ştanqı bədənə yaxın apar və yuxarıda dik dayan.
pullup|Pull-up|pull|pull|3|2|classic-6|Üstdən tut, çiyinləri aşağı çək və çənəni turnikə yaxınlaşdır.
chinup|Chin-up|pull|pull|3|2|classic-7|Ovuclar özünə baxmaqla tut, dirsəkləri gövdəyə çək.
band-row|Resistance Band Row|row|band|1|1|classic-8|Bərkidilmiş rezini iki əllə tut və dirsəkləri qabırğalara çək.
incline-db|Incline Dumbbell Press|push|db bench|2|1|classic-9|Maili skamyada qantelləri sinənin üst hissəsi boyunca itələ.
reverse-fly|Dumbbell Reverse Fly|raise|db|2|1|classic-10|Ombadan əyil, dirsəklər az bükülü ikən qolları yana aç.|shoulders back|core grip
triceps-db|Dumbbell Overhead Triceps Extension|press|db|2|1|classic-11|Bir qanteli iki əllə baş üzərində tut, dirsəkləri sabit saxlayaraq bük və aç.|triceps|shoulders core
heel-tap|Heel Tap|abs||1|1|classic-12|Dizlər bükülü uzan, çiyinləri az qaldır və növbəli dabanlara toxun.
goblet-kb|Kettlebell Goblet Squat|squat|kb|2|2|more-1|Ağırlığı tutacağından sinənə yaxın tut və çömbəl.
row-kb|Single-Arm Kettlebell Row|row|kb bench|2|1|more-2|Bir əli skamyaya qoy, ağırlığı digər əllə ombaya doğru çək.
press-kb|Kettlebell Strict Press|press|kb|3|1|more-3|Ağırlığı bir tərəfdən çiyin önündən yuxarı itələ və qabırğaları aşağı saxla.
carry-kb|Kettlebell Suitcase Carry|carry|kb|2|2|more-4|Ağırlığı bir tərəfdən asılı tut və gövdəni dik saxlayaraq yeriyə başla.
rack-kb|Kettlebell Front Rack Carry|carry|kb|2|2|more-5|Ağırlığı dirsək bükülü çiyin yanında saxlayaraq dik yeri.
band-walk|Resistance Band Lateral Walk|lunge|band|1|1|more-6|Rezini dizlərin üstünə tax, yarıoturuşda yana qısa addımlar at.|glutes|quads core
band-pull|Resistance Band Pull-Apart|raise|band|1|1|more-7|Rezini çiyin səviyyəsində tut, dirsəkləri elastik saxlayaraq qolları yana aç.|shoulders back|grip
band-curl|Resistance Band Biceps Curl|arms|band|1|1|more-8|Rezinin üzərinə bas və dirsəkləri sabit saxlayıb əlləri çiyinlərə çək.
push-press|Barbell Push Press|press|bar|3|3|more-9|Dizləri qısa bük, ayaqlardan təkan alaraq ştanqı baş üzərinə itələ.
front-db|Dumbbell Front Raise|raise|db|2|1|more-10|Qantelləri növbəli və ya birlikdə çiyin hündürlüyünə qədər önə qaldır.
single-rdl|Single-Leg Dumbbell Romanian Deadlift|hinge|db|3|1|more-12|Bir ayağını arxaya uzat, ombanı döndərmədən qanteli ön ayağa sarı endir.
bird|Bird Dog|plank||1|1|mobil-1|Dörd dayaqdan qarşı qol və ayağı eyni vaxtda uzat, beli sabit saxla.
cat-cow|Cat–Cow|mobility||1|1|mobil-2|Dörd dayaqda kürəyi nəfəs ritmində yüngül yuvarlaqlaşdır və aç.
leg-raise|Lying Leg Raise|abs||2|1|mobil-3|Düz ayaqları birlikdə qaldır və bel yerdə qalana qədər endir.
reverse-crunch|Reverse Crunch|abs||2|1|mobil-4|Dizləri sinəyə çək, çanağı yerdən azca qaldır.
hip-stretch|Kneeling Hip Flexor Stretch|mobility||1|1|mobil-5|Bir diz yerdə, gövdəni dik saxla və ombanı yüngül önə apar.|quads|glutes core
thoracic|Quadruped Thoracic Rotation|mobility||1|1|mobil-6|Bir əli baş arxasına qoy və dirsəyi gövdə ilə birlikdə yuxarı aç.|back|shoulders core
pike|Pike Push-up|press||3|2|mobil-7|Ombanı yuxarı qaldır, dirsəkləri büküb başı əllərə yaxın endir.
walk|Brisk Walk|cardio||1|1|mobil-8|Dik duruşla, sabit orta addımlarla yeri.
box-tap|Bench Toe Tap|cardio|bench|1|2|mobil-9|Ayaq uclarını növbəli şəkildə alçaq, sabit səthə toxundur.
torso|Standing Torso Rotation|mobility||1|1|mobil-10|Ayaqları sabit saxla, gövdəni rahat aralıqda sağa və sola döndər.
side-crunch|Standing Side Crunch|abs||1|1|mobil-11|Dik duruşdan diz və eyni tərəf dirsəyini bir-birinə yaxınlaşdır.
bridge-one|Single-Leg Glute Bridge|bridge||2|1|mobil-12|Bir ayağı uzat, digər dabanı yerə basaraq ombanı qaldır.
pause-squat|Paused Air Squat|squat||2|2|refine-2|Standart çömbəlmənin aşağı nöqtəsində iki saniyə dayan, sonra qalx.
tempo-squat|Tempo Air Squat|squat||2|2|coach-1|Üç saniyəyə aşağı en, aşağıda qısa dayan və normal sürətlə qalx.
tempo-push|Tempo Push-up|push||3|1|coach-2|Üç saniyəyə aşağı en və gövdəni düz saxlayaraq qalx.
wide-push|Wide Push-up|push||2|2|variants-1|Əlləri çiyin enindən bir qədər geniş qoy, dirsəkləri nəzarətlə bük.
diamond|Diamond Push-up|push||3|2|variants-2|Əlləri sinənin altında yaxınlaşdır, dirsəkləri gövdəyə yaxın saxla.|triceps chest|shoulders core
knee-push|Knee Push-up|push||1|1|variants-3|Dizləri yerə qoy, dizdən başa düz xəttlə sinəni endir.
burpee-push|Burpee (With Push-up)|cardio||3|3|variants-4|Planka keçdikdən sonra bir təkan et, ayaqları geri gətir və qalx.|quads glutes chest triceps|core shoulders calves
step-burpee|Step-Back Burpee (No Push-up)|cardio||1|2|refine-8|Ayaqları eyni anda atmaq əvəzinə növbəli arxaya və önə addımla, sonra ayağa qalx.|quads glutes core|shoulders calves
thruster|Dumbbell Thruster|press|db|3|3|variants-5|Qantelləri çiyində tut, çömbəlmədən qalxarkən qantelləri baş üzərinə itələ.|quads glutes shoulders triceps|core
sumo-squat|Sumo Air Squat|squat||1|2|variants-6|Daha geniş ayaq duruşunda dizləri ayaq ucları istiqamətində bük və qalx.
split-squat|Split Squat|lunge||2|2|variants-7|Ayaqları ön-arxa saxla və addım atmadan dizləri büküb qalx.
curtsy|Curtsy Lunge|lunge||2|2|variants-8|Bir ayaqla arxaya və az diaqonal addım at, ön dizi içəri salma.
iso-lunge|Split Squat Hold|lunge||2|1|refine-3|Split duruşda aşağı enib rahat dərinlikdə mövqeni saxla.
calf|Standing Calf Raise|calf||1|1|variants-9|Dizləri düzə yaxın saxla və iki dabanı eyni anda qaldırıb endir.
seated-calf|Seated Calf Raise|calf|bench plate|1|1|variants-10|Skamyada otur, diski dizlərin üstündə möhkəm tut və dabanları qaldır.
plank-high|High Plank|plank||1|1|variants-11|Ovucları çiyin altında saxla, kürək və omba düz xətdə qalsın.
plank-reach|Plank Reach|plank||2|1|variants-12|Plankdan bir əli irəli uzat, çəkini o biri qola sakit ötür.
side-knee|Kneeling Side Plank|plank||1|1|refine-7|Alt dizi bük və dirsək ilə diz dayağında ombanı qaldır.
crunch|Crunch|abs||1|1|accessory-2|Çiyinləri azca qaldır, bədən çəkisini boyunla çəkmə.
curl-db|Dumbbell Biceps Curl|arms|db|1|1|accessory-3|Ovucları yuxarı çevirərək qantelləri dirsəkdən bük, yavaş endir.
curl-reverse|Reverse Barbell Curl|arms|bar|2|1|accessory-4|Ovuclar aşağı baxsın, biləyi düz saxlayaraq ştanqı qaldır.|biceps grip|shoulders
db-suitcase|Dumbbell Suitcase Carry|carry|db|2|2|accessory-5|Qanteli bir əldə tutub gövdəni əymədən yeri.
march|March in Place|cardio||1|1|accessory-6|Növbə ilə dizləri qaldır, qolları addım ritmində hərəkət etdir.
box-bag|Heavy Bag Straight Punches|boxing|bag|2|3|accessory-7|Boks duruşunda kisəyə düz ön və arxa zərbələr vur, biləkləri düz saxla.
box-hook|Shadow Boxing Hooks|boxing||2|2|accessory-8|Çəkisiz yan qarmaq zərbəsini omba və gövdə dönüşü ilə icra et.
emphasis-row|Paused Barbell Row|row|bar|3|1|barbell-row|Ştanqı qabırğalara çək və nəzarətlə endirməzdən əvvəl bir saniyə saxla.
pause-press|Paused Barbell Bench Press|push|bar bench|3|1|weights-11|Ştanq sinəyə çatdıqda qısa dayan, sonra ştanqı hamar itələ.
tempo-bridge|Paused Glute Bridge|bridge||1|1|refine-9|Ombanı yuxarı qaldırıb üç saniyə saxla, sonra nəzarətlə endir.
band-press|Resistance Band Overhead Press|press|band|2|1|accessory-9|Rezinin üzərinə bas və tutacaqları çiyinlərdən baş üzərinə itələ.
bird-hold|Bird Dog Hold|plank||1|1|mobil-1|Qarşı qol və ayaq uzananda mövqeni saxla, çanağı yana çevirmə.
broad|Broad Jump|cardio||3|3|accessory-10|Qollarla sürət alıb önə sıçra, iki ayağa yumşaq en.
cross-crunch|Standing Cross Crunch|abs||1|1|accessory-11|Dizi qarşı dirsəyə doğru qaldır və gövdəni nəzarətlə döndər.
self-curl|Self-Resisted Biceps Curl|arms||1|1|home-extra-1|Bir əllə digər biləyə yüngül müqavimət göstər, işləyən qolu dirsəkdən bük və nəzarətlə endir.
prone-pull|Prone Lat Pull-Down|pull||1|1|home-extra-2|Üzüstə uzan, qolları önə uzat və sinəni azca qaldıraraq dirsəkləri qabırğalara çək.
sphinx|Sphinx Push-up|push||2|1|home-extra-3|Dirsək plankından dirsəkləri açıb ovuclar üzərinə qalx, sonra nəzarətlə geri en.|triceps|shoulders core chest
band-face|Resistance Band Face Pull|row|band|2|1|accessory-12|Rezini üz hündürlüyünə bərkidib əlləri gicgahlara doğru çək.|shoulders back|biceps grip
`.trim();

function makeExercise(id,name,family,gear,difficulty,cardio,image,technique,primary,secondary) {
  const [main,help,errors] = FAMILIES[family];
  return {id,name,family,gear:gear.split(" ").filter(Boolean),difficulty:Number(difficulty),cardio:Number(cardio),
    image:image || "",technique, primary:(primary || main).split(" "),secondary:(secondary || help).split(" "),errors};
}
const exerciseEntries = EXTRA_MOVES.split("\n").map(line => makeExercise(...line.split("|")));
for (const [id,[name,family,gear,difficulty,cardio,image]] of Object.entries(LEGACY_DETAILS)) {
  const original = PLANS.flatMap(plan => plan.moves.flatMap(item => [item,item.alternate])).find(item => item?.image === id);
  exerciseEntries.push(makeExercise(id,name,family,gear,difficulty,cardio,image || id,original.tip));
}
const EXERCISES = Object.fromEntries(exerciseEntries.map(item=>[item.id,item]));
function alternatives(item, gear = Object.keys(GEAR)) {
  return exerciseEntries.filter(move=>move.id!==item.id && move.gear.every(tool=>gear.includes(tool)) &&
    move.id!=="plate-around" && (move.family===item.family || move.primary.some(muscle=>item.primary.includes(muscle))))
    .sort((a,b)=>Number(b.family===item.family)-Number(a.family===item.family) ||
      Math.abs(a.cardio-item.cardio)-Math.abs(b.cardio-item.cardio) ||
      Number(Boolean(b.image))-Number(Boolean(a.image))).slice(0,4);
}

const SOURCES = [
  ["CrossFit","CrossFit","CrossFit · Workout of the Day","https://www.crossfit.com/workout/"],
  ["HWPO Training","Mat Fraser və HWPO Training","HWPO Training · Programs","https://www.hwpotraining.com/programs"],
  ["Mayhem Athlete","Rich Froning və Mayhem Athlete","Beyond the Whiteboard","https://programs.btwb.com/mayhem"],
  ["PRVN Fitness","PRVN Fitness","TrainHeroic Marketplace","https://marketplace.trainheroic.com/brand/prvn-fitness"],
  ["CrossFit Linchpin","CrossFit Linchpin","CrossFit Linchpin","https://crossfitlinchpin.com/"],
  ["Street Parking","Street Parking","Street Parking · Workouts","https://streetparking.com/pages/workouts"],
  ["WODwell","Hər məşqin qeydində göstərilən müəllif","WODwell · WODs","https://wodwell.com/wods/"]
].map(([title,author,source,url])=>({title,author,source,url,permission:"Yalnız keçid · idxal icazəsi təsdiqlənməyib",imported:false}));
