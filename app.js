const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const panel = $("#contentPanel"), panelTitle = $("#panelTitle"), panelContent = $("#panelContent");
const miscAzkar = [
    ["سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ","ذكر"],
    ["اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ","ذكر"],
    ["رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ","دعاء قرآني"]
];
let adhkarData=null;
const surahs = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
let tasbih = Number(localStorage.getItem("zad_tasbih") || 0);
const _now = new Date();
const todayKey = `${_now.getFullYear()}-${String(_now.getMonth()+1).padStart(2,"0")}-${String(_now.getDate()).padStart(2,"0")}`;
const AR_DIGITS="٠١٢٣٤٥٦٧٨٩";
const arNum=v=>String(v).replace(/\d/g,d=>AR_DIGITS[d]);
const arTime=hms=>arNum(hms);
const PRAYER_NAMES={Fajr:"الفجر",Sunrise:"الشروق",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"};
const NEXT_PRAYER_KEYS=["Fajr","Dhuhr","Asr","Maghrib","Isha"];
const CITY_COORDS={"الرياض":[24.7136,46.6753],"جدة":[21.4858,39.1925],"مكة المكرمة":[21.3891,39.8579],"المدينة المنورة":[24.5247,39.5692],"الدمام":[26.4207,50.0888],"نجران":[17.4933,44.1277],"أبها":[18.2164,42.5053],"تبوك":[28.3998,36.5715],"بريدة":[26.3260,43.9750],"الطائف":[21.2703,40.4158],"القاهرة":[30.0444,31.2357],"عمّان":[31.9454,35.9284],"دبي":[25.2048,55.2708]};
const WINDS=["شمال","شمال شرق","شرق","جنوب شرق","جنوب","جنوب غرب","غرب","شمال غرب"];
let savedCity=localStorage.getItem("zad_city")||"الرياض";
let savedCountry=localStorage.getItem("zad_country")||"السعودية";
let prayerData=null;
let citiesData=[];
const KAABA={lat:21.4225079,lng:39.8261890};
let countdownTimer=null;
let renderedPrayerKey="";
let prayerRequest=0;
function parseHM(s){const m=String(s||"").match(/(\d{1,2}):(\d{2})/);return m?[Number(m[1]),Number(m[2])]:null;}
function nextPrayerInfo(){
  if(!prayerData)return null;
  const now=new Date();
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  for(const key of NEXT_PRAYER_KEYS){
    const hm=parseHM(prayerData.timings[key]);if(!hm)continue;
    const d=new Date(today);d.setHours(hm[0],hm[1],0,0);
    if(d>now)return {key,name:PRAYER_NAMES[key],time:prayerData.timings[key],date:d,tomorrow:false};
  }
  const hm=parseHM(prayerData.timings.Fajr);if(!hm)return null;
  const d=new Date(today);d.setDate(d.getDate()+1);d.setHours(hm[0],hm[1],0,0);
  return {key:"Fajr",name:PRAYER_NAMES.Fajr,time:prayerData.timings.Fajr,date:d,tomorrow:true};
}
function fmtCountdown(ms){
  if(ms<0)ms=0;
  const s=Math.floor(ms/1000);
  const h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;
  const pad=n=>String(n).padStart(2,"0");
  return arNum(`${pad(h)}:${pad(m)}:${pad(sec)}`);
}
function paintNextPrayer(info){
  if(!info)return;
  const label=$("#nextPrayerLabel"),timeEl=$("#nextPrayerTime");
  if(label)label.textContent="الصلاة القادمة: "+info.name+(info.tomorrow?" (غدًا)":"");
  if(timeEl)timeEl.textContent=arTime(info.time);
  const panelName=$("#panelNextPrayerName"),panelTime=$("#panelNextPrayerTime");
  if(panelName)panelName.textContent=info.name+(info.tomorrow?" (غدًا)":"");
  if(panelTime)panelTime.textContent=arTime(info.time);
  renderedPrayerKey=info.key+"|"+info.date.getTime();
}
function updateCountdown(){
  const el=$("#nextPrayerCountdown");
  const info=nextPrayerInfo();
  if(info && renderedPrayerKey!==info.key+"|"+info.date.getTime())paintNextPrayer(info);
  const text=info?("بعد "+fmtCountdown(info.date-new Date())):"—";
  if(el)el.textContent=text;
  const panelEl=$("#panelCountdown");
  if(panelEl)panelEl.textContent=text;
}
function renderHomePrayer(){
  const hijriEl=$("#hijriDate"),label=$("#nextPrayerLabel"),timeEl=$("#nextPrayerTime"),cityEl=$("#stripCity");
  if(!prayerData)return;
  const h=prayerData.hijri;
  hijriEl.textContent=`${arNum(h.day)} ${h.month.ar} ${arNum(h.year)}هـ — ${h.weekday.ar}`;
  cityEl.textContent=`${prayerData.city}، ${prayerData.country}`;
  const info=nextPrayerInfo();
  if(info){paintNextPrayer(info);}
  else{label.textContent="الصلاة القادمة";timeEl.textContent="—";}
  updateCountdown();
  if(!countdownTimer)countdownTimer=setInterval(updateCountdown,1000);
}
async function fetchTimings(city,country){
  const known=citiesData.find(c=>c.name===city&&c.country===country);
  const url=known?`https://api.aladhan.com/v1/timings?latitude=${known.lat}&longitude=${known.lng}&method=4`:`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=4`;
  const r=await fetch(url);
  if(!r.ok)throw Error("timings "+r.status);
  const j=await r.json();
  if(j.code!==200||!j.data||!j.data.timings)throw Error("timings bad data");
  return j.data;
}
async function loadHomePrayer(){
  const errEl=$("#stripError");
  const request=++prayerRequest,city=savedCity,country=savedCountry;
  try{
    const data=await fetchTimings(city,country);
    if(request!==prayerRequest)return false;
    prayerData={timings:data.timings,hijri:data.date.hijri,city,country};
    if(errEl)errEl.hidden=true;
    renderHomePrayer();
    return true;
  }catch{
    if(request!==prayerRequest)return false;
    if(errEl){errEl.hidden=false;errEl.textContent="تعذر تحميل مواقيت اليوم. تحقق من الاتصال بالإنترنت ثم اضغط «تحديث المواقيت».";}
    return false;
  }
}
function qiblaBearing(lat,lng){
  const rad=x=>x*Math.PI/180,phi1=rad(lat),phi2=rad(KAABA.lat),dLambda=rad(KAABA.lng-lng);
  const y=Math.sin(dLambda)*Math.cos(phi2);
  const x=Math.cos(phi1)*Math.sin(phi2)-Math.sin(phi1)*Math.cos(phi2)*Math.cos(dLambda);
  return (Math.atan2(y,x)*180/Math.PI+360)%360;
}
function distanceToMakkah(lat,lng){
  const rad=x=>x*Math.PI/180,R=6371.0088,dPhi=rad(KAABA.lat-lat),dLambda=rad(KAABA.lng-lng);
  const a=Math.sin(dPhi/2)**2+Math.cos(rad(lat))*Math.cos(rad(KAABA.lat))*Math.sin(dLambda/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}
let qiblaBearingNow=null,compassHeading=null,compassLive=false,compassTimer=null;
function applyQiblaNeedle(){
  const needle=$("#qiblaNeedle"); if(!needle||qiblaBearingNow===null)return;
  const rot=compassLive&&compassHeading!==null?qiblaBearingNow-compassHeading:qiblaBearingNow;
  needle.style.transform=`rotate(${rot}deg)`;
}
function showQibla(lat,lng,label){
  const dir=qiblaBearing(lat,lng),dist=distanceToMakkah(lat,lng),wind=WINDS[Math.round(dir/45)%8];
  $("#qiblaText").innerHTML=`من <strong>${escapeHtml(label)}</strong>: القبلة عند <strong>${arNum(dir.toFixed(1))}°</strong> من الشمال (${wind})، والمسافة إلى مكة المكرمة <strong>${arNum(Math.round(dist).toLocaleString("en-US"))} كم</strong> تقريبًا.`;
  qiblaBearingNow=dir;applyQiblaNeedle();
  return {direction:dir,distance:dist};
}
function onCompassEvent(e){
  let heading=null;
  if(typeof e.webkitCompassHeading==="number"&&!Number.isNaN(e.webkitCompassHeading))heading=e.webkitCompassHeading;
  else if(e.absolute&&typeof e.alpha==="number")heading=(360-e.alpha)%360;
  if(heading===null)return;
  compassHeading=heading;
  if(!compassLive){
    compassLive=true;
    const needle=$("#qiblaNeedle"); if(needle)needle.classList.add("live");
    const hint=$("#qiblaHint"); if(hint)hint.textContent="البوصلة الحية مفعّلة: لفّ هاتفك ببطء حتى يصبح السهم الذهبي في الأعلى تمامًا، عندها تكون مواجهًا للقبلة. لو بدا الاتجاه غير دقيق، حرّك الهاتف على شكل رقم ٨ لمعايرة البوصلة.";
    const btn=$("#qiblaCompassBtn"); if(btn)btn.textContent="البوصلة الحية مفعّلة ✓";
    if(compassTimer){clearTimeout(compassTimer);compassTimer=null;}
  }
  applyQiblaNeedle();
}
async function enableLiveCompass(){
  const hint=$("#qiblaHint");
  if(!("DeviceOrientationEvent" in window)){
    if(hint)hint.textContent="حساس الاتجاه غير متاح هنا. وجّه أعلى هاتفك نحو الشمال وسيشير السهم الذهبي إلى القبلة من مدينتك، والدرجة والمسافة ظاهرتان بالأعلى.";
    return;
  }
  try{
    if(typeof DeviceOrientationEvent.requestPermission==="function"){
      await DeviceOrientationEvent.requestPermission();
    }
  }catch{/* بعض المتصفحات ترفض الطلب رغم عمل الحساس؛ نجرّب الاستماع على أي حال */}
  window.addEventListener("deviceorientationabsolute",onCompassEvent,true);
  window.addEventListener("deviceorientation",onCompassEvent,true);
  if(hint)hint.textContent="جارٍ تفعيل البوصلة الحية… حرّك هاتفك قليلًا.";
  if(compassTimer)clearTimeout(compassTimer);
  compassTimer=setTimeout(()=>{
    if(!compassLive&&hint)hint.textContent="لم تصل قراءة من حساس الاتجاه على هذا الجهاز. وجّه أعلى هاتفك نحو الشمال وسيشير السهم الذهبي إلى القبلة من مدينتك، والدرجة والمسافة ظاهرتان بالأعلى.";
  },4000);
}
async function fetchQibla(lat,lng,label){return showQibla(lat,lng,label);}
function selectedCity(){
  return citiesData.find(c=>c.name===savedCity&&c.country===savedCountry)||citiesData.find(c=>c.name===savedCity)||null;
}
async function loadCities(){
  const select=$("#qiblaCity");
  try{
    const r=await fetch("./assets/cities.json?v=20261211-2");
    if(!r.ok)throw Error("cities "+r.status);
    const j=await r.json();
    if(!Array.isArray(j.cities)||!j.cities.length)throw Error("cities shape");
    citiesData=j.cities;
  }catch{
    citiesData=Object.entries(CITY_COORDS).map(([name,[lat,lng]])=>({name,country:name==="القاهرة"?"مصر":name==="عمّان"?"الأردن":name==="دبي"?"الإمارات":"السعودية",lat,lng}));
  }
  const groups={};
  citiesData.forEach((c,i)=>{(groups[c.country]=groups[c.country]||[]).push({c,i});});
  const order=["السعودية","مصر",...Object.keys(groups).filter(x=>x!=="السعودية"&&x!=="مصر")];
  select.innerHTML=order.filter(x=>groups[x]).map(country=>`<optgroup label="${escapeHtml(country)}">${groups[country].map(({c,i})=>`<option value="${i}">${escapeHtml(c.name)} — ${escapeHtml(c.country)}</option>`).join("")}</optgroup>`).join("");
  const current=selectedCity();
  if(current){select.value=String(citiesData.indexOf(current));savedCity=current.name;savedCountry=current.country;showQibla(current.lat,current.lng,current.name);}
  select.addEventListener("change",async()=>{
    const c=citiesData[Number(select.value)]; if(!c)return;
    savedCity=c.name;savedCountry=c.country;
    localStorage.setItem("zad_city",c.name);localStorage.setItem("zad_country",c.country);
    showQibla(c.lat,c.lng,c.name);
    await loadHomePrayer();
  });
}
function qiblaForCity(){
  const c=selectedCity();
  if(c){showQibla(c.lat,c.lng,c.name);return;}
  const coords=CITY_COORDS[savedCity];
  if(coords)showQibla(coords[0],coords[1],savedCity);
  else $("#qiblaText").textContent="اختر مدينتك من القائمة لعرض اتجاه القبلة والمسافة إلى مكة المكرمة.";
}
function qiblaForGeolocation(){
  if(!("geolocation" in navigator)){$("#qiblaText").textContent="تحديد الموقع غير متاح هنا. اختر مدينتك من القائمة وستظهر القبلة فورًا.";return;}
  $("#qiblaText").textContent="جارٍ تحديد موقعك…";
  navigator.geolocation.getCurrentPosition(
    pos=>fetchQibla(pos.coords.latitude,pos.coords.longitude,"موقعك الحالي"),
    ()=>{$("#qiblaText").textContent="تحديد الموقع غير متاح داخل التطبيق حاليًا. اختر مدينتك من القائمة وستظهر القبلة والمسافة فورًا من غير أي إذن.";}
  );
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function showPanel(title, html){if(typeof stopQuranAudio==="function")stopQuranAudio();panelTitle.textContent=title;panelContent.innerHTML=html;panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"start"});}
function readJson(key,fallback){try{const v=JSON.parse(localStorage.getItem(key));return v&&typeof v==="object"?v:fallback;}catch{return fallback;}}
function saveJson(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
async function renderAzkar(){
  showPanel("الأذكار", `<div class="form-row" role="tablist"><button class="pill-btn azkar-tab" data-azkar="morning">أذكار الصباح</button><button class="pill-btn azkar-tab" data-azkar="evening">أذكار المساء</button><button class="pill-btn azkar-tab" data-azkar="misc">أذكار متنوعة</button></div><div id="azkarItems" style="margin-top:14px"><p class="muted">جارٍ تحميل الأذكار…</p></div>`);
  const box=$("#azkarItems");
  const stateKey="zad_adhkar_"+todayKey;
  let progress=readJson(stateKey,{morning:{},evening:{}});
  if(!progress.morning)progress.morning={}; if(!progress.evening)progress.evening={};
  const setActive=k=>$$(".azkar-tab").forEach(b=>b.classList.toggle("active",b.dataset.azkar===k));
  const drawMisc=()=>{setActive("misc");box.innerHTML=`<div class="item-list">${miscAzkar.map(([txt,count])=>`<article class="list-item"><p>${escapeHtml(txt)}</p><small>${escapeHtml(count)}</small><div class="item-actions"><button class="pill-btn" data-copy="${escapeHtml(txt)}">نسخ الذكر</button></div></article>`).join("")}</div>`;};
  const draw=kind=>{
    if(kind==="misc")return drawMisc();
    setActive(kind);
    const items=adhkarData[kind]||[];
    const targetOf=z=>Number.isInteger(z.count)&&z.count>0?z.count:1;
    const doneCount=items.filter((z,i)=>(progress[kind][i]||0)>=targetOf(z)).length;
    const countable=items.length;
    box.innerHTML=`<div class="adhkar-progress"><strong>تقدمك اليوم: ${arNum(doneCount)} من ${arNum(countable)}</strong><div class="progress-track"><span style="width:${countable?doneCount/countable*100:0}%"></span></div><small class="muted">يتصفّر التقدم تلقائيًا مع بداية يوم جديد على جهازك.</small></div><div class="item-list">${items.map((z,i)=>{
      const hasCount=Number.isInteger(z.count)&&z.count>0,target=targetOf(z),current=Math.min(progress[kind][i]||0,target),done=current>=target;
      const extra=[z.instruction&&z.instruction.arabic].filter(Boolean).map(x=>`<small class="source-note">${escapeHtml(x)}</small>`).join("");
      return `<article class="list-item adhkar-item${done?" done":""}" data-adhkar-item="${i}"><p>${escapeHtml(z.text)}</p>${extra}<div class="adhkar-controls"><button class="counter-btn" data-adhkar-count="${i}" ${done?"disabled":""} aria-label="عدّ هذا الذكر"><strong>${hasCount?arNum(current):(done?"✓":"تم")}</strong><span>${hasCount?"من "+arNum(z.count):"بعد قراءته"}</span></button><span class="done-label">${done?"تم بحمد الله ✓":(hasCount?"اضغط العدّاد بعد كل مرة":"لم يذكر المصدر عددًا محددًا")}</span><button class="pill-btn" data-copy="${escapeHtml(z.text)}">نسخ الذكر</button></div></article>`;
    }).join("")}</div><p class="muted tiny source-attribution" dir="ltr">${escapeHtml(adhkarData.metadata.attribution)} <a href="${escapeHtml(adhkarData.metadata.licenseUrl)}" target="_blank" rel="noopener">CC BY 4.0</a></p>`;
    $$("[data-adhkar-count]",box).forEach(b=>b.addEventListener("click",()=>{
      const i=Number(b.dataset.adhkarCount),z=items[i];
      progress[kind][i]=Math.min((progress[kind][i]||0)+1,targetOf(z));
      saveJson(stateKey,progress);
      if(navigator.vibrate)navigator.vibrate(progress[kind][i]>=targetOf(z)?[60,40,60]:12);
      draw(kind);
      const el=$(`[data-adhkar-item="${i}"]`,box); if(el)el.scrollIntoView({block:"nearest"});
    }));
  };
  $$(".azkar-tab").forEach(b=>b.addEventListener("click",()=>{if(adhkarData||b.dataset.azkar==="misc")draw(b.dataset.azkar);}));
  if(!adhkarData){
    try{
      const r=await fetch("./assets/adhkar.json?v=20261211-2");
      if(!r.ok)throw Error("adhkar "+r.status);
      const j=await r.json();
      if(!Array.isArray(j.morning)||!Array.isArray(j.evening))throw Error("adhkar shape");
      adhkarData=j;
    }catch{
      box.innerHTML=`<div class="error-card"><p>تعذر تحميل أذكار الصباح والمساء. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.</p><button class="pill-btn" id="adhkarRetry">إعادة المحاولة</button></div>`;
      $("#adhkarRetry").addEventListener("click",renderAzkar); return;
    }
  }
  draw("morning");
}
const QURAN_API="https://api.alquran.cloud/v1";
let quranFontSize=Math.min(40,Math.max(20,Number(localStorage.getItem("zad_quran_font")||28)));
function cacheSurah(data){
  const key="zad_quran_surah_"+data.number;
  if(!saveJson(key,data))return;
  let index=[]; try{index=JSON.parse(localStorage.getItem("zad_quran_cache_index")||"[]");}catch{}
  index=[data.number,...index.filter(n=>n!==data.number)];
  index.slice(8).forEach(n=>localStorage.removeItem("zad_quran_surah_"+n));
  saveJson("zad_quran_cache_index",index.slice(0,8));
}
async function fetchSurah(n){
  const cached=readJson("zad_quran_surah_"+n,null);
  if(cached&&Array.isArray(cached.ayahs)&&cached.ayahs.length)return cached;
  const r=await fetch(`${QURAN_API}/surah/${n}/quran-uthmani`);
  if(!r.ok)throw Error("quran "+r.status);
  const j=await r.json();
  if(j.code!==200||!j.data||!Array.isArray(j.data.ayahs))throw Error("quran shape");
  cacheSurah(j.data); return j.data;
}
function renderQuran(){
  const last=readJson("zad_quran_last",null);
  const resume=last&&surahs[last.surah-1]?`<button class="resume-card" id="resumeQuran"><span>أكمل من حيث وقفت</span><strong>سورة ${escapeHtml(surahs[last.surah-1])} — الآية ${arNum(last.ayah||1)}</strong></button>`:"";
  showPanel("القرآن الكريم", `${resume}<p class="muted">اقرأ السورة داخل التطبيق بالنص العثماني من AlQuran Cloud. تُحفظ آخر سور قرأتها على جهازك لتفتح أسرع.</p><div class="form-row"><input id="surahSearch" placeholder="ابحث عن سورة..." aria-label="ابحث عن سورة"></div><div id="surahList" class="item-list" style="margin-top:14px"></div>`);
  const draw=(q="")=>{$("#surahList").innerHTML=surahs.map((name,i)=>({name,n:i+1})).filter(x=>x.name.includes(q)||String(x.n)===q).map(x=>`<article class="list-item surah-row"><div><strong>${arNum(x.n)}. سورة ${escapeHtml(x.name)}</strong><small>قراءة داخل التطبيق</small></div><button class="pill-btn" data-surah="${x.n}">فتح السورة</button></article>`).join("")||`<p class="muted">لا توجد سورة مطابقة للبحث.</p>`;};
  draw(); $("#surahSearch").addEventListener("input",e=>draw(e.target.value.trim()));
  $("#surahList").addEventListener("click",e=>{const b=e.target.closest("[data-surah]");if(b)openSurah(Number(b.dataset.surah));});
  const rb=$("#resumeQuran"); if(rb)rb.addEventListener("click",()=>openSurah(last.surah,last.ayah||1));
}
async function openSurah(n,targetAyah=1){
  showPanel("سورة "+surahs[n-1], `<div class="reader-tools"><button class="pill-btn" id="backToSurahs">← كل السور</button><span class="font-tools"><button class="pill-btn" id="fontDown" aria-label="تصغير الخط">أ−</button><button class="pill-btn" id="fontUp" aria-label="تكبير الخط">أ+</button></span></div><div id="surahReader"><p class="muted">جارٍ تحميل السورة…</p></div>`);
  $("#backToSurahs").addEventListener("click",renderQuran);
  const applyFont=()=>{const el=$("#quranText");if(el)el.style.fontSize=quranFontSize+"px";localStorage.setItem("zad_quran_font",quranFontSize);};
  $("#fontDown").addEventListener("click",()=>{quranFontSize=Math.max(20,quranFontSize-2);applyFont();});
  $("#fontUp").addEventListener("click",()=>{quranFontSize=Math.min(40,quranFontSize+2);applyFont();});
  let data;
  try{data=await fetchSurah(n);}
  catch{
    $("#surahReader").innerHTML=`<div class="error-card"><p>تعذر تحميل السورة. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.</p><button class="pill-btn" id="surahRetry">إعادة المحاولة</button></div>`;
    $("#surahRetry").addEventListener("click",()=>openSurah(n,targetAyah)); return;
  }
  saveJson("zad_quran_last",{surah:n,ayah:targetAyah});
  $("#surahReader").innerHTML=`<div class="audio-card"><div class="audio-row"><label for="reciterSelect">القارئ</label><select id="reciterSelect">${RECITERS.map(r=>`<option value="${r.id}">${r.name}</option>`).join("")}</select></div><div class="audio-row"><button class="pill-btn audio-main" id="audioPlay" type="button">▶ تشغيل التلاوة</button><button class="pill-btn" id="audioStop" type="button">إيقاف</button></div><p id="audioStatus" class="muted" aria-live="polite"></p></div><div class="surah-meta"><strong>${escapeHtml(data.name)}</strong><small>${arNum(data.numberOfAyahs||data.ayahs.length)} آية</small></div><div id="quranText" class="quran-text" style="font-size:${quranFontSize}px">${data.ayahs.map(a=>`<span class="ayah" id="ayah-${a.numberInSurah}" data-ayah="${a.numberInSurah}">${escapeHtml(a.text)} <span class="ayah-number">﴿${arNum(a.numberInSurah)}﴾</span></span>`).join(" ")}</div><p class="muted tiny">النص العثماني كما ورد من AlQuran Cloud (quran-uthmani). <a href="https://quran.com/${n}" target="_blank" rel="noopener">فتح السورة على Quran.com</a></p>`;
  let saveTimer=null;
  const remember=ayah=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveJson("zad_quran_last",{surah:n,ayah}),250);};
  if("IntersectionObserver" in window){
    const seen=new Map();
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(e=>e.isIntersecting?seen.set(Number(e.target.dataset.ayah),e.boundingClientRect.top):seen.delete(Number(e.target.dataset.ayah)));
      if(seen.size)remember(Math.min(...seen.keys()));
    },{rootMargin:"-15% 0px -70% 0px"});
    $$(".ayah",$("#quranText")).forEach(el=>observer.observe(el));
  }
  setupQuranAudio(n,data);
  if(targetAyah>1){const el=$("#ayah-"+targetAyah);if(el)setTimeout(()=>{el.scrollIntoView({block:"center"});el.classList.add("ayah-highlight");},80);}
}

const RECITERS=[
  {id:"ar.alafasy",name:"مشاري راشد العفاسي"},
  {id:"ar.abdulsamad",name:"عبد الباسط عبد الصمد"},
  {id:"ar.husary",name:"محمود خليل الحصري"},
  {id:"ar.minshawi",name:"محمد صديق المنشاوي"},
  {id:"ar.mahermuaiqly",name:"ماهر المعيقلي"},
  {id:"ar.abdurrahmaansudais",name:"عبد الرحمن السديس"}
];
let quranAudio=null,quranAudioState=null;
const quranAudioCache={};
function stopQuranAudio(){
  // Keep the single Audio element: it was unlocked by the user's tap, so
  // changing its src lets the next ayah auto-play without a new gesture.
  if(quranAudio){quranAudio.pause();quranAudio.removeAttribute("src");quranAudio.load();}
  quranAudioState=null;
  $$(".ayah.playing").forEach(el=>el.classList.remove("playing"));
}
async function fetchSurahAudio(n,reciter){
  const key=reciter+"|"+n;
  if(quranAudioCache[key])return quranAudioCache[key];
  const r=await fetch(`${QURAN_API}/surah/${n}/${reciter}`);
  if(!r.ok)throw Error("audio "+r.status);
  const j=await r.json();
  if(j.code!==200||!j.data||!Array.isArray(j.data.ayahs))throw Error("audio shape");
  const urls={};
  j.data.ayahs.forEach(a=>{if(a.audio)urls[a.numberInSurah]=a.audio;});
  if(!Object.keys(urls).length)throw Error("audio empty");
  quranAudioCache[key]=urls;return urls;
}
function setupQuranAudio(n,data){
  const select=$("#reciterSelect"),playBtn=$("#audioPlay"),stopBtn=$("#audioStop"),status=$("#audioStatus");
  if(!select)return;
  let saved=localStorage.getItem("zad_quran_reciter");
  if(!RECITERS.some(r=>r.id===saved))saved=RECITERS[0].id;
  select.value=saved;
  let urls=null,currentAyah=1,loading=false;
  const reciterName=()=>RECITERS.find(r=>r.id===select.value).name;
  const paint=()=>{
    const playing=quranAudio&&quranAudioState&&!quranAudio.paused;
    playBtn.textContent=loading?"جارٍ التحميل…":(playing?"⏸ إيقاف مؤقت":(quranAudioState?"▶ استكمال التلاوة":"▶ تشغيل التلاوة"));
    playBtn.disabled=loading;
  };
  const mark=ayah=>{
    $$(".ayah.playing").forEach(el=>el.classList.remove("playing"));
    const el=$("#ayah-"+ayah);
    if(el){el.classList.add("ayah-highlight","playing");el.scrollIntoView({block:"center",behavior:"smooth"});}
    saveJson("zad_quran_last",{surah:n,ayah});
  };
  async function ensureUrls(){
    if(urls)return urls;
    loading=true;status.textContent="جارٍ تجهيز تلاوة "+reciterName()+"…";paint();
    try{urls=await fetchSurahAudio(n,select.value);return urls;}
    finally{loading=false;paint();}
  }
  let preloadAudio=null;
  async function playAyah(ayah){
    try{
      const map=await ensureUrls();
      if(!map[ayah])throw Error("missing ayah audio");
      currentAyah=ayah;
      // One persistent Audio element for the whole surah: a fresh element per
      // ayah loses the user-gesture unlock, so auto-advance gets blocked and
      // playback stops after a single ayah (seen in the Android WebView).
      if(!quranAudio){quranAudio=new Audio();quranAudio.preload="auto";}
      quranAudioState={surah:n,ayah,reciter:select.value};
      quranAudio.onplaying=()=>{status.textContent=`يُتلى الآن: الآية ${arNum(ayah)} بصوت ${reciterName()}`;paint();};
      quranAudio.onpause=paint;
      quranAudio.onerror=()=>{if(quranAudioState&&quranAudioState.ayah===ayah){status.textContent="تعذر تشغيل الصوت. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.";quranAudioState=null;paint();}};
      quranAudio.onended=()=>{
        if(ayah<data.ayahs.length)playAyah(ayah+1);
        else{status.textContent="انتهت تلاوة السورة بحمد الله.";quranAudioState=null;currentAyah=1;$$(".ayah.playing").forEach(el=>el.classList.remove("playing"));paint();}
      };
      mark(ayah);
      status.textContent="جارٍ تحميل الآية "+arNum(ayah)+"…";
      quranAudio.src=map[ayah];
      try{await quranAudio.play();}
      catch(err){
        // Auto-advance can still be refused once; retry briefly, then ask for
        // one tap — currentAyah already points at this ayah, so tapping play
        // continues the chain instead of restarting the surah.
        await new Promise(r=>setTimeout(r,350));
        try{await quranAudio.play();}
        catch{status.textContent="اضغط «استكمال التلاوة» لمتابعة السورة من الآية "+arNum(ayah)+".";paint();return;}
      }
      paint();
      if(map[ayah+1]){preloadAudio=new Audio();preloadAudio.preload="auto";preloadAudio.src=map[ayah+1];}
    }catch{
      status.textContent="تعذر تحميل التلاوة. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.";
      quranAudioState=null;paint();
    }
  }
  playBtn.addEventListener("click",async()=>{
    if(quranAudio&&quranAudioState&&!quranAudio.paused){quranAudio.pause();status.textContent="توقفت التلاوة مؤقتًا عند الآية "+arNum(currentAyah)+".";paint();return;}
    if(quranAudio&&quranAudioState&&quranAudio.src){try{await quranAudio.play();}catch{playAyah(currentAyah);return;}paint();return;}
    playAyah(currentAyah);
  });
  stopBtn.addEventListener("click",()=>{stopQuranAudio();currentAyah=1;status.textContent="توقفت التلاوة. اضغط تشغيل للبدء من أول السورة، أو اضغط أي آية للبدء منها.";paint();});
  select.addEventListener("change",()=>{
    localStorage.setItem("zad_quran_reciter",select.value);
    stopQuranAudio();urls=null;
    status.textContent="القارئ: "+reciterName()+". اضغط تشغيل، أو اضغط أي آية للبدء منها.";paint();
  });
  $$(".ayah",$("#quranText")).forEach(el=>{
    el.title="اضغط لسماع الآية";
    el.addEventListener("click",()=>playAyah(Number(el.dataset.ayah)));
  });
  status.textContent="اضغط تشغيل لسماع السورة آية بعد آية، أو اضغط أي آية للبدء منها.";
  paint();
}
function renderTasbih(){
  const dhikrs=[
    {id:"subhan",label:"سبحان الله"},{id:"hamd",label:"الحمد لله"},{id:"akbar",label:"الله أكبر"},
    {id:"tawhid",label:"لا إله إلا الله"},{id:"istighfar",label:"أستغفر الله"},{id:"salawat",label:"الصلاة على النبي ﷺ"}
  ];
  let state=readJson("zad_tasbih_state",null);
  if(!state||!state.counts){
    // العدّاد القديم كان عامًا؛ ينتقل كما هو إلى «سبحان الله» حتى لا يضيع تقدم المستخدم.
    state={selected:"subhan",target:33,counts:{subhan:tasbih||0}};
    saveJson("zad_tasbih_state",state);
  }
  showPanel("المسبحة الإلكترونية", `<div class="tasbih-wrap"><p class="muted">اختر الذكر والهدف، ولكل ذكر عدّاده المحفوظ على جهازك.</p><div class="choice-row" id="dhikrChoices">${dhikrs.map(d=>`<button class="pill-btn choice" data-dhikr="${d.id}">${d.label}</button>`).join("")}</div><div class="choice-row" id="targetChoices"><button class="pill-btn choice" data-target="33">هدف ٣٣</button><button class="pill-btn choice" data-target="100">هدف ١٠٠</button><button class="pill-btn choice" data-target="0">مفتوح</button></div><div id="tasbihCount" class="tasbih-count">٠</div><p id="tasbihStatus" class="muted"></p><button id="tasbihTap" class="tasbih-button" aria-label="زيادة التسبيح"></button><div><button id="tasbihReset" class="secondary-btn">تصفير هذا الذكر</button><button id="tasbihPlus" class="secondary-btn">+١</button></div><small class="muted">تُحفظ الأعداد على هذا الجهاز فقط.</small></div>`);
  const current=()=>dhikrs.find(d=>d.id===state.selected)||dhikrs[0];
  const paint=()=>{
    const d=current(),count=state.counts[d.id]||0;
    $("#tasbihCount").textContent=arNum(count);
    $("#tasbihTap").textContent=d.label;
    $("#tasbihStatus").textContent=state.target?`الهدف ${arNum(state.target)}${count>=state.target?" — بلغت الهدف بحمد الله ✓":""}`:"عدّ مفتوح من غير هدف";
    $$("[data-dhikr]").forEach(b=>b.classList.toggle("active",b.dataset.dhikr===d.id));
    $$("[data-target]").forEach(b=>b.classList.toggle("active",Number(b.dataset.target)===state.target));
    saveJson("zad_tasbih_state",state);
    localStorage.setItem("zad_tasbih",state.counts.subhan||0);
  };
  const tap=()=>{
    const d=current(); state.counts[d.id]=(state.counts[d.id]||0)+1; paint();
    if(navigator.vibrate)navigator.vibrate(state.target&&state.counts[d.id]%state.target===0?[80,45,80]:15);
  };
  $$("[data-dhikr]").forEach(b=>b.addEventListener("click",()=>{state.selected=b.dataset.dhikr;paint();}));
  $$("[data-target]").forEach(b=>b.addEventListener("click",()=>{state.target=Number(b.dataset.target);paint();}));
  $("#tasbihTap").addEventListener("click",tap);
  $("#tasbihPlus").addEventListener("click",tap);
  let resetArmed=false,resetTimer=null;
  const resetBtn=$("#tasbihReset");
  resetBtn.addEventListener("click",()=>{
    if(!resetArmed){resetArmed=true;resetBtn.textContent="متأكد؟ اضغط مرة أخرى للتصفير";resetTimer=setTimeout(()=>{resetArmed=false;resetBtn.textContent="تصفير هذا الذكر";},8000);return;}
    clearTimeout(resetTimer);resetArmed=false;resetBtn.textContent="تصفير هذا الذكر";state.counts[current().id]=0;paint();
  });
  paint();
}
function drawPrayerResult(out,data,city,country){
  const t=data.timings;
  const keys=[["الفجر","Fajr"],["الشروق","Sunrise"],["الظهر","Dhuhr"],["العصر","Asr"],["المغرب","Maghrib"],["العشاء","Isha"]];
  const info=nextPrayerInfo();
  const nextLine=info?`<p class="next-prayer-line">الصلاة القادمة: <strong id="panelNextPrayerName">${info.name}${info.tomorrow?" (غدًا)":""}</strong> <span id="panelNextPrayerTime">${arTime(info.time)}</span> — <span id="panelCountdown">${"بعد "+fmtCountdown(info.date-new Date())}</span></p>`:"";
  out.innerHTML=`<div class="prayer-grid">${keys.map(([ar,k])=>`<div class="prayer-time"><small>${ar}</small><strong>${arTime(t[k])}</strong></div>`).join("")}</div>${nextLine}<p class="muted">التاريخ الهجري: ${arNum(data.date.hijri.day)} ${data.date.hijri.month.ar} ${arNum(data.date.hijri.year)}هـ — ${escapeHtml(city)}، ${escapeHtml(country)}</p>`;
}
function renderPrayer(){
  showPanel("مواقيت الصلاة", `<p class="muted">اكتب اسم مدينة للحصول على مواقيت الصلاة من خدمة AlAdhan. يجب السماح بالاتصال بالإنترنت.</p><form id="prayerForm" class="form-row"><input id="cityInput" value="${escapeHtml(savedCity)}" placeholder="اسم المدينة" required><input id="countryInput" value="${escapeHtml(savedCountry)}" placeholder="الدولة" required><button class="pill-btn" type="submit">عرض المواقيت</button></form><div id="prayerResult" style="margin-top:14px"></div><small class="muted">تحقق من طريقة الحساب المعتمدة محليًا؛ قد تختلف المواقيت قليلًا حسب الجهة الرسمية.</small>`);
  const out=$("#prayerResult");
  const load=async(city,country)=>{
    out.textContent="جارٍ تحميل المواقيت…";
    try{
      const data=await fetchTimings(city,country);
      prayerData={timings:data.timings,hijri:data.date.hijri,city,country};
      savedCity=city;savedCountry=country;
      localStorage.setItem("zad_city",city);localStorage.setItem("zad_country",country);
      drawPrayerResult(out,data,city,country);
      renderHomePrayer();
    }catch{out.textContent="تعذر تحميل المواقيت. تحقق من اسم المدينة والاتصال بالإنترنت ثم أعد المحاولة.";}
  };
  $("#prayerForm").addEventListener("submit",e=>{e.preventDefault();load($("#cityInput").value.trim(),$("#countryInput").value.trim());});
  if(prayerData&&prayerData.city===savedCity&&prayerData.country===savedCountry){
    drawPrayerResult(out,{timings:prayerData.timings,date:{hijri:prayerData.hijri}},savedCity,savedCountry);
  }else{
    load(savedCity,savedCountry);
  }
}
function openView(view){if(view==="quran")renderQuran();if(view==="azkar")renderAzkar();if(view==="tasbih")renderTasbih();if(view==="prayer")renderPrayer();}
$$("[data-view]").forEach(el=>el.addEventListener("click",()=>openView(el.dataset.view)));
$("#closePanel").addEventListener("click",()=>{stopQuranAudio();panel.hidden=true;});
const DAILY_VERSE_REFS=["18:24","2:152","2:186","2:255","2:286","3:139","3:160","7:56","11:88","13:28","14:7","16:97","17:82","20:114","21:87","24:35","25:74","29:69","31:17","33:41","39:53","40:60","42:19","49:13","55:13","65:3","73:8","94:5","94:6","112:1"];
let dailyVerse=null;
function paintDailyVerse(v,note=""){
  dailyVerse=v;
  $("#dailyVerseText").textContent=v.text;
  $("#dailyVerseRef").textContent=`سورة ${surahs[v.surah-1]} — الآية ${arNum(v.ayah)}${note}`;
  $("#copyVerse").disabled=false;
}
async function loadDailyVerse(){
  const now=new Date(),dayNumber=Math.floor(new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime()/86400000);
  const ref=DAILY_VERSE_REFS[((dayNumber%DAILY_VERSE_REFS.length)+DAILY_VERSE_REFS.length)%DAILY_VERSE_REFS.length];
  try{
    const r=await fetch(`${QURAN_API}/ayah/${ref}/quran-uthmani`);
    if(!r.ok)throw Error("verse "+r.status);
    const j=await r.json();
    if(j.code!==200||!j.data||!j.data.text||!j.data.surah)throw Error("verse shape");
    const v={text:j.data.text,surah:j.data.surah.number,ayah:j.data.numberInSurah,ref,date:todayKey};
    saveJson("zad_daily_verse_last",v); paintDailyVerse(v);
  }catch{
    const last=readJson("zad_daily_verse_last",null);
    if(last&&last.text)paintDailyVerse(last," — آخر آية محفوظة على جهازك");
    else{$("#dailyVerseText").textContent="تعذر تحميل آية اليوم.";$("#dailyVerseRef").textContent="تحقق من الاتصال بالإنترنت ثم أعد فتح التطبيق.";$("#copyVerse").disabled=true;}
  }
}
$("#copyVerse").addEventListener("click",async()=>{
  if(!dailyVerse)return;
  const text=`${dailyVerse.text} — سورة ${surahs[dailyVerse.surah-1]}، الآية ${arNum(dailyVerse.ayah)}`;
  try{await navigator.clipboard.writeText(text);$("#copyVerse").textContent="تم النسخ ✓";}
  catch{$("#copyVerse").textContent="تعذر النسخ";}
});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-copy]");if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent="تم النسخ ✓";}catch{b.textContent="تعذر النسخ";}});
$("#themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("zad_dark",document.body.classList.contains("dark")?"1":"0");});
if(localStorage.getItem("zad_dark")==="1")document.body.classList.add("dark");
function updateProgress(){const checks=$$("[data-task]");let count=0;checks.forEach(c=>{c.checked=(JSON.parse(localStorage.getItem("zad_tasks_"+todayKey)||"{}")[c.dataset.task]||false);if(c.checked)count++;});$("#progressLabel").textContent=`${arNum(count)} من ٣`;$("#progressBar").style.width=(count/3*100)+"%";}
$$("[data-task]").forEach(c=>c.addEventListener("change",()=>{const obj=JSON.parse(localStorage.getItem("zad_tasks_"+todayKey)||"{}");obj[c.dataset.task]=c.checked;localStorage.setItem("zad_tasks_"+todayKey,JSON.stringify(obj));updateProgress();}));
updateProgress();
$("#stripRefresh").addEventListener("click",()=>loadHomePrayer());
$("#qiblaBtn").addEventListener("click",qiblaForCity);
$("#qiblaCompassBtn").addEventListener("click",enableLiveCompass);
$("#qiblaGeoBtn").addEventListener("click",qiblaForGeolocation);
loadCities().then(()=>loadHomePrayer());
loadDailyVerse();
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
