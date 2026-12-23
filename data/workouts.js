// data/workouts.js
// Hazır antrenman programları (kategoriler ve hareketleri) ve bunları okuyan yardımcı fonksiyonlar.
// Boks odaklı temassız antrenman şablonları.
// Teknik kaynak: https://www.englandboxing.org/members/stay-active/
export const workoutCategories = [
  {
    "id": "boksa-baslangic",
    "title": "Boksa Başlangıç",
    "goal": "Önce denge. Sonra yumruk.",
    "icon": "boxing-glove",
    "accent": "#FF646C",
    "level": "Başlangıç",
    "tag": "BOKS ANTRENMANI",
    "duration": "19–23 dk",
    "equipment": "Kaymayan zemin ve boş alan",
    "trainingType": "boxing",
    "description": "Temassız bireysel çalışma şablonu. Teknik öğrenirken boks antrenöründen geri bildirim al; ağrı veya baş dönmesinde dur. Süre tahmini ısınma ve soğumayı içerir.",
    "schedule": "Haftada 2–3 kısa teknik seans. Programların hepsini aynı gün yapma.",
    "progression": "İlk iki hafta bu süreleri kullan. Denge ve gard korunuyorsa önce aynı seansı daha akıcı tamamlamaya odaklan.",
    "effort": "10 üzerinden 3–4; rahat nefesle teknik çalış.",
    "warmup": "6–8 dk rahat yürüyüş, hafif adımlama ve omuz/bilek hareketleri. İlk raunt hareketlerini yavaşça prova et. Ellerine ağırlık alarak yumruk atma.",
    "cooldown": "3–5 dk rahat yürüyüş; nefesin normale dönsün. İstersen hafif, ağrısız esneme ekle.",
    "exercises": [
      {
        "name": "Duruş ve Gard",
        "sets": 1,
        "reps": "60 sn",
        "rest": "60 sn",
        "description": "Rahat boks duruşunu bul: bir ayak önde, dizler hafif bükülü. Çeneni hafif indir; ellerini yüzüne yakın, dirseklerini rahat tut. Yerinde küçük ağırlık aktarımları yap.",
        "purpose": "Duruş ve Gard",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 60,
        "id": "boksa-baslangic-1"
      },
      {
        "name": "İleri–Geri Adım",
        "sets": 1,
        "reps": "60 sn",
        "rest": "60 sn",
        "description": "İleri giderken ön ayak, geri giderken arka ayak önce hareket etsin. Kısa adımlar at; ayaklarını birleştirme veya çaprazlama. Gardını koru.",
        "purpose": "İleri–Geri Adım",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 60,
        "id": "boksa-baslangic-2"
      },
      {
        "name": "Jab ve Garda Dönüş",
        "sets": 1,
        "reps": "60 sn",
        "rest": "60 sn",
        "description": "Öndeki elinle yavaş jab at, hemen gardına dön. Dirseğini sertçe kilitleme. Her tekrarın ardından dengenin yerinde olduğunu kontrol et.",
        "purpose": "Jab ve Garda Dönüş",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 60,
        "id": "boksa-baslangic-3"
      },
      {
        "name": "Jab–Direkt",
        "sets": 1,
        "reps": "60 sn",
        "rest": "60 sn",
        "description": "Ön el jab, arka el direkt; ardından iki eli de garda getir. Arka yumrukta ayağın ve kalçan kontrollü dönsün. Hız veya güç arama.",
        "purpose": "Jab–Direkt",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 60,
        "id": "boksa-baslangic-4"
      },
      {
        "name": "Hafif Gölge Boksu",
        "sets": 1,
        "reps": "60 sn",
        "rest": "60 sn",
        "description": "Kısa adım, jab ve garda dönüşü birleştir. Ara verip duruşunu yeniden kurabilirsin. Amaç yorulmak değil hareketleri kontrollü tekrar etmek.",
        "purpose": "Hafif Gölge Boksu",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 60,
        "id": "boksa-baslangic-5"
      }
    ],
    "programVersion": 3
  },
  {
    "id": "golge-boksu",
    "title": "Gölge Boksu",
    "goal": "Her rauntta tek bir hedef.",
    "icon": "karate",
    "accent": "#C7A0FF",
    "level": "Başlangıç–Orta",
    "tag": "BOKS ANTRENMANI",
    "duration": "21–25 dk",
    "equipment": "Boş alan; isteğe bağlı ayna",
    "trainingType": "boxing",
    "description": "Temassız bireysel çalışma şablonu. Teknik öğrenirken boks antrenöründen geri bildirim al; ağrı veya baş dönmesinde dur. Süre tahmini ısınma ve soğumayı içerir.",
    "schedule": "Haftada 2–3 gün. Hafif teknik seans olarak kullan; sert kondisyon gününe ekstra yüksek tempo ekleme.",
    "progression": "Önce dört raundu aynı teknik kalitede tamamla. İlerleme için yumruk sayısını zorlamak yerine antrenör geri bildirimiyle tekniğini düzelt.",
    "effort": "10 üzerinden 4–5; maksimum hız veya güç yok.",
    "warmup": "6–8 dk rahat yürüyüş, hafif adımlama ve omuz/bilek hareketleri. İlk raunt hareketlerini yavaşça prova et. Ellerine ağırlık alarak yumruk atma.",
    "cooldown": "3–5 dk rahat yürüyüş; nefesin normale dönsün. İstersen hafif, ağrısız esneme ekle.",
    "exercises": [
      {
        "name": "Mesafeyi Jab ile Kur",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Küçük adımlarla hareket et. Tek jab atıp elini geri çek; yeniden mesafe al. Dirsekleri havada sertçe kilitleme.",
        "purpose": "Mesafeyi Jab ile Kur",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "golge-boksu-1"
      },
      {
        "name": "Jab–Direkt ve Çıkış",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Jab–direkt sonrasında küçük bir geri veya yan adım at. Hemen yeni kombinasyona koşma; gard ve dengeyi yeniden kur.",
        "purpose": "Jab–Direkt ve Çıkış",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "golge-boksu-2"
      },
      {
        "name": "Çift Jab",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "İki kontrollü jab, sonra gard ve adım. Aynı noktada donup kalma; hareket boyunca ayak aralığını koru.",
        "purpose": "Çift Jab",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "golge-boksu-3"
      },
      {
        "name": "Serbest Teknik Raunt",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Önceki üç raunttaki görevleri birleştir. Kısa kombinasyon kullan, her seriden sonra hareket et. Formun bozulursa tempoyu düşür.",
        "purpose": "Serbest Teknik Raunt",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "golge-boksu-4"
      }
    ],
    "programVersion": 3
  },
  {
    "id": "kum-torbasi",
    "title": "Kum Torbası",
    "goal": "Kombinasyonunu kur. Açını değiştir.",
    "icon": "boxing-glove",
    "accent": "#FF9D75",
    "level": "Orta",
    "tag": "BOKS ANTRENMANI",
    "duration": "24–28 dk",
    "equipment": "Sağlam asılı torba, uygun eldiven ve bandaj",
    "trainingType": "boxing",
    "description": "Temassız bireysel çalışma şablonu. Teknik öğrenirken boks antrenöründen geri bildirim al; ağrı veya baş dönmesinde dur. Süre tahmini ısınma ve soğumayı içerir.",
    "schedule": "Haftada 1–2 gün; araya toparlanma günü koy. Torba tekniğini önce antrenörle öğren.",
    "progression": "Beş raundu kontrollü tamamlayana kadar ek raunt veya güç ekleme. İleri aşamada süreyi antrenörünle düzenle.",
    "effort": "10 üzerinden 5–7. Sert sparring içermez; bilek ağrısında dur.",
    "warmup": "6–8 dk rahat yürüyüş, hafif adımlama ve omuz/bilek hareketleri. İlk raunt hareketlerini yavaşça prova et. Ellerine ağırlık alarak yumruk atma.",
    "cooldown": "3–5 dk rahat yürüyüş; nefesin normale dönsün. İstersen hafif, ağrısız esneme ekle.",
    "exercises": [
      {
        "name": "Jab · Mesafe",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Tek jablarla uygun mesafeyi bul. Torbaya uzanıp dengenin bozulmasına izin verme. Vuruştan sonra eli garda döndür.",
        "purpose": "Jab · Mesafe",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "kum-torbasi-1"
      },
      {
        "name": "Jab–Direkt · Denge",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Kontrollü jab–direkt atıp kısa mola ver. Bileği düz tut, torbayı itme. Her vuruş maksimum güçte olmak zorunda değil.",
        "purpose": "Jab–Direkt · Denge",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "kum-torbasi-2"
      },
      {
        "name": "Çift Jab–Direkt",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Çift jab ve direkti kontrollü birleştir. Seriden sonra yeniden mesafe kur; torbanın kontrolsüz salınımını kovalamayı bırak.",
        "purpose": "Çift Jab–Direkt",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "kum-torbasi-3"
      },
      {
        "name": "Kombinasyon ve Yan Adım",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Kısa jab–direkt sonrası küçük yan adımla çık. Ayaklarını çaprazlama; sonraki seri öncesi gardını kur.",
        "purpose": "Kombinasyon ve Yan Adım",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "kum-torbasi-4"
      },
      {
        "name": "Tekniği Koru",
        "sets": 1,
        "reps": "120 sn",
        "rest": "60 sn",
        "description": "Önceki rauntlardan bildiğin kısa kombinasyonları seç. Efor yükselirken bilek, gard ve dengeyi koru; bozuluyorsa yavaşla.",
        "purpose": "Tekniği Koru",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 120,
        "id": "kum-torbasi-5"
      }
    ],
    "programVersion": 3
  },
  {
    "id": "ayak-hareketleri",
    "title": "Ayak Hareketleri",
    "goal": "Dengeni kaybetmeden yer değiştir.",
    "icon": "shoe-print",
    "accent": "#87B5FF",
    "level": "Başlangıç",
    "tag": "BOKS ANTRENMANI",
    "duration": "19–23 dk",
    "equipment": "Kaymayan zemin, isteğe bağlı yer işaretleri",
    "trainingType": "boxing",
    "description": "Temassız bireysel çalışma şablonu. Teknik öğrenirken boks antrenöründen geri bildirim al; ağrı veya baş dönmesinde dur. Süre tahmini ısınma ve soğumayı içerir.",
    "schedule": "Haftada 2–3 hafif seans. Gölge boksunun alternatifi veya kısa teknik çalışması olarak kullan.",
    "progression": "Önce adım sonrası duruşu koru; sonra yön değişimlerini daha akıcı birleştir. Hız için dengeyi feda etme.",
    "effort": "10 üzerinden 3–4; ayak çalışması teknik odaklıdır.",
    "warmup": "6–8 dk rahat yürüyüş, hafif adımlama ve omuz/bilek hareketleri. İlk raunt hareketlerini yavaşça prova et. Ellerine ağırlık alarak yumruk atma.",
    "cooldown": "3–5 dk rahat yürüyüş; nefesin normale dönsün. İstersen hafif, ağrısız esneme ekle.",
    "exercises": [
      {
        "name": "İleri–Geri Denge",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Boks duruşunda kısa ileri ve geri adımlar at. Gittiğin yöndeki ayak önce hareket etsin; diğeri duruş mesafesini koruyarak takip etsin.",
        "purpose": "İleri–Geri Denge",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "ayak-hareketleri-1"
      },
      {
        "name": "Sağa–Sola Adım",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Sağa giderken sağ ayak, sola giderken sol ayak önce. Ayaklarını çaprazlama. Her birkaç adımda duruşunu kontrol et.",
        "purpose": "Sağa–Sola Adım",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "ayak-hareketleri-2"
      },
      {
        "name": "Dört Yön",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "İleri, geri, sağ ve sol yönlerini düşük tempoda birleştir. Büyük sıçrayışlar yerine kısa adımlar kullan; gardını koru.",
        "purpose": "Dört Yön",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "ayak-hareketleri-3"
      },
      {
        "name": "Küçük Açı Değişimi",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Kısa yan ve çapraz adımlarla farklı yöne bakacak şekilde yeniden konumlan. Dizini yerde sabit ayak üzerinde zorla döndürme. Her değişimde dengeyi yeniden kur.",
        "purpose": "Küçük Açı Değişimi",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "ayak-hareketleri-4"
      }
    ],
    "programVersion": 3
  },
  {
    "id": "boks-kondisyonu",
    "title": "Boks Kondisyonu",
    "goal": "Nefesini ve ritmini birlikte geliştir.",
    "icon": "heart-pulse",
    "accent": "#73D8B6",
    "level": "Başlangıç–Orta",
    "tag": "BOKS ANTRENMANI",
    "duration": "26–30 dk",
    "equipment": "Düz koşu alanı veya koşu bandı; ip isteğe bağlı",
    "trainingType": "boxing",
    "description": "Temassız bireysel çalışma şablonu. Teknik öğrenirken boks antrenöründen geri bildirim al; ağrı veya baş dönmesinde dur. Süre tahmini ısınma ve soğumayı içerir.",
    "schedule": "Başlangıçta haftada 1 gün. Toparlanman iyiyse 2 ayrı güne çıkar; sert torba veya sparring gününe ekleme.",
    "progression": "Önce aynı süreleri rahat tamamlamaya odaklan. Koşuya yeniysen yürüyüş alternatifiyle başla; koşu süresini ve hızı aynı anda artırma. Bu kısa blok, tam bir koşu programı değildir.",
    "effort": "10 üzerinden 5–6. Dinlenmede nefesini toparla; maksimum sprint yok.",
    "warmup": "Koşudan önce 5–8 dk yürüyüşle ısın; ardından hafif omuz ve ayak bileği hareketleri yap. Koşu temposuna yavaşça geç.",
    "cooldown": "3–5 dk rahat yürüyüş; nefesin normale dönsün. İstersen hafif, ağrısız esneme ekle.",
    "exercises": [
      {
        "id": "boks-kondisyonu-kosu",
        "name": "Hafif Koşu / Yürüyüş",
        "sets": 1,
        "reps": "180 sn",
        "rest": "60 sn",
        "description": "Düz ve güvenli bir alanda rahat tempoda koş. Koşuya yeni başlıyorsan bu 3 dakikayı 1 dk hafif koşu + 2 dk yürüyüş olarak uygula. Geçişi ekrandaki sayaç 02:00 olduğunda kendin yap. Sprint atma; nefesin kontrolsüz hızlanırsa yürü. Koşu bandında hız değişimini güvenle yönet.",
        "purpose": "Koşu ile aerobik kondisyon",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 180
      },
      {
        "name": "Rahat İp Atlama",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Küçük sıçramalar ve rahat ritim kullan. İp takılırsa yeniden başla. Alternatif: sıçramadan yerinde tempolu yürüyüş.",
        "purpose": "Rahat İp Atlama",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "boks-kondisyonu-1"
      },
      {
        "name": "Kontrollü Gölge Boksu",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Jab ve direktleri küçük adımlarla birleştir. Teknik bozulmadan nefesini yönet; tüm gücünle yumruk atma.",
        "purpose": "Kontrollü Gölge Boksu",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "boks-kondisyonu-2"
      },
      {
        "name": "Ritmik İp Atlama",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "İlk raunttaki sürdürülebilir tempoyu tekrarla. Diz veya ayak bileği rahatsızlığında yürüyüş alternatifini seç.",
        "purpose": "Ritmik İp Atlama",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "boks-kondisyonu-3"
      },
      {
        "name": "Adım ve Gard",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "İleri–geri ve yan adımları kontrollü yap. Omuzlarını gereksiz sıkma; nefesini tutma.",
        "purpose": "Adım ve Gard",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "boks-kondisyonu-4"
      },
      {
        "name": "Son Teknik Raunt",
        "sets": 1,
        "reps": "90 sn",
        "rest": "60 sn",
        "description": "Rahat gölge boksuyla bitir. Kısa kombinasyonlardan sonra hareket et. Nefes kontrolü kaybolursa tempoyu düşür.",
        "purpose": "Son Teknik Raunt",
        "usesWeight": false,
        "trackingType": "round",
        "workSeconds": 90,
        "id": "boks-kondisyonu-5"
      }
    ],
    "programVersion": 3
  },
  {
    "id": "boks-icin-kuvvet",
    "title": "Boks İçin Kuvvet",
    "goal": "İtiş, çekiş, bacak ve gövde.",
    "level": "Başlangıç",
    "duration": "40–50 dk",
    "icon": "weight-lifter",
    "tag": "BOKS İÇİN KUVVET",
    "accent": "#FF646C",
    "equipment": "Dambıl, sehpa, kablo makinesi",
    "schedule": "Haftada 2 ayrı gün; aralarında en az 48 saat. Sert torba veya sparringe yakın ağır çalışma ekleme.",
    "effort": "Set sonunda 2–3 temiz tekrar daha yapabilecek durumda kal.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Boks çalışmalarını destekleyen genel kuvvet seansı; teknik çalışmanın yerine geçmez. Setleri kontrollü tamamla. Sağlıklı yetişkinler için genel şablondur.",
    "exercises": [
      {
        "name": "Goblet Squat",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Bacak kuvveti",
        "description": "Dambılı göğsüne yakın tut. Ayak tabanın yerde kalsın; dizlerin ayak yönünde ilerlesin. Ağrısız ve kontrol edebildiğin derinlikte çalış.",
        "id": "boks-icin-kuvvet-1",
        "usesWeight": true,
        "trackingType": "sets"
      },
      {
        "name": "Dambıl Bench Press",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Yatay itiş",
        "description": "Ayaklarını sabitle; bileğini dirseğin üzerinde tut. Kontrollü indir ve nefes vererek it. Alternatif: makine chest press.",
        "id": "boks-icin-kuvvet-2",
        "usesWeight": true,
        "trackingType": "sets"
      },
      {
        "name": "Oturarak Kablo Row",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Yatay çekiş",
        "description": "Gövdeni savurmadan dirseklerini geriye çek. Omuzlarını kulaklarına kaldırma. Alternatif: göğüs destekli dambıl row.",
        "id": "boks-icin-kuvvet-3",
        "usesWeight": true,
        "trackingType": "sets"
      },
      {
        "name": "Dambıl Romanian Deadlift",
        "sets": 2,
        "reps": "8–10",
        "rest": "90 sn",
        "purpose": "Kalça ve arka bacak",
        "description": "Dizlerini hafif bük; kalçanı geriye gönder. Dambıllar bacağına yakın kalsın. Belden uzanmak yerine kalçadan eğil; hareket açıklığını kontrolüne göre seç.",
        "id": "boks-icin-kuvvet-4",
        "usesWeight": true,
        "trackingType": "sets"
      },
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "boks-icin-kuvvet-5",
        "usesWeight": false,
        "trackingType": "sets"
      }
    ],
    "edition": "02",
    "programVersion": 3,
    "trainingType": "strength"
  },
  {
    "id": "temel-tum-vucut-a",
    "title": "Temel Güç · A",
    "goal": "Güçlü bir başlangıç.",
    "level": "Başlangıç",
    "duration": "40–50 dk",
    "icon": "dumbbell",
    "tag": "TEMEL KUVVET",
    "accent": "#FF646C",
    "equipment": "Dambıl, sehpa, kablo makinesi",
    "schedule": "Haftada 2 gün: örneğin Pazartesi A, Perşembe B. Araya en az 1 dinlenme günü koy.",
    "effort": "Set sonunda 2–3 temiz tekrar daha yapabilecek durumda kal.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "İlk 4–6 haftada teknik ve düzenli çalışma alışkanlığı için A/B planının ilk günü. Başka kuvvet planlarına eklemek yerine bunu ana plan olarak seç. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Goblet Squat",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Bacak kuvveti",
        "description": "Dambılı göğsüne yakın tut. Ayak tabanın yerde kalsın; dizlerin ayak yönünde ilerlesin. Ağrısız ve kontrol edebildiğin derinlikte çalış.",
        "id": "temel-tum-vucut-a-1",
        "usesWeight": true
      },
      {
        "name": "Dambıl Bench Press",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Yatay itiş",
        "description": "Ayaklarını sabitle; bileğini dirseğin üzerinde tut. Kontrollü indir ve nefes vererek it. Alternatif: makine chest press.",
        "id": "temel-tum-vucut-a-2",
        "usesWeight": true
      },
      {
        "name": "Oturarak Kablo Row",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Yatay çekiş",
        "description": "Gövdeni savurmadan dirseklerini geriye çek. Omuzlarını kulaklarına kaldırma. Alternatif: göğüs destekli dambıl row.",
        "id": "temel-tum-vucut-a-3",
        "usesWeight": true
      },
      {
        "name": "Dambıl Romanian Deadlift",
        "sets": 2,
        "reps": "8–10",
        "rest": "90 sn",
        "purpose": "Kalça ve arka bacak",
        "description": "Dizlerini hafif bük; kalçanı geriye gönder. Dambıllar bacağına yakın kalsın. Belden uzanmak yerine kalçadan eğil; hareket açıklığını kontrolüne göre seç.",
        "id": "temel-tum-vucut-a-4",
        "usesWeight": true
      },
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "temel-tum-vucut-a-5",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "temel-tum-vucut-b",
    "title": "Temel Güç · B",
    "goal": "Temeli tamamla. Dengeli geliş.",
    "level": "Başlangıç",
    "duration": "40–50 dk",
    "icon": "weight-lifter",
    "tag": "TEMEL KUVVET",
    "accent": "#FF646C",
    "equipment": "Dambıl, lat pulldown ve leg curl makinesi",
    "schedule": "Temel Güç A ile dönüşümlü, haftada toplam 2 gün. A ve B arasında en az 1 dinlenme günü.",
    "effort": "Set sonunda 2–3 tekrar yedekte bırak.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "A gününü tamamlayan çekiş, tek bacak ve kalça çalışması. İlk hafta gerekirse her hareketi 1 set yapıp ikinci hafta 2 sete çık. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Destekli Split Squat",
        "sets": 2,
        "reps": "8–10 / bacak",
        "rest": "90 sn",
        "purpose": "Tek bacak kuvveti",
        "description": "Sabit bir destekten hafifçe tutun. Kısa ve rahat bir hareket açıklığıyla başla. İki bacak tamamlanınca dinlen.",
        "id": "temel-tum-vucut-b-1",
        "usesWeight": false
      },
      {
        "name": "Lat Pulldown",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Dikey çekiş",
        "description": "Barı enseye değil üst göğse doğru çek. Gövdeyi savurma. Omuzları zorlayan tutuşlardan kaçın.",
        "id": "temel-tum-vucut-b-2",
        "usesWeight": true
      },
      {
        "name": "Oturarak Dambıl Omuz Press",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Dikey itiş",
        "description": "Belini aşırı çukurlaştırmadan dambılları yukarı it. Ağrısız aralıkta çalış; gerektiğinde makine omuz press seç.",
        "id": "temel-tum-vucut-b-3",
        "usesWeight": true
      },
      {
        "name": "Leg Curl",
        "sets": 2,
        "reps": "10–15",
        "rest": "75 sn",
        "purpose": "Arka bacak",
        "description": "Makinenin eksenini dizinle hizala. Kalçanı sabit tut ve ağırlığı kontrollü geri bırak.",
        "id": "temel-tum-vucut-b-4",
        "usesWeight": true
      },
      {
        "name": "Glute Bridge",
        "sets": 2,
        "reps": "10–15",
        "rest": "60 sn",
        "purpose": "Kalça kuvveti",
        "description": "Topuklardan iterek kalçanı kaldır. Belini geriye bükmeden gövde ve uylukları hizala.",
        "id": "temel-tum-vucut-b-5",
        "usesWeight": false
      },
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "temel-tum-vucut-b-6",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "mutlak-kuvvet",
    "title": "Mutlak Kuvvet",
    "goal": "Kontrolü kur. Kuvveti büyüt.",
    "level": "Orta–İleri",
    "duration": "50–65 dk",
    "icon": "weight-lifter",
    "tag": "KUVVET",
    "accent": "#FF646C",
    "equipment": "Barbell, rack, sehpa, çekiş makinesi",
    "schedule": "Haftada 2 ayrı gün; aralarında 48–72 saat bırak. Başka bir ağır kuvvet planıyla üst üste ekleme.",
    "effort": "Ana kaldırışlarda 2 tekrar yedek; başarısız tekrar veya maksimum deneme yok.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Squat ve ağır deadlift yükünü aynı güne yığmak yerine temel itiş, çekiş ve kalça hareketlerini dengeler. Temel kaldırış tekniği oturmuş kullanıcılar içindir. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Squat",
        "sets": 3,
        "reps": "4–6",
        "rest": "180 sn",
        "purpose": "Alt vücut kuvveti",
        "description": "Rack güvenlik kollarını ayarla. Gövdeni sabitle; dizlerin ayaklarınla aynı yönde hareket etsin. Kontrol edebildiğin derinliği kullan.",
        "id": "mutlak-kuvvet-1",
        "usesWeight": true
      },
      {
        "name": "Bench Press / Floor Press",
        "sets": 3,
        "reps": "4–6",
        "rest": "180 sn",
        "purpose": "Yatay itiş kuvveti",
        "description": "Bench için gözcü veya güvenlik kolları kullan. Barı kontrollü indir; kalçanı sehpadan kaldırma.",
        "id": "mutlak-kuvvet-2",
        "usesWeight": true
      },
      {
        "name": "Göğüs Destekli Row",
        "sets": 3,
        "reps": "6–8",
        "rest": "120 sn",
        "purpose": "Sırt kuvveti",
        "description": "Göğsünü destekten ayırmadan çek. Belden hız almayı önle.",
        "id": "mutlak-kuvvet-3",
        "usesWeight": true
      },
      {
        "name": "Romanian Deadlift",
        "sets": 2,
        "reps": "6–8",
        "rest": "150 sn",
        "purpose": "Kalça kuvveti",
        "description": "Kalçayı geriye gönder, barı bacaklara yakın tut. Bel pozisyonunu koruyabildiğin noktada yön değiştir.",
        "id": "mutlak-kuvvet-4",
        "usesWeight": true
      },
      {
        "name": "Pallof Press",
        "sets": 2,
        "reps": "8–12 / taraf",
        "rest": "60 sn",
        "purpose": "Dönmeye karşı gövde kontrolü",
        "description": "Kabloyu yandan al. Gövden dönmeden kollarını ileri uzat; iki tarafı da tamamla.",
        "id": "mutlak-kuvvet-5",
        "usesWeight": true
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "mutlak-kuvvet-b",
    "title": "Mutlak Kuvvet · B",
    "goal": "Yerden kaldır. Kendini çek. Yükü taşı.",
    "level": "Orta–İleri",
    "duration": "45–60 dk",
    "icon": "weight-lifter",
    "tag": "KUVVET",
    "accent": "#FF646C",
    "equipment": "Barbell, barfiks barı ve ağırlık kemeri, iki ağır dambıl veya kettlebell",
    "schedule": "Mutlak Kuvvet ile dönüşümlü, haftada 1–2 gün; ağır günler arasında 48–72 saat bırak. Squat ve ağır deadlift'i aynı güne koyma.",
    "effort": "Ana kaldırışlarda 2 tekrar yedek; başarısız tekrar veya maksimum deneme yok.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap. Farmer's Walk'ta önce mesafeyi dik duruşla tamamla, sonra ağırlığı artır.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından kalça ve omuz hareketleri. Deadlift için 2–3 hafif hazırlık seti yap. Hazırlık setleri çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Mutlak Kuvvet'in tamamlayıcı günü: ağır deadlift, ağırlıklı barfiks ve taşıma. Sıralama tablosundaki deadlift, barfiks ve Farmer's Walk rekorlarını bu programla kaydedersin. Temel kaldırış tekniği oturmuş kullanıcılar içindir. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir.",
    "exercises": [
      {
        "name": "Ağır Deadlift",
        "sets": 3,
        "reps": "3–5",
        "rest": "180 sn",
        "purpose": "Arka zincir kuvveti",
        "description": "Bar ayak ortasının üstünde dursun. Gövdeni sabitle; kalça ve omuzlar birlikte kalksın. Barı bacaklarına yakın tut ve her tekrarda kontrollü indir. Kayıtta bardaki toplam ağırlığı yaz.",
        "id": "mutlak-kuvvet-b-1",
        "usesWeight": true
      },
      {
        "name": "Ağırlıklı Barfiks (Pull-up)",
        "sets": 3,
        "reps": "4–6",
        "rest": "150 sn",
        "purpose": "Dikey çekiş kuvveti",
        "description": "Ağırlığı kemerle bağla. Tam asılı başla, göğsünü bara doğru çek ve kontrollü in. Ağırlıksız 8 temiz tekrar yapamıyorsan ağırlıksız çalış. Kayıtta yalnızca eklediğin ağırlığı yaz.",
        "id": "mutlak-kuvvet-b-2",
        "usesWeight": true
      },
      {
        "name": "Oturarak Dambıl Omuz Press",
        "sets": 2,
        "reps": "6–8",
        "rest": "120 sn",
        "purpose": "Dikey itiş",
        "description": "Belini aşırı çukurlaştırmadan dambılları yukarı it. Ağrısız aralıkta çalış; gerektiğinde makine omuz press seç.",
        "id": "mutlak-kuvvet-b-3",
        "usesWeight": true
      },
      {
        "name": "Farmer’s Walk (Çift El)",
        "sets": 3,
        "reps": "30 m",
        "rest": "120 sn",
        "purpose": "Kavrama ve gövde dayanıklılığı",
        "description": "İki eline eşit ağırlık al. Dik dur, omuzlarını aşağıda tut ve kısa, kontrollü adımlarla yürü. Kayıtta tek elindeki ağırlığı yaz.",
        "id": "mutlak-kuvvet-b-4",
        "usesWeight": true
      },
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "mutlak-kuvvet-b-5",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "patlayici-guc",
    "title": "Patlayıcı Güç",
    "goal": "Her tekrar hızlı. Her iniş kontrollü.",
    "level": "İleri",
    "duration": "30–40 dk",
    "icon": "lightning-bolt",
    "tag": "HIZ & GÜÇ",
    "accent": "#FFC66D",
    "equipment": "Alçak sağlam kutu, hafif medisin topu, uygun duvar",
    "schedule": "Haftada 1–2 kez; seanslar arasında en az 48 saat. Ağır alt vücut gününe ve sert sparringe bitişik koyma.",
    "effort": "Hız ve iniş kalitesi düşmeden seti bitir. Yorulana kadar tekrar yapma.",
    "progression": "Önce bütün tekrarların hızını ve iniş kontrolünü tutarlı yap. Yalnızca bir değişkeni küçük artır; daha yüksek kutu veya daha ağır top zorunlu değildir.",
    "warmup": "8–10 dk hafif hareket ve dinamik hazırlık. Atış ve sıçramaları düşük şiddette prova et. Sıçrama ve iniş tekniğini bilmiyorsan önce eğitmenle öğren.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Düşük tekrar ve uzun dinlenme ile hız kalitesini öne çıkaran tamamlayıcı seans. Boks tekniğinin veya ana kuvvet planının yerine geçmez. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Box Jump (Kutu Sıçraması)",
        "sets": 3,
        "reps": "3",
        "rest": "120 sn",
        "purpose": "Alt vücut güç üretimi",
        "description": "Alçak ve sabit kutu seç. Her tekrara yeniden hazırlan; sessiz, dengeli in. Aşağı adımla. İniş kontrolün yoksa bu programı seçme.",
        "id": "patlayici-guc-1",
        "usesWeight": false
      },
      {
        "name": "Medisin Topu Duvar Atışı",
        "sets": 3,
        "reps": "4 / taraf",
        "rest": "120 sn",
        "purpose": "Rotasyonel güç",
        "description": "Atışa uygun hafif top ve güvenli duvar kullan. Ayak ve kalçadan dön; belini tek başına burma. İki taraf arasında da gerektiğinde dinlen.",
        "id": "patlayici-guc-2",
        "usesWeight": true
      },
      {
        "name": "Medisin Topu Göğüs Atışı",
        "sets": 3,
        "reps": "4",
        "rest": "120 sn",
        "purpose": "Üst vücut hız üretimi",
        "description": "Atışa uygun alanda göğüsten hızlı it. Topun geri dönüş hattını boş tut. Her tekrar arasında yeniden dengelen.",
        "id": "patlayici-guc-3",
        "usesWeight": true
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "taktiksel-kondisyon",
    "title": "Taktiksel Kondisyon",
    "goal": "Raunt boyunca ritmini koru.",
    "level": "Orta",
    "duration": "30–40 dk",
    "icon": "boxing-glove",
    "tag": "BOKS KONDISYON",
    "accent": "#FF9D75",
    "equipment": "Eldiven, bandaj, ağır çuval",
    "schedule": "Başlangıçta haftada 1 gün. Sert sparring veya ağır interval gününe ekleme; toparlanırsan en fazla 2 güne çıkar.",
    "effort": "Algılanan efor 10 üzerinden 6–7. Nefes yükselse de vuruş formun korunmalı.",
    "progression": "İlk 2 hafta listedeki rauntları uygula. Rahat ve teknik olarak temizse çuval rauntlarına 15–30 sn ekle; 3 dk sınırına kadar ilerle. Süre ile şiddeti aynı anda artırma.",
    "warmup": "6–8 dk hafif yürüyüş, omuz ve bilek hareketleri, rahat gölge boksu. Eldiven ve bandajı uygun şekilde tak.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Çuval çalışmasını zaten bilenler için kontrollü raunt planı. Teknik öğretimi veya temaslı sparring içermez; boks tekniği için antrenör geri bildirimi gerekir. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Gölge Boksu · Teknik",
        "sets": 3,
        "reps": "2 dk",
        "rest": "60 sn",
        "purpose": "Ritim ve hazırlık",
        "description": "İlk rauntta ayak hareketi; ikinci rauntta jab; üçüncü rauntta jab–direkt ve çıkış çalış. Ellerine ağırlık alma.",
        "id": "taktiksel-kondisyon-1",
        "usesWeight": false
      },
      {
        "name": "Ağır Çuval · Kontrollü Raunt",
        "sets": 4,
        "reps": "2 dk",
        "rest": "60 sn",
        "purpose": "Tekniği koruyarak kondisyon",
        "description": "Kısa kombinasyonlardan sonra ayak hareketiyle çık. Her vuruşu maksimum güçte atma. Bileğini düz tut; teknik bozulursa tempoyu azalt.",
        "id": "taktiksel-kondisyon-2",
        "usesWeight": false
      }
      
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "zirh-ve-core",
    "title": "Zırh & Core",
    "goal": "Daha sağlam bir merkez.",
    "level": "Başlangıç–Orta",
    "duration": "20–25 dk",
    "icon": "shield-half-full",
    "tag": "GÖVDE KONTROLÜ",
    "accent": "#87B5FF",
    "equipment": "Mat, hafif direnç bandı veya kablo",
    "schedule": "Haftada 2 gün; ana antrenmanın sonuna eklenebilir. Araya 1 dinlenme günü koy.",
    "effort": "Nefesini tutmadan, gövde pozisyonunu koruyarak çalış.",
    "progression": "Tekrar veya süreyi aralığın üstüne taşı; kontrol korunuyorsa daha zor varyasyona geç. Ağır yük eklemek öncelik değildir.",
    "warmup": "3–5 dk rahat yürüyüş ve hafif gövde/kalça hareketleri; ilk hareketi birkaç kolay tekrarla prova et.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Belirgin karın kası veya darbelere dayanıklılık garantisi vermez; amaç gövde kontrolünü geliştirmektir. Başlangıçta ab wheel gibi zor hareketler yerine daha kolay ölçeklenen seçenekler kullanır. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "zirh-ve-core-1",
        "usesWeight": false
      },
      {
        "name": "Pallof Press",
        "sets": 2,
        "reps": "8–12 / taraf",
        "rest": "45 sn",
        "purpose": "Dönmeye karşı direnç",
        "description": "Hafif dirençle başla. Kollar ileri giderken gövde ve kalça dönmesin.",
        "id": "zirh-ve-core-2",
        "usesWeight": true
      },
      {
        "name": "Yan Plank",
        "sets": 2,
        "reps": "20 sn / taraf",
        "rest": "45 sn",
        "purpose": "Yan gövde dayanıklılığı",
        "description": "Gerekirse dizlerin bükülü destek al. Her tarafı 20 sn tut; iki taraf toplam 40 sn. Omuzunu kulağına sıkıştırma.",
        "id": "zirh-ve-core-3",
        "usesWeight": false
      },
      {
        "name": "Bird Dog",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde ve kalça koordinasyonu",
        "description": "Dört ayak pozisyonunda karşı kol ve bacağı uzat. Kalçanı döndürmeden kısa durakla ve geri dön.",
        "id": "zirh-ve-core-4",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "ust-vucut",
    "title": "Üst Vücut",
    "goal": "İtiş ve çekiş. Aynı dengede.",
    "level": "Orta",
    "duration": "50–65 dk",
    "icon": "arm-flex",
    "tag": "KAS GELİŞİMİ",
    "accent": "#C7A0FF",
    "equipment": "Dambıl, sehpa, kablo ve makineler",
    "schedule": "Alt Vücut ile 4 gün: Pzt üst, Sal alt, Per üst, Cum alt. Temel A/B veya Mutlak Kuvvet ile birleştirme.",
    "effort": "Çoğu sette 2 tekrar yedekte bırak; toparlanman zayıfsa set sayısını azalt.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Düzenli antrenman geçmişi olan ve haftada 4 gün ayırabilenler için üst/alt planının üst günü. İlk iki hafta hareket başına 1 set azaltarak adapte olabilirsin. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Dambıl Bench Press",
        "sets": 3,
        "reps": "8–12",
        "rest": "120 sn",
        "purpose": "Göğüs ve itiş",
        "description": "Bilekleri dirseklerin üzerinde tut. Ağırlıkları kontrollü indir; ağrısız aralıkta çalış.",
        "id": "ust-vucut-1",
        "usesWeight": true
      },
      {
        "name": "Oturarak Kablo Row",
        "sets": 3,
        "reps": "8–12",
        "rest": "120 sn",
        "purpose": "Sırt ve yatay çekiş",
        "description": "Gövdeni savurmadan çek; omuzlarını kulaklarından uzak tut.",
        "id": "ust-vucut-2",
        "usesWeight": true
      },
      {
        "name": "Lat Pulldown",
        "sets": 2,
        "reps": "10–12",
        "rest": "90 sn",
        "purpose": "Dikey çekiş",
        "description": "Barı üst göğse doğru indir. Boynunu öne uzatma.",
        "id": "ust-vucut-3",
        "usesWeight": true
      },
      {
        "name": "Oturarak Dambıl Omuz Press",
        "sets": 2,
        "reps": "8–12",
        "rest": "90 sn",
        "purpose": "Omuz itişi",
        "description": "Belini aşırı çukurlaştırmadan it. Ağrısız aralıkta çalış.",
        "id": "ust-vucut-4",
        "usesWeight": true
      },
      {
        "name": "Dambıl Lateral Raise",
        "sets": 2,
        "reps": "12–15",
        "rest": "60 sn",
        "purpose": "Yan omuz",
        "description": "Hafif yükle, gövdeyi savurmadan kollarını rahat omuz seviyesine kadar kaldır.",
        "id": "ust-vucut-5",
        "usesWeight": true
      },
      {
        "name": "Kablo Triceps Pushdown",
        "sets": 2,
        "reps": "10–15",
        "rest": "60 sn",
        "purpose": "Arka kol",
        "description": "Dirsekleri gövde yanında tut. Omuzdan bastırmadan dirsekleri aç.",
        "id": "ust-vucut-6",
        "usesWeight": true
      },
      {
        "name": "Dambıl Curl",
        "sets": 2,
        "reps": "10–15",
        "rest": "60 sn",
        "purpose": "Ön kol fleksörleri",
        "description": "Dirsekleri sabit tut, belden hız alma. İnişi de kontrol et.",
        "id": "ust-vucut-7",
        "usesWeight": true
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "alt-vucut",
    "title": "Alt Vücut",
    "goal": "Sağlam bacaklar. Dengeli kuvvet.",
    "level": "Orta",
    "duration": "45–60 dk",
    "icon": "run",
    "tag": "KAS GELİŞİMİ",
    "accent": "#C7A0FF",
    "equipment": "Leg press ve leg curl makinesi, dambıl",
    "schedule": "Üst Vücut planıyla dönüşümlü haftada 2 alt vücut günü. Alt günleri arasında en az 48 saat.",
    "effort": "2 tekrar yedekte bırak; hareket açıklığını kontrolünle sınırla.",
    "progression": "Tüm setlerde tekrar aralığının üst sınırına temiz teknikle ve 2 tekrar daha yapabilecek durumda iki antrenman üst üste ulaşırsan en küçük ağırlık artışını yap; alt tekrar sınırına dön. Form bozuluyorsa artırma.",
    "warmup": "5–8 dk rahat bisiklet veya yürüyüş; ardından eklem hareketleri. İlk büyük kaldırış için 2–3 hafif hazırlık seti yap. Hazırlık setleri aşağıdaki çalışma setlerine dahil değildir.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Üst/alt planının bacak günü. Tek başına tam vücut programı değildir; üst günleriyle birlikte uygula. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Leg Press",
        "sets": 3,
        "reps": "8–12",
        "rest": "150 sn",
        "purpose": "Bacak kuvveti",
        "description": "Bel ve kalçanı minderden ayırmadan indir. Dizlerini ayakların yönünde tut; üstte sertçe kilitleme.",
        "id": "alt-vucut-1",
        "usesWeight": true
      },
      {
        "name": "Dambıl Romanian Deadlift",
        "sets": 3,
        "reps": "8–10",
        "rest": "120 sn",
        "purpose": "Arka bacak ve kalça",
        "description": "Kalçanı geriye gönder, ağırlıklar bacaklarına yakın kalsın. Belden yuvarlanarak derinleşme.",
        "id": "alt-vucut-2",
        "usesWeight": true
      },
      {
        "name": "Destekli Split Squat",
        "sets": 2,
        "reps": "8–10 / bacak",
        "rest": "90 sn",
        "purpose": "Tek bacak dengesi",
        "description": "Sabit destekle denge sağla. Her iki bacağı tamamlayınca dinlen; gerekiyorsa arada kısa nefes molası ver.",
        "id": "alt-vucut-3",
        "usesWeight": false
      },
      {
        "name": "Leg Curl",
        "sets": 2,
        "reps": "10–15",
        "rest": "75 sn",
        "purpose": "Diz bükme kuvveti",
        "description": "Kalçayı minderden kaldırmadan çalış. İnişi kontrollü yap.",
        "id": "alt-vucut-4",
        "usesWeight": true
      },
      {
        "name": "Calf Raise",
        "sets": 3,
        "reps": "10–15",
        "rest": "60 sn",
        "purpose": "Baldır",
        "description": "Sabit destek kullan. Topuğu kontrollü kaldırıp indir; yaylanarak hız alma.",
        "id": "alt-vucut-5",
        "usesWeight": true
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "evde-temel",
    "title": "Evde Temel",
    "goal": "Az ekipman. Düzenli emek.",
    "level": "Başlangıç",
    "duration": "30–40 dk",
    "icon": "home-outline",
    "tag": "EV ANTRENMANI",
    "accent": "#73D8B6",
    "equipment": "Uzun direnç bandı, mat, sabit yükselti",
    "schedule": "Haftada 2–3 gün; seanslar arasında en az 1 dinlenme günü. Diğer tam vücut planlarının alternatifidir.",
    "effort": "Set sonunda 2–3 tekrar yapabilecek güç bırak.",
    "progression": "Önce tekrar aralığının üstüne çık. Ardından daha gergin bandı veya daha alçak şınav desteğini seç. Güvensiz kapı veya mobilya ankrajı kullanma.",
    "warmup": "5 dk yerinde rahat yürüyüş, omuz çevirme ve birkaç kolay squat. Şınavı yüksek destekle prova et.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Ev ortamında temel itiş, çekiş, bacak ve gövde çalışması. Çekiş hareketini yapabilmek için uzun direnç bandı gerekir; tamamen ekipmansız olarak sunulmaz. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Vücut Ağırlığı Squat",
        "sets": 2,
        "reps": "10–15",
        "rest": "75 sn",
        "purpose": "Bacak kuvveti",
        "description": "Topuklar yerde, dizler ayak yönünde kalsın. Gerekirse sabit sandalyeye kontrollü oturup kalk.",
        "id": "evde-temel-1",
        "usesWeight": false
      },
      {
        "name": "Yükseltide Şınav",
        "sets": 2,
        "reps": "6–12",
        "rest": "90 sn",
        "purpose": "Göğüs ve kol",
        "description": "Duvar veya devrilmeyen sabit tezgâh kullan. Baş, gövde ve kalçayı aynı hizada tut.",
        "id": "evde-temel-2",
        "usesWeight": false
      },
      {
        "name": "Oturarak Bant Row",
        "sets": 2,
        "reps": "10–15",
        "rest": "90 sn",
        "purpose": "Sırt çekişi",
        "description": "Sağlam bandı ayakkabılı ayak tabanlarının çevresine yerleştir; kaymayacağından emin ol. Yüzüne doğru çekme. Hasarlı bant kullanma.",
        "id": "evde-temel-3",
        "usesWeight": false
      },
      {
        "name": "Glute Bridge",
        "sets": 2,
        "reps": "10–15",
        "rest": "60 sn",
        "purpose": "Kalça kuvveti",
        "description": "Kalçayı kontrollü kaldır, belden aşırı geriye bükülme.",
        "id": "evde-temel-4",
        "usesWeight": false
      },
      {
        "name": "Dead Bug",
        "sets": 2,
        "reps": "6–8 / taraf",
        "rest": "45 sn",
        "purpose": "Gövde kontrolü",
        "description": "Sırtüstü yat. Karşı kol ve bacağı yavaşça uzatırken belinin pozisyonunu koru. Her iki tarafı tamamlamak bir settir.",
        "id": "evde-temel-5",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  },
  {
    "id": "aerobik-temel",
    "title": "Aerobik Temel",
    "goal": "Daha iyi nefes. Sürdürülebilir tempo.",
    "level": "Başlangıç",
    "duration": "35–40 dk",
    "icon": "heart-pulse",
    "tag": "DAYANIKLILIK",
    "accent": "#73D8B6",
    "equipment": "Yürüyüş alanı veya sabit bisiklet",
    "schedule": "Haftada 2–4 gün, mevcut düzeyine göre. Kuvvet günleri arasına yerleştirilebilir.",
    "effort": "Cümle kurabildiğin, ancak şarkı söylemenin zorlaştığı orta tempo.",
    "progression": "Başlangıçta 1–2 blokla yetinebilirsin. Önce düzeni oturt, sonra haftalık toplam süreyi küçük adımlarla artır. Genel hedefe günlük yürüyüşler de katkı sağlar.",
    "warmup": "5 dk kolay yürüyüş veya bisikletle başlayıp tempoyu yavaşça artır.",
    "cooldown": "3–5 dk rahat yürüyüş ve nefesini normale döndürme. İstersen ağrısız, hafif esneme ekle.",
    "description": "Yüksek şiddetli sprint yerine devam ettirilebilir orta tempo. Bu seans tek başına haftalık aerobik hedefin tamamı değildir; genel yetişkin hedefi haftada 150 dk orta şiddetli aktivitedir. Sağlıklı yetişkinler için genel şablondur; seviyene ve toparlanmana göre uyarlanır. Keskin ağrı veya baş dönmesinde dur. Süre tahminleri ısınma, dinlenme ve geçişleri içerir. ",
    "exercises": [
      {
        "name": "Tempolu Yürüyüş / Sabit Bisiklet",
        "sets": 3,
        "reps": "8 dk",
        "rest": "60 sn",
        "purpose": "Aerobik dayanıklılık",
        "description": "Her bloğu konuşma testini koruyarak tamamla. Aradaki 60 saniyede çok hafif tempoda hareket et; bu aktif dinlenmedir. Nefes kontrolü kaybolursa yavaşla.",
        "id": "aerobik-temel-1",
        "usesWeight": false
      }
    ],
    "edition": "02",
    "programVersion": 2
  }
];

// Önceki kimlikler aktif listede korunur.
export const legacyWorkoutCategories = [];
// Programları listeleyen ve kimliğe göre bulan yardımcılar.
export const getWorkoutCategories = () => workoutCategories;
export const getAllWorkoutCategories = () => [...workoutCategories, ...legacyWorkoutCategories];
export const getCategoryById = id => getAllWorkoutCategories().find(category => category.id === id);

// Raunt (süreli) hareketin süresini saniyeye çevirir; geçersizse 0.
export function getRoundDuration(exercise) {
  if (exercise?.trackingType !== 'round') return 0;
  const match = String(exercise.reps || '').trim().match(/^(\d+)\s*(sn|saniye|dk|dakika)?$/i);
  const seconds = match ? Number(match[1]) * (/dk|dakika/i.test(match[2] || '') ? 60 : 1) : 0;
  return seconds >= 10 && seconds <= 900 ? seconds : 0;
}
// Açık hareket bilgisi önceliklidir; eski özel programları isimle eşleştirir.
export function getExerciseUsesWeight(exercise) {
  if (typeof exercise?.usesWeight === 'boolean') return exercise.usesWeight;
  const name = String(exercise?.name || '').trim().toLocaleLowerCase('tr-TR');
  const match = getAllWorkoutCategories().flatMap(category => category.exercises)
    .find(item => item.name.toLocaleLowerCase('tr-TR') === name);
  if (match) return match.usesWeight;
  // Eski programlardaki açık ekipman adları; bilinmeyen harekette kilo zorunlu değil.
  if (/ağırlıklı|dambıl|barbell|kettlebell|deadlift|bench press|floor press|medisin|kablo|leg press|leg curl|farmer/.test(name)) return true;
  return false;
}