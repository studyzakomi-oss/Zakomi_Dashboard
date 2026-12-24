/* إحداثيات تقريبية لمراكز المدن. لإضافة مدينة: معرّف لاتيني فريد، ثم الدولة والاسم والعرض والطول. */
const RAW = `
mr|موريتانيا|nouakchott:نواكشوط:18.08:-15.97|nouadhibou:نواذيبو:20.94:-17.04|zouerate:الزويرات:22.73:-12.47|kiffa:كيفة:16.62:-11.40|rosso:روصو:16.51:-15.80
ma|المغرب|rabat:الرباط:34.02:-6.84|casablanca:الدار البيضاء:33.57:-7.59|marrakesh:مراكش:31.63:-8.00|fes:فاس:34.03:-5.00|tangier:طنجة:35.77:-5.80|agadir:أكادير:30.42:-9.60
dz|الجزائر|algiers:الجزائر العاصمة:36.75:3.06|oran:وهران:35.70:-0.63|constantine:قسنطينة:36.37:6.61|annaba:عنابة:36.90:7.77|ouargla:ورقلة:31.95:5.33
tn|تونس|tunis:تونس العاصمة:36.81:10.18|sousse:سوسة:35.83:10.61|sfax:صفاقس:34.74:10.76|kairouan:القيروان:35.68:10.10|gabes:قابس:33.88:10.10
ly|ليبيا|tripoli:طرابلس:32.89:13.19|benghazi:بنغازي:32.12:20.07|misrata:مصراتة:32.38:15.09|sabha:سبها:27.04:14.43
eg|مصر|cairo:القاهرة:30.04:31.24|alexandria:الإسكندرية:31.20:29.92|mansoura:المنصورة:31.04:31.38|asyut:أسيوط:27.18:31.18|aswan:أسوان:24.09:32.90
sd|السودان|khartoum:الخرطوم:15.50:32.56|portsudan:بورتسودان:19.62:37.22
sa|السعودية|makkah:مكة المكرمة:21.42:39.83|madinah:المدينة المنورة:24.47:39.61|riyadh:الرياض:24.71:46.68|jeddah:جدة:21.49:39.19|dammam:الدمام:26.43:50.10|abha:أبها:18.22:42.51|tabuk:تبوك:28.38:36.57
ae|الإمارات|abudhabi:أبوظبي:24.45:54.38|dubai:دبي:25.20:55.27|sharjah:الشارقة:25.35:55.42
gulf|الخليج واليمن|kuwait:الكويت:29.38:47.99|doha:الدوحة:25.29:51.53|manama:المنامة:26.23:50.59|muscat:مسقط:23.59:58.41|sanaa:صنعاء:15.37:44.19|aden:عدن:12.79:45.02
sham|الشام والعراق|quds:القدس:31.77:35.22|gaza:غزة:31.50:34.47|nablus:نابلس:32.22:35.25|amman:عمّان:31.95:35.93|irbid:إربد:32.56:35.85|beirut:بيروت:33.89:35.50|damascus:دمشق:33.51:36.29|aleppo:حلب:36.20:37.13|baghdad:بغداد:33.31:44.37|basra:البصرة:30.51:47.78|mosul:الموصل:36.34:43.13|erbil:أربيل:36.19:44.01
africa|أفريقيا|dakar:داكار:14.72:-17.47|bamako:باماكو:12.64:-8.00|niamey:نيامي:13.51:2.11|ndjamena:نجامينا:12.13:15.06|kano:كانو:12.00:8.52|djibouti:جيبوتي:11.59:43.15|mogadishu:مقديشو:2.05:45.32|nairobi:نيروبي:-1.29:36.82|moroni:موروني:-11.70:43.26
asia|آسيا|istanbul:إسطنبول:41.01:28.98|ankara:أنقرة:39.93:32.86|tehran:طهران:35.69:51.39|kabul:كابل:34.56:69.21|karachi:كراتشي:24.86:67.01|lahore:لاهور:31.55:74.34|delhi:دلهي:28.61:77.21|dhaka:دكا:23.81:90.41|kualalumpur:كوالالمبور:3.14:101.69|jakarta:جاكرتا:-6.21:106.85
europe|أوروبا|paris:باريس:48.86:2.35|marseille:مرسيليا:43.30:5.37|lyon:ليون:45.76:4.84|brussels:بروكسل:50.85:4.35|amsterdam:أمستردام:52.37:4.90|berlin:برلين:52.52:13.40|munich:ميونخ:48.14:11.58|frankfurt:فرانكفورت:50.11:8.68|london:لندن:51.51:-0.13|madrid:مدريد:40.42:-3.70|rome:روما:41.90:12.50|vienna:فيينا:48.21:16.37|stockholm:ستوكهولم:59.33:18.07
america|أمريكا وأستراليا|newyork:نيويورك:40.71:-74.01|chicago:شيكاغو:41.88:-87.63|houston:هيوستن:29.76:-95.37|losangeles:لوس أنجلوس:34.05:-118.24|toronto:تورونتو:43.65:-79.38|montreal:مونتريال:45.50:-73.57|sydney:سيدني:-33.87:151.21`;

/** [{label, cities: [{id, name, lat, lng}]}] */
export const COUNTRIES = RAW.trim().split('\n').map(line => {
  const [, label, ...cs] = line.split('|');
  return { label, cities: cs.map(c => { const [id, name, lat, lng] = c.split(':'); return { id, name, lat: +lat, lng: +lng }; }) };
});
export const CITIES = COUNTRIES.flatMap(c => c.cities);
export const cityById = id => CITIES.find(c => c.id === id) || null;

/** المكان المختار من الإعدادات: مدينة من القائمة، أو إحداثيات يدوية، أو null */
export function placeOf(cfg, customName) {
  if (cfg.city === 'custom') {
    const { lat, lng } = cfg;
    return lat !== '' && lng !== '' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { id: 'custom', name: customName, lat: +lat, lng: +lng } : null;
  }
  return cityById(cfg.city);
}
