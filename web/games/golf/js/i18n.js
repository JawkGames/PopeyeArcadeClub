// Arayüz çevirileri (16 dil). Golf sonuç adları (Hole in One, Eagle, Birdie, Par, Bogey) uluslararası terim olarak her dilde aynıdır.
// "Popeye" adı her dilde aynı kalır.
import { LANGUAGES, deviceLanguage } from './languages.js';
import { read, save } from './save.js';
const keys = (
  'play best resume menu pause language ad error hole par strokes total next retry courses card hint ' +
  'splash free spinStart locked super ball c1 c2 c3 c4 nextCourse finish limit anchors'
).split(' ');
const rows = {
  en: 'Play|Best|Resume|Menu|Paused|Language|Watch ad|Unavailable|Hole|Par|Strokes|Total|Next hole|Retry hole|Courses|Scorecard|Pull back, aim and let go!|Splash! +1 stroke|Free retry|Start next course with spinach|Locked|Super shot!|Ball|Sunny Pier|Fish Market|Lighthouse Point|Storm Dock|Next course|Finish|Stroke limit|Golden anchors',
  tr: 'Oyna|Rekor|Devam|Menü|Duraklatıldı|Dil|Reklam izle|Kullanılamıyor|Delik|Par|Vuruş|Toplam|Sonraki delik|Deliği tekrarla|Parkurlar|Skor kartı|Geri çek, nişan al ve bırak!|Şap! +1 vuruş|Cezasız tekrar|Sonraki parkura ıspanakla başla|Kilitli|Süper vuruş!|Top|Güneşli İskele|Balık Pazarı|Fener Burnu|Fırtınalı Rıhtım|Sonraki parkur|Bitir|Vuruş sınırı|Altın çapalar',
  es: 'Jugar|Récord|Continuar|Menú|Pausa|Idioma|Ver anuncio|No disponible|Hoyo|Par|Golpes|Total|Siguiente hoyo|Repetir hoyo|Recorridos|Tarjeta|¡Tira hacia atrás, apunta y suelta!|¡Al agua! +1 golpe|Repetir gratis|Empieza el siguiente con espinacas|Bloqueado|¡Supergolpe!|Bola|Muelle Soleado|Mercado de Pescado|Punta del Faro|Muelle de Tormenta|Siguiente recorrido|Terminar|Límite de golpes|Anclas de oro',
  hi: 'खेलें|सर्वश्रेष्ठ|जारी रखें|मेनू|विराम|भाषा|विज्ञापन देखें|उपलब्ध नहीं|होल|पार|शॉट|कुल|अगला होल|होल दोबारा|कोर्स|स्कोर कार्ड|पीछे खींचें, निशाना लगाएँ और छोड़ें!|छपाक! +1 शॉट|मुफ़्त दोबारा|अगला कोर्स पालक के साथ|बंद|सुपर शॉट!|गेंद|धूप वाला घाट|मछली बाज़ार|लाइटहाउस पॉइंट|तूफ़ानी गोदी|अगला कोर्स|ख़त्म|शॉट सीमा|सुनहरे लंगर',
  pt: 'Jogar|Recorde|Continuar|Menu|Pausa|Idioma|Ver anúncio|Indisponível|Buraco|Par|Tacadas|Total|Próximo buraco|Repetir buraco|Percursos|Cartão|Puxe, mire e solte!|Splash! +1 tacada|Repetir grátis|Comece o próximo com espinafre|Bloqueado|Supertacada!|Bola|Píer Ensolarado|Mercado de Peixe|Ponta do Farol|Cais da Tempestade|Próximo percurso|Concluir|Limite de tacadas|Âncoras de ouro',
  fil: 'Maglaro|Pinakamataas|Ituloy|Menu|Nakahinto|Wika|Manood ng ad|Hindi magagamit|Butas|Par|Palo|Kabuuan|Susunod na butas|Ulitin ang butas|Mga kurso|Scorecard|Hilahin pabalik, tumutok at bitawan!|Splash! +1 palo|Libreng ulit|Simulan ang susunod nang may spinach|Naka-lock|Super palo!|Bola|Maaraw na Pantalan|Palengke ng Isda|Dulo ng Parola|Daungan ng Bagyo|Susunod na kurso|Tapusin|Hangganan ng palo|Gintong angkla',
  id: 'Main|Rekor|Lanjut|Menu|Jeda|Bahasa|Tonton iklan|Tidak tersedia|Lubang|Par|Pukulan|Total|Lubang berikut|Ulangi lubang|Lapangan|Kartu skor|Tarik, bidik, dan lepas!|Byur! +1 pukulan|Ulang gratis|Mulai lapangan berikut dengan bayam|Terkunci|Pukulan super!|Bola|Dermaga Cerah|Pasar Ikan|Tanjung Mercusuar|Dermaga Badai|Lapangan berikut|Selesai|Batas pukulan|Jangkar emas',
  ru: 'Играть|Рекорд|Продолжить|Меню|Пауза|Язык|Смотреть рекламу|Недоступно|Лунка|Пар|Удары|Всего|Следующая лунка|Повторить лунку|Поля|Счётная карта|Оттяни, прицелься и отпусти!|Плюх! +1 удар|Бесплатный повтор|Начать следующее поле со шпинатом|Закрыто|Суперудар!|Мяч|Солнечный причал|Рыбный рынок|Мыс маяка|Штормовой док|Следующее поле|Завершить|Предел ударов|Золотые якоря',
  ko: '시작|최고|계속|메뉴|일시 정지|언어|광고 보기|사용 불가|홀|파|타수|합계|다음 홀|홀 다시|코스|스코어카드|뒤로 당겨 조준하고 놓으세요!|풍덩! +1타|무료 재시도|다음 코스를 시금치와 함께 시작|잠김|슈퍼 샷!|공|햇살 부두|수산 시장|등대 곶|폭풍 부두|다음 코스|완료|타수 한도|황금 닻',
  ms: 'Main|Terbaik|Sambung|Menu|Jeda|Bahasa|Tonton iklan|Tidak tersedia|Lubang|Par|Pukulan|Jumlah|Lubang seterusnya|Ulang lubang|Padang|Kad skor|Tarik, bidik dan lepaskan!|Plup! +1 pukulan|Ulang percuma|Mula padang seterusnya dengan bayam|Dikunci|Pukulan super!|Bola|Jeti Cerah|Pasar Ikan|Tanjung Rumah Api|Dok Ribut|Padang seterusnya|Tamat|Had pukulan|Sauh emas',
  it: 'Gioca|Record|Riprendi|Menu|Pausa|Lingua|Guarda annuncio|Non disponibile|Buca|Par|Colpi|Totale|Buca successiva|Ripeti buca|Percorsi|Segnapunti|Tira indietro, mira e lascia!|Splash! +1 colpo|Riprova gratis|Inizia il prossimo con gli spinaci|Bloccato|Supercolpo!|Palla|Molo Assolato|Mercato del Pesce|Punta del Faro|Molo della Tempesta|Percorso successivo|Fine|Limite colpi|Ancore d’oro',
  de: 'Spielen|Rekord|Weiter|Menü|Pause|Sprache|Werbung ansehen|Nicht verfügbar|Loch|Par|Schläge|Gesamt|Nächstes Loch|Loch wiederholen|Kurse|Scorekarte|Zurückziehen, zielen und loslassen!|Platsch! +1 Schlag|Gratis wiederholen|Nächsten Kurs mit Spinat starten|Gesperrt|Superschlag!|Ball|Sonnensteg|Fischmarkt|Leuchtturmspitze|Sturmkai|Nächster Kurs|Fertig|Schlaglimit|Goldene Anker',
  fr: 'Jouer|Record|Reprendre|Menu|Pause|Langue|Voir une pub|Indisponible|Trou|Par|Coups|Total|Trou suivant|Rejouer le trou|Parcours|Carte de score|Tire, vise et relâche !|Plouf ! +1 coup|Rejouer gratuitement|Commencer le suivant avec des épinards|Verrouillé|Super coup !|Balle|Jetée Ensoleillée|Marché aux Poissons|Pointe du Phare|Quai de la Tempête|Parcours suivant|Terminer|Limite de coups|Ancres d’or',
  ar: 'العب|الأفضل|متابعة|القائمة|توقف مؤقت|اللغة|شاهد إعلانًا|غير متاح|الحفرة|المعدل|الضربات|المجموع|الحفرة التالية|إعادة الحفرة|الملاعب|بطاقة النتائج|اسحب للخلف وصوّب ثم اترك!|سبلاش! +1 ضربة|إعادة مجانية|ابدأ الملعب التالي بالسبانخ|مقفل|ضربة خارقة!|الكرة|الرصيف المشمس|سوق السمك|رأس المنارة|رصيف العاصفة|الملعب التالي|إنهاء|حد الضربات|المراسي الذهبية',
  ur: 'کھیلیں|بہترین|جاری رکھیں|مینو|وقفہ|زبان|اشتہار دیکھیں|دستیاب نہیں|سوراخ|پار|اسٹروک|کل|اگلا سوراخ|سوراخ دوبارہ|کورس|اسکور کارڈ|پیچھے کھینچیں، نشانہ لیں اور چھوڑیں!|چھپاک! +1 اسٹروک|مفت دوبارہ|اگلا کورس پالک کے ساتھ|بند|سپر شاٹ!|گیند|دھوپ والی جیٹی|مچھلی بازار|لائٹ ہاؤس پوائنٹ|طوفانی گودی|اگلا کورس|ختم|اسٹروک حد|سنہری لنگر',
  ja: 'プレイ|ベスト|再開|メニュー|一時停止|言語|広告を見る|利用不可|ホール|パー|打数|合計|次のホール|ホールをやり直す|コース|スコアカード|引いて狙って離そう！|ポチャン！+1打|無料でやり直し|次のコースをほうれん草で開始|ロック中|スーパーショット！|ボール|晴れの桟橋|魚市場|灯台岬|嵐の波止場|次のコース|終了|打数上限|金のいかり',
  vi: 'Chơi|Kỷ lục|Tiếp tục|Menu|Tạm dừng|Ngôn ngữ|Xem quảng cáo|Không khả dụng|Lỗ|Par|Gậy|Tổng|Lỗ tiếp theo|Đánh lại lỗ|Sân|Bảng điểm|Kéo lùi, ngắm và thả!|Tõm! +1 gậy|Đánh lại miễn phí|Bắt đầu sân sau với rau bina|Đã khóa|Cú đánh siêu mạnh!|Bóng|Cầu tàu Nắng|Chợ Cá|Mũi Hải đăng|Bến Bão|Sân tiếp theo|Kết thúc|Giới hạn gậy|Mỏ neo vàng',
  zh: '开始|最佳|继续|菜单|已暂停|语言|看广告|不可用|球洞|标准杆|杆数|总计|下一洞|重打此洞|球场|记分卡|往后拉、瞄准、松手！|扑通！+1 杆|免费重打|用菠菜开始下一个球场|已锁定|超级击球！|球|阳光码头|鱼市场|灯塔岬|风暴船坞|下一个球场|完成|杆数上限|金锚',
  bn: 'খেলো|সেরা|চালিয়ে যাও|মেনু|থামানো|ভাষা|বিজ্ঞাপন দেখো|পাওয়া যাচ্ছে না|গর্ত|পার|শট|মোট|পরের গর্ত|গর্ত আবার|কোর্স|স্কোরকার্ড|পেছনে টানো, নিশানা করো, ছেড়ে দাও!|ঝপাং! +১ শট|ফ্রি আবার|পরের কোর্স পালং দিয়ে শুরু|বন্ধ|সুপার শট!|বল|রোদেলা জেটি|মাছের বাজার|বাতিঘর অন্তরীপ|ঝড়ের ডক|পরের কোর্স|শেষ|শটের সীমা|সোনালি নোঙর'
};
export const RESULT = ['Hole in One!', 'Albatross!', 'Eagle!', 'Birdie!', 'Par', 'Bogey', 'Double Bogey'];
export let lang, rtl;
export const t = {};
export function select(code) {
  lang = LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  rtl = !!lang.rtl;
  const words = (rows[lang.code] || rows.en).split('|');
  const en = rows.en.split('|');
  keys.forEach((k, i) => (t[k] = words[i] || en[i]));
  save('language', lang.code);
}
// Delik sonucunun adı (vuruş - par)
export function resultName(strokes, par) {
  if (strokes === 1) return RESULT[0];
  const d = strokes - par;
  if (d <= -3) return RESULT[1];
  if (d === -2) return RESULT[2];
  if (d === -1) return RESULT[3];
  if (d === 0) return RESULT[4];
  if (d === 1) return RESULT[5];
  if (d === 2) return RESULT[6];
  return '+' + d;
}
select(read('language', deviceLanguage()));
