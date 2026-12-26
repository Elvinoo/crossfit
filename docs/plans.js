"use strict";

const PLANS = [
  {
    id: "butun-beden",
    title: "Bütün bədən\nüçün məşq",
    type: "Əsas proqram",
    image: "hero",
    rounds: 5,
    warmup: 300,
    rest: 120,
    intro: "Boks, kürək, ayaq və sinə hərəkətləri bir proqramda.",
    warmupText: "2 dəqiqə rahat yeri, 1 dəqiqə çiyinlərini fırlat, 1 dəqiqə çəkisiz oturub-qalx, 1 dəqiqə yüngül boks zərbələri vur.",
    moves: [
      {
        order:"1", image:"boxing", name:"Kölgə boksu · ön və arxa düz zərbə",
        weight:0, count:15, unit:"cüt", bodyweight:true,
        tip:"Boks duruşunda əvvəl ön, sonra arxa əllə düz zərbə vur. Hər zərbədən sonra əli üzünün yanına qaytar. İki zərbə bir cütdür.",
        variants:[[0,10],[0,15],[0,20]]
      },
      {
        order:"2", image:"barbell-row", name:"Əyilərək ştanqı qarına çəkmə",
        weight:20, count:12, unit:"təkrar",
        tip:"Dizlərini azca bük və ombadan önə əyil. Kürəyini düz saxla, ştanqı aşağı qabırğalara doğru çək və sakitcə endir. 20 kq-a qrifin çəkisi daxildir.",
        variants:[[15,10],[20,12],[20,15]]
      },
      {
        order:"3A", image:"plate-squat", name:"Disklə oturub-qalxma",
        weight:10, count:15, unit:"təkrar", group:"disk",
        tip:"Diski sinənə yaxın tut. Dabanları yerdə saxlayaraq otur və qalx. Son təkrardan dərhal sonra diski yerə qoymadan 3B-yə keç.",
        variants:[[5,12],[10,15],[10,18]]
      },
      {
        order:"3B", image:"calf-raise", name:"Ayaq uclarına qalxma",
        weight:10, count:15, unit:"təkrar", group:"disk",
        tip:"Eyni diski sinəndə saxla. Düz yerdə hər iki dabanı qaldır, sonra yavaşca endir.",
        variants:[[5,12],[10,15],[10,18]]
      },
      {
        order:"4", image:"incline-pushup", name:"Skamyada təkan",
        weight:0, count:15, unit:"təkrar", bodyweight:true,
        tip:"Əllərini sabit skamyaya qoy. Başdan dabana düz xətti saxla, sinəni skamyaya yaxınlaşdır və əllərinlə özünü yuxarı itələ.",
        variants:[[0,10,"Daha hündür səth"],[0,15,"Sabit skamya"],[0,18,"Eyni skamya"]]
      }
    ]
  },
  {
    id: "qrifle",
    title: "Qriflə güc məşqi",
    type: "Saxlanmış proqram",
    image: "stiff-bar",
    rounds: 5,
    warmup: 300,
    rest: 120,
    cooldown: 300,
    intro: "Ştanq və qantellə bütün bədən üçün altı hərəkət.",
    warmupText: "2 dəqiqə rahat yeriş, 1 dəqiqə çiyinləri fırlatma, 1 dəqiqə çəkisiz ombanı arxaya aparıb düzəlmə, 1 dəqiqə alçaq pilləyə çəkisiz qalxıb-enmə.",
    cooldownText: "3 dəqiqə getdikcə yavaşla, sonra 2 dəqiqə ayaqlarını və kürəyini rahatca dart.",
    moves: [
      {order:"1",image:"stiff-bar",name:"Ştanqla Rumıniya dartımı",weight:20,count:12,unit:"təkrar",tip:"Dizləri azca bük və ombanı arxaya apar. Ştanqı budlara yaxın saxlayaraq endir, ombanı irəli gətirib düzəl. Saxlanmış planda çəki 20–25 kq-dır."},
      {order:"2",image:"bench-press",name:"Uzanaraq ştanqı sinədən qaldırma",weight:20,count:12,unit:"təkrar",tip:"Ayaqlarını yerə möhkəm bas. Ştanqı nəzarətlə sinəyə endir və yuxarı itələ. Tək məşq edirsənsə və təhlükəsizlik dayağın yoxdursa, yerdə təkanı seç.",alternate:{image:"pushup",name:"Yerdə təkan",weight:0,bodyweight:true,tip:"Əllərini çiyin enində yerə qoy. Bədənini düz saxlayıb sinəni yerə yaxınlaşdır, sonra qollarını aç."}},
      {order:"3",image:"step-up",name:"Pilləyə qalxma",weight:4,count:6,unit:"tərəf",pair:true,implements:2,tip:"Hər əlində bir qantel tut. Bütün ayağını sabit pilləyə qoy və üst ayağınla özünü qaldır. Hər iki ayaqla təkrarla."},
      {order:"4",image:"dead-bug",name:"Uzanaraq qarşı qol və ayağı uzatma",weight:0,count:6,unit:"tərəf",pair:true,bodyweight:true,tip:"Arxası üstə uzan. Belini yerdə saxlayaraq qarşı qol və ayağı eyni vaxtda uzat, sonra tərəfi dəyiş."},
      {order:"5",image:"chest-row",name:"Sinə dayağı ilə qantel çəkmə",weight:8,count:12,unit:"təkrar",implements:2,tip:"Sinəni maili skamyaya söykə. Qantelləri qabırğalara doğru çək və nəzarətlə endir."},
      {order:"6",image:"farmer",name:"Qantellərlə yeriş",weight:12,count:45,unit:"saniyə",implements:2,tip:"Hər əlində qantel tut. Çiyinlərini bərabər saxla və qısa, sabit addımlarla irəlilə."}
    ]
  },
  {
    id: "kurek",
    title: "Kürək və arxa bud",
    type: "Saxlanmış proqram",
    image: "stiff-dumbbell",
    rounds: 5,
    warmup: 300,
    rest: 120,
    cooldown: 300,
    intro: "Kürək, omba və arxa bud hərəkətləri, sonda kölgə boksu.",
    warmupText: "2 dəqiqə rahat yeriş, 1 dəqiqə çiyinləri fırlatma, 1 dəqiqə çəkisiz ombanı arxaya aparıb düzəlmə, 1 dəqiqə çəkisiz arxaya addım.",
    cooldownText: "3 dəqiqə getdikcə yavaşla, sonra 2 dəqiqə ayaqlarını və kürəyini rahatca dart.",
    moves: [
      {order:"1",image:"stiff-dumbbell",name:"Qantellə Rumıniya dartımı",weight:12,count:16,unit:"təkrar",implements:2,tip:"Hər əlində bir qantel tut. Kürəyini düz saxlayaraq ombanı arxaya apar, qantelləri budlara yaxın endir və yenidən düzəl."},
      {order:"2",image:"floor-press",name:"Yerdə uzanaraq qantel qaldırma",weight:10,count:16,unit:"təkrar",implements:2,tip:"Arxası üstə uzan və dizlərini bük. Dirsəklər yerə yüngül toxunana qədər qantelləri endir, sonra yuxarı itələ."},
      {order:"3",image:"lunge",name:"Arxaya addımla çömbəlmə",weight:6,count:8,unit:"tərəf",pair:true,implements:2,tip:"Bir ayağını arxaya at və hər iki dizi bük. Ön ayağınla qalxıb başlanğıc duruşuna qayıt. Tərəfləri növbələ."},
      {order:"4",image:"single-row",name:"Bir əllə qantel çəkmə",weight:16,count:8,unit:"tərəf",pair:true,tip:"Boş əlini sabit skamyaya söykə. Gövdəni döndərmədən qanteli ombaya doğru çək. Hər iki tərəflə təkrarla."},
      {order:"5",image:"bridge",name:"Qantellə omba körpüsü",weight:16,count:16,unit:"təkrar",tip:"Arxası üstə uzan, dizlərini bük və qanteli ombanın üstünə qoy. Dabanlardan itələyərək ombanı qaldır və nəzarətlə endir."},
      {order:"6",image:"boxing-timed",name:"Kölgə boksu",weight:0,count:45,unit:"saniyə",bodyweight:true,tip:"Əllərini üzünün yanında saxla. Çəkisiz düz zərbələr vur və hər zərbədən sonra əli başlanğıc yerinə qaytar."}
    ]
  }
];
