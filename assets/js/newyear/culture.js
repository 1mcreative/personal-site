// What New Year looks and sounds like where the visitor is: the greeting in
// their language, ten to one in words, colours, music and one custom.

// Greeting and language tag.
const LANG = {
  en: ["Happy New Year!", "en"],
  hi: ["नया साल मुबारक", "hi"], gu: ["નવા વર્ષની શુભકામનાઓ", "gu"], mr: ["नवीन वर्षाच्या हार्दिक शुभेच्छा", "mr"],
  ta: ["இனிய புத்தாண்டு நல்வாழ்த்துகள்", "ta"], te: ["నూతన సంవత్సర శుభాకాంక్షలు", "te"], kn: ["ಹೊಸ ವರ್ಷದ ಶುಭಾಶಯಗಳು", "kn"],
  ml: ["പുതുവത്സരാശംസകൾ", "ml"], bn: ["নতুন বছরের শুভেচ্ছা", "bn"], pa: ["ਨਵਾਂ ਸਾਲ ਮੁਬਾਰਕ", "pa"],
  or: ["ନୂତନ ବର୍ଷର ଶୁଭେଚ୍ଛା", "or"], as: ["নৱবৰ্ষৰ শুভেচ্ছা", "as"], ur: ["نیا سال مبارک", "ur"], ne: ["नयाँ वर्षको शुभकामना", "ne"],
  si: ["සුභ නව වසරක් වේවා", "si"], ar: ["كل عام وأنتم بخير", "ar"], he: ["שנה אזרחית טובה", "he"], tr: ["Mutlu yıllar!", "tr"],
  ja: ["あけましておめでとう", "ja"], zh: ["新年快乐", "zh-CN"], zht: ["新年快樂", "zh-TW"], ko: ["새해 복 많이 받으세요", "ko"],
  th: ["สวัสดีปีใหม่", "th"], vi: ["Chúc mừng năm mới!", "vi"], id: ["Selamat Tahun Baru!", "id"], ms: ["Selamat Tahun Baru!", "ms"], tl: ["Manigong Bagong Taon!", "fil"],
  es: ["¡Feliz Año Nuevo!", "es"], pt: ["Feliz Ano Novo!", "pt"], fr: ["Bonne année\u00a0!", "fr"], de: ["Frohes neues Jahr!", "de"], at: ["Prosit Neujahr!", "de"],
  it: ["Buon anno!", "it"], nl: ["Gelukkig nieuwjaar!", "nl"], pl: ["Szczęśliwego Nowego Roku!", "pl"], cs: ["Šťastný nový rok!", "cs"], sk: ["Šťastný nový rok!", "sk"], ro: ["La mulți ani!", "ro"],
  hu: ["Boldog új évet!", "hu"], el: ["Καλή χρονιά!", "el"], ru: ["С Новым годом!", "ru"], uk: ["З Новим роком!", "uk"], sv: ["Gott nytt år!", "sv"],
  no: ["Godt nytt år!", "nb"], da: ["Godt nytår!", "da"], fi: ["Hyvää uutta vuotta!", "fi"], ga: ["Athbhliain faoi mhaise!", "ga"], sw: ["Heri ya Mwaka Mpya!", "sw"],
};

// Indian states by the location service's codes; anywhere else in India is Hindi.
const STATES = { GJ: "gu", MH: "mr", TN: "ta", PY: "ta", TG: "te", TS: "te", AP: "te", KA: "kn", KL: "ml", WB: "bn", TR: "bn", PB: "pa", OD: "or", OR: "or", AS: "as", JK: "ur", ML: "en", MZ: "en", NL: "en" };
const SOUTH = ["ta", "te", "kn", "ml"];

// Ten to one, as words.
const WORDS = {
  hi: "दस नौ आठ सात छह पाँच चार तीन दो एक", gu: "દસ નવ આઠ સાત છ પાંચ ચાર ત્રણ બે એક", mr: "दहा नऊ आठ सात सहा पाच चार तीन दोन एक",
  ta: "பத்து ஒன்பது எட்டு ஏழு ஆறு ஐந்து நான்கு மூன்று இரண்டு ஒன்று", te: "పది తొమ్మిది ఎనిమిది ఏడు ఆరు ఐదు నాలుగు మూడు రెండు ఒకటి", kn: "ಹತ್ತು ಒಂಬತ್ತು ಎಂಟು ಏಳು ಆರು ಐದು ನಾಲ್ಕು ಮೂರು ಎರಡು ಒಂದು",
  ml: "പത്ത് ഒമ്പത് എട്ട് ഏഴ് ആറ് അഞ്ച് നാല് മൂന്ന് രണ്ട് ഒന്ന്", bn: "দশ নয় আট সাত ছয় পাঁচ চার তিন দুই এক", pa: "ਦਸ ਨੌਂ ਅੱਠ ਸੱਤ ਛੇ ਪੰਜ ਚਾਰ ਤਿੰਨ ਦੋ ਇੱਕ",
  or: "ଦଶ ନଅ ଆଠ ସାତ ଛଅ ପାଞ୍ଚ ଚାରି ତିନି ଦୁଇ ଏକ", as: "দহ ন আঠ সাত ছয় পাঁচ চাৰি তিনি দুই এক", ur: "دس نو آٹھ سات چھ پانچ چار تین دو ایک", ne: "दश नौ आठ सात छ पाँच चार तीन दुई एक",
  si: "දහය නවය අට හත හය පහ හතර තුන දෙක එක", ar: "عشرة تسعة ثمانية سبعة ستة خمسة أربعة ثلاثة اثنان واحد", he: "עשר תשע שמונה שבע שש חמש ארבע שלוש שתיים אחת", tr: "On Dokuz Sekiz Yedi Altı Beş Dört Üç İki Bir",
  ja: "じゅう きゅう はち なな ろく ご よん さん に いち", zh: "十 九 八 七 六 五 四 三 二 一", zht: "十 九 八 七 六 五 四 三 二 一", ko: "십 구 팔 칠 육 오 사 삼 이 일",
  th: "สิบ เก้า แปด เจ็ด หก ห้า สี่ สาม สอง หนึ่ง", vi: "Mười Chín Tám Bảy Sáu Năm Bốn Ba Hai Một", id: "Sepuluh Sembilan Delapan Tujuh Enam Lima Empat Tiga Dua Satu", ms: "Sepuluh Sembilan Lapan Tujuh Enam Lima Empat Tiga Dua Satu", tl: "Sampu Siyam Walo Pito Anim Lima Apat Tatlo Dalawa Isa",
  es: "Diez Nueve Ocho Siete Seis Cinco Cuatro Tres Dos Uno", pt: "Dez Nove Oito Sete Seis Cinco Quatro Três Dois Um", fr: "Dix Neuf Huit Sept Six Cinq Quatre Trois Deux Un", de: "Zehn Neun Acht Sieben Sechs Fünf Vier Drei Zwei Eins", at: "Zehn Neun Acht Sieben Sechs Fünf Vier Drei Zwei Eins",
  it: "Dieci Nove Otto Sette Sei Cinque Quattro Tre Due Uno", nl: "Tien Negen Acht Zeven Zes Vijf Vier Drie Twee Een", pl: "Dziesięć Dziewięć Osiem Siedem Sześć Pięć Cztery Trzy Dwa Jeden", cs: "Deset Devět Osm Sedm Šest Pět Čtyři Tři Dva Jedna", sk: "Desať Deväť Osem Sedem Šesť Päť Štyri Tri Dva Jeden",
  ro: "Zece Nouă Opt Șapte Șase Cinci Patru Trei Doi Unu", hu: "Tíz Kilenc Nyolc Hét Hat Öt Négy Három Kettő Egy", el: "Δέκα Εννέα Οκτώ Επτά Έξι Πέντε Τέσσερα Τρία Δύο Ένα", ru: "Десять Девять Восемь Семь Шесть Пять Четыре Три Два Один", uk: "Десять Дев’ять Вісім Сім Шість П’ять Чотири Три Два Один",
  sv: "Tio Nio Åtta Sju Sex Fem Fyra Tre Två Ett", no: "Ti Ni Åtte Sju Seks Fem Fire Tre To En", da: "Ti Ni Otte Syv Seks Fem Fire Tre To En", fi: "Kymmenen Yhdeksän Kahdeksan Seitsemän Kuusi Viisi Neljä Kolme Kaksi Yksi", ga: "Deich Naoi Ocht Seacht Sé Cúig Ceathair Trí Dó Aon", sw: "Kumi Tisa Nane Saba Sita Tano Nne Tatu Mbili Moja",
};

// Families: five colours, the room first (the Earth, letters and fireworks share the rest), and the music.
const LOOK = {
  india: { colors: ["#F2A900", "#D81E5B", "#006D77", "#FFF0D2", "#E4572E"], music: "india" },
  south: { colors: ["#C1121F", "#F2B705", "#0B6E4F", "#FFF0D2", "#F26419"], music: "south" },
  japan: { colors: ["#F4B6C2", "#1D3461", "#F3EEE3", "#C8102E", "#E0C068"], music: "japan" },
  china: { colors: ["#C8102E", "#FFC72C", "#F7E7CE", "#E4572E", "#14532D"], music: "china" },
  korea: { colors: ["#1B4DB1", "#F5B700", "#D7263D", "#F5F1E8", "#2A9D6F"], music: "korea" },
  mexico: { colors: ["#E6007E", "#FFB000", "#00857C", "#FFF1DC", "#F4511E"], music: "latin" },
  spain: { colors: ["#F2B500", "#C60B1E", "#FBE9D0", "#1F6F5C", "#E8622C"], music: "spain" },
  brazil: { colors: ["#FFD500", "#009739", "#F6F1DE", "#1B62C5", "#FF6B35"], music: "brazil" },
  arabia: { colors: ["#0F5E5A", "#E9C46A", "#F7EFE0", "#C8553D", "#1E3A5F"], music: "arabia" },
  africa: { colors: ["#E85D04", "#FFBA08", "#1B7F4B", "#F8EAD0", "#B5172F"], music: "africa" },
  gamelan: { colors: ["#1F6F78", "#F4B942", "#D1495B", "#F7EBD5", "#8C2F12"], music: "gamelan" },
  west: { colors: ["#1D4ED8", "#FFC83D", "#FF5A36", "#F4F1EA", "#0E7C5B"], music: "west" },
};

// country: [language, look, custom]. Anything missing is English and "west".
const PLACES = {
  IN: ["hi", "india"], NP: ["ne", "india"], BD: ["bn", "india"], PK: ["ur", "arabia"], LK: ["si", "south"],
  JP: ["ja", "japan", "Temple bells ring 108 times tonight."], CN: ["zh", "china"], TW: ["zht", "china"], HK: ["zht", "china"], MO: ["zht", "china"], SG: ["en", "china"], MY: ["ms", "gamelan"], KR: ["ko", "korea", "The Bosingak bell rings 33 times at midnight."],
  VN: ["vi", "china"], TH: ["th", "gamelan"], ID: ["id", "gamelan"], PH: ["tl", "gamelan", "Wear polka dots: round shapes bring luck."],
  ES: ["es", "spain", "Twelve grapes, one for each bell."], MX: ["es", "mexico", "Twelve grapes, twelve wishes."], AR: ["es", "mexico"], CO: ["es", "mexico", "Walk an empty suitcase around the block to travel more."], CL: ["es", "mexico"], PE: ["es", "mexico"], VE: ["es", "mexico"], EC: ["es", "mexico"], UY: ["es", "mexico"], CR: ["es", "mexico"], GT: ["es", "mexico"],
  BR: ["pt", "brazil", "Wear white and jump seven waves."], PT: ["pt", "spain", "Twelve raisins, twelve wishes."],
  AE: ["ar", "arabia"], SA: ["ar", "arabia"], QA: ["ar", "arabia"], KW: ["ar", "arabia"], OM: ["ar", "arabia"], BH: ["ar", "arabia"], EG: ["ar", "arabia"], MA: ["ar", "arabia"], JO: ["ar", "arabia"], LB: ["ar", "arabia"], TN: ["ar", "arabia"], TR: ["tr", "arabia"], IL: ["he", "arabia"],
  NG: ["en", "africa"], GH: ["en", "africa"], KE: ["sw", "africa"], TZ: ["sw", "africa"], ZA: ["en", "africa"], UG: ["en", "africa"],
  FR: ["fr", "west"], BE: ["nl", "west"], NL: ["nl", "west"], DE: ["de", "west"], AT: ["at", "west", "The Pummerin bell, then a waltz."], CH: ["de", "west"], IT: ["it", "west", "Lentils after midnight, for a rich year."],
  PL: ["pl", "west"], CZ: ["cs", "west"], SK: ["sk", "west"], RO: ["ro", "west"], HU: ["hu", "west"], GR: ["el", "west", "Break a pomegranate at the door for luck."], RU: ["ru", "west"], UA: ["uk", "west"],
  SE: ["sv", "west"], NO: ["no", "west"], DK: ["da", "west", "Jump off a chair into the new year."], FI: ["fi", "west"], IE: ["ga", "west"], GB: ["en", "west", "Link arms: it is time for Auld Lang Syne."], US: ["en", "west"], CA: ["en", "west"], AU: ["en", "west"], NZ: ["en", "west"],
};

export function cultureFor(country, state) {
  let [lang, look, custom] = PLACES[country] || ["en", "west"];
  if (country === "IN") {
    lang = STATES[state] || "hi";
    if (SOUTH.includes(lang)) look = "south";
  }
  const [greeting, tag] = LANG[lang];
  return { ...LOOK[look], greeting, tag, custom: custom || "", words: (WORDS[lang] || "").split(" "), rtl: ["ar", "ur", "he"].includes(tag) };
}

// Places by time zone, for "Already 2027 in ...".
export const CITIES = [
  ["Kiritimati", "Pacific/Kiritimati"], ["Auckland", "Pacific/Auckland"], ["Sydney", "Australia/Sydney"],
  ["Tokyo", "Asia/Tokyo"], ["Seoul", "Asia/Seoul"], ["Shanghai", "Asia/Shanghai"], ["Manila", "Asia/Manila"], ["Singapore", "Asia/Singapore"],
  ["Bangkok", "Asia/Bangkok"], ["Jakarta", "Asia/Jakarta"], ["Dhaka", "Asia/Dhaka"], ["Kathmandu", "Asia/Kathmandu"], ["Delhi", "Asia/Kolkata"], ["Mumbai", "Asia/Kolkata"],
  ["Karachi", "Asia/Karachi"], ["Dubai", "Asia/Dubai"], ["Moscow", "Europe/Moscow"], ["Istanbul", "Europe/Istanbul"], ["Nairobi", "Africa/Nairobi"], ["Cairo", "Africa/Cairo"],
  ["Johannesburg", "Africa/Johannesburg"], ["Athens", "Europe/Athens"], ["Berlin", "Europe/Berlin"], ["Paris", "Europe/Paris"], ["Madrid", "Europe/Madrid"], ["Lagos", "Africa/Lagos"],
  ["London", "Europe/London"], ["Reykjavik", "Atlantic/Reykjavik"], ["Rio de Janeiro", "America/Sao_Paulo"], ["Buenos Aires", "America/Argentina/Buenos_Aires"], ["New York", "America/New_York"],
  ["Bogota", "America/Bogota"], ["Lima", "America/Lima"], ["Mexico City", "America/Mexico_City"], ["Chicago", "America/Chicago"], ["Denver", "America/Denver"], ["Los Angeles", "America/Los_Angeles"],
  ["Anchorage", "America/Anchorage"], ["Honolulu", "Pacific/Honolulu"],
];

// The instant a time zone reaches Jan 1 of that year.
export function midnightIn(zone, year) {
  const utc = Date.UTC(year, 0, 1);
  const p = {};
  new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(utc).forEach((x) => (p[x.type] = +x.value));
  return utc - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - utc);
}
