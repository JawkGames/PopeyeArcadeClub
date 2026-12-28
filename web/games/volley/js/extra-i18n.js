// New economy labels, local dictionaries keep the 16 existing language options.
const keys='voyage circuit current wardrobe skills daily suit ball skill speed jump spin level max equipped equip dailyDesc claimed claim double tryAgain'.split(' ');
const rows={
en:'Harbor adventure|Circuit|Current round|Wardrobe|Skills|Daily chest|Suits|Balls|Skills|Footwork|Jump|Spinach reserve|Level|MAX|Equipped|Equip|Collect coins every day|Claimed|Claim|Double coins|Unavailable or not enough coins',
tr:'Liman macerası|Kupa|Güncel tur|Gardırop|Beceriler|Günlük sandık|Kostümler|Toplar|Beceriler|Hız|Zıplama|Ispanak deposu|Seviye|MAKS|Seçili|Kuşan|Her gün altın topla|Alındı|Al|Altını ikiye katla|Hazır değil veya altın yetersiz',
es:'Aventura del puerto|Circuito|Ronda actual|Vestuario|Habilidades|Cofre diario|Trajes|Pelotas|Habilidades|Velocidad|Salto|Reserva de espinacas|Nivel|MÁX|Equipado|Equipar|Recoge monedas cada día|Recogido|Recoger|Doblar monedas|No disponible o monedas insuficientes',
fr:'Aventure du port|Circuit|Manche actuelle|Garde-robe|Compétences|Coffre quotidien|Tenues|Ballons|Compétences|Vitesse|Saut|Réserve d’épinards|Niveau|MAX|Équipé|Équiper|Collectez des pièces chaque jour|Réclamé|Réclamer|Doubler les pièces|Indisponible ou pièces insuffisantes',
de:'Hafenabenteuer|Runde|Aktuelle Runde|Garderobe|Fähigkeiten|Tägliche Truhe|Kleidung|Bälle|Fähigkeiten|Tempo|Sprung|Spinatvorrat|Stufe|MAX|Ausgerüstet|Anlegen|Sammle täglich Münzen|Abgeholt|Abholen|Münzen verdoppeln|Nicht verfügbar oder zu wenig Münzen',
pt:'Aventura do porto|Circuito|Rodada atual|Guarda-roupa|Habilidades|Baú diário|Trajes|Bolas|Habilidades|Velocidade|Salto|Reserva de espinafre|Nível|MÁX|Equipado|Equipar|Colete moedas diariamente|Coletado|Coletar|Dobrar moedas|Indisponível ou moedas insuficientes',
ru:'Приключение в гавани|Круг|Текущий раунд|Гардероб|Навыки|Ежедневный сундук|Костюмы|Мячи|Навыки|Скорость|Прыжок|Запас шпината|Уровень|МАКС|Надето|Надеть|Собирайте монеты каждый день|Получено|Получить|Удвоить монеты|Недоступно или мало монет',
id:'Petualangan pelabuhan|Sirkuit|Babak saat ini|Lemari pakaian|Keahlian|Peti harian|Kostum|Bola|Keahlian|Kecepatan|Lompat|Cadangan bayam|Level|MAKS|Terpasang|Pakai|Kumpulkan koin setiap hari|Diambil|Ambil|Gandakan koin|Tidak tersedia atau koin kurang',
fil:'Pakikipagsapalaran sa daungan|Sirkito|Kasalukuyang round|Kasuotan|Kasanayan|Araw-araw na baul|Kostyum|Bola|Kasanayan|Bilis|Talón|Imbak na spinach|Antas|MAX|Suot na|Isuot|Mangolekta ng barya araw-araw|Nakuha|Kunin|Dobleng barya|Hindi magagamit o kulang ang barya',
ja:'港の冒険|サーキット|現在のラウンド|衣装|スキル|毎日の宝箱|衣装|ボール|スキル|速度|ジャンプ|ほうれん草の備蓄|レベル|最大|装備中|装備|毎日コインを集めよう|受取済み|受取|コイン２倍|利用不可またはコイン不足',
ms:'Pengembaraan pelabuhan|Litar|Pusingan semasa|Almari pakaian|Kemahiran|Peti harian|Kostum|Bola|Kemahiran|Kelajuan|Lompatan|Simpanan bayam|Tahap|MAKS|Dilengkapi|Pakai|Kutip syiling setiap hari|Dituntut|Tuntut|Gandakan syiling|Tidak tersedia atau syiling tidak cukup',
ko:'항구 모험|서킷|현재 라운드|옷장|스킬|일일 상자|의상|공|스킬|속도|점프|시금치 비축|레벨|최대|장착 중|장착|매일 코인 획득|수령함|수령|코인 두 배|이용 불가 또는 코인 부족',
hi:'बंदरगाह रोमांच|सर्किट|वर्तमान राउंड|अलमारी|कौशल|दैनिक संदूक|पोशाक|गेंदें|कौशल|गति|कूद|पालक भंडार|स्तर|अधिकतम|पहना हुआ|पहनें|रोज़ सिक्के पाएँ|प्राप्त|पाएँ|सिक्के दोगुने|उपलब्ध नहीं या सिक्के कम',
ar:'مغامرة الميناء|دورة|الجولة الحالية|خزانة الملابس|مهارات|صندوق يومي|ملابس|كرات|مهارات|سرعة|قفز|مخزون السبانخ|مستوى|أقصى|مجهز|تجهيز|اجمع العملات كل يوم|تم الاستلام|استلم|ضاعف العملات|غير متاح أو العملات غير كافية',
it:'Avventura al porto|Circuito|Turno attuale|Guardaroba|Abilità|Scrigno quotidiano|Costumi|Palloni|Abilità|Velocità|Salto|Riserva di spinaci|Livello|MAX|Equipaggiato|Equipaggia|Raccogli monete ogni giorno|Riscosso|Riscuoti|Raddoppia monete|Non disponibile o monete insufficienti',
ur:'بندرگاہ مہم|سرکٹ|موجودہ راؤنڈ|الماری|مہارتیں|روزانہ صندوق|لباس|گیندیں|مہارتیں|رفتار|چھلانگ|پالک کا ذخیرہ|سطح|زیادہ سے زیادہ|پہنا ہوا|پہنیں|روز سکے حاصل کریں|حاصل شدہ|حاصل کریں|سکے دوگنے|دستیاب نہیں یا سکے کم ہیں',
vi:'Phiêu lưu bến cảng|Giải đấu|Vòng hiện tại|Tủ đồ|Kỹ năng|Rương hằng ngày|Trang phục|Bóng|Kỹ năng|Tốc độ|Nhảy|Kho rau bina|Cấp|MAX|Đang dùng|Trang bị|Nhận xu mỗi ngày|Đã nhận|Nhận|Nhân đôi xu|Không khả dụng hoặc không đủ xu',
zh:'港口冒险|巡回赛|当前轮次|衣柜|技能|每日宝箱|服装|排球|技能|步法|跳跃|菠菜储备|等级|满级|已装备|装备|每天领取金币|已领取|领取|金币翻倍|不可用或金币不足',
bn:'বন্দরের অভিযান|সার্কিট|বর্তমান রাউন্ড|পোশাক|দক্ষতা|দৈনিক সিন্দুক|পোশাক|বল|দক্ষতা|গতি|লাফ|পালংয়ের মজুত|লেভেল|সর্বোচ্চ|পরা আছে|পরো|প্রতিদিন কয়েন নাও|নেওয়া হয়েছে|নাও|দ্বিগুণ কয়েন|পাওয়া যাচ্ছে না বা কয়েন কম'
};
const all=Object.fromEntries(Object.entries(rows).map(([code,row])=>[code,Object.fromEntries(keys.map((k,i)=>[k,row.split('|')[i]]))]));
export const extraWords=code=>all[code]||all.en;
