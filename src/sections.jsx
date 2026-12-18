import React,{useMemo,useState} from 'react';
import {Plus,Copy,Share2,Trash2,Check,ExternalLink,Mail,MessageCircle,QrCode,Plane,Car,Target,Archive,GraduationCap,Users,IdCard,Search,Printer,Download,FileText,ImagePlus,CalendarDays,MapPin,Landmark,Home,FileBadge,Award,BookOpen,Briefcase,Stethoscope} from 'lucide-react';

export const fmtGreg=d=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(d);
export const fmtHijri=d=>new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d);
export const fmtDate=s=>{if(!s)return'—';const d=new Date(s+'T00:00:00');return`${fmtGreg(d)} · ${fmtHijri(d)}`};
export const daysLeft=d=>d?Math.ceil((new Date(d+'T00:00:00')-new Date(new Date().toISOString().slice(0,10)+'T00:00:00'))/864e5):null;
export function Empty({text,big}){return <div className={'empty'+(big?' big':'')}><p>{text}</p></div>}
export function Section({title,action,actionLabel,children}){return <section><div className="sec-head"><h1>{title}</h1>{action&&<button className="btn" onClick={action}><Plus size={17}/> {actionLabel}</button>}</div>{children}</section>}
const expiryBadge=(label,date)=>{const n=daysLeft(date);if(n===null)return null;
  return <span className={'badge '+(n<0?'red':n<=30?'amber':'green')}>{label}: {n<0?`منتهي منذ ${-n} يوم`:`باقي ${n} يوم`} · {fmtDate(date)}</span>};

const SOCIAL_URLS={
 ig1:v=>`https://instagram.com/${v.replace('@','')}`,ig2:v=>`https://instagram.com/${v.replace('@','')}`,
 telegram:v=>`https://t.me/${v.replace('@','')}`,snapchat:v=>`https://snapchat.com/add/${v.replace('@','')}`,
 whatsapp:v=>`https://wa.me/${v.replace(/[^0-9]/g,'')}`,x:v=>`https://x.com/${v.replace('@','')}`,
 tiktok:v=>`https://tiktok.com/@${v.replace('@','')}`};
const SOCIAL_LABELS={ig1:'📸 إنستغرام',ig2:'🫀 إنستغرام PICU',telegram:'✈️ تيليغرام',snapchat:'👻 سناب شات',whatsapp:'💬 واتساب',x:'𝕏 منصة X',tiktok:'🎵 تيك توك'};

/* 1) بطاقة تعريف رقمية */
export function ProfileCard({data,copy,wa,notify}){
  const soc=data.social||{};
  const filled=Object.keys(SOCIAL_URLS).filter(k=>(soc[k]||'').trim());
  const cardUrl='https://drsajjadalkadhem.github.io/';
  const text=['د. سجاد الكاظم','طبيب عناية مركزة أطفال 🧸','أشرح للأهالي ما يُخيفهم، ببساطة 🤍','',
    ...filled.map(k=>`${SOCIAL_LABELS[k]}: ${SOCIAL_URLS[k](soc[k].trim())}`)].join('\n');
  const share=async()=>{if(navigator.share){try{await navigator.share({title:'د. سجاد الكاظم',text})}catch{}}else copy(text)};
  return <Section title="بطاقة التعريف الرقمية">
    <div className="profile-card">
      <div className="pc-glow"/>
      <div className="social-avatar big">س</div>
      <h2>د. سجاد الكاظم</h2>
      <p className="pc-title">طبيب عناية مركزة أطفال · Pediatric Intensivist</p>
      <p className="pc-tag">أشرح للأهالي ما يُخيفهم، ببساطة 🤍 · وبين المناوبات… أصوّر 📷</p>
      <div className="pc-links">
        {filled.map(k=><a key={k} href={SOCIAL_URLS[k](soc[k].trim())} target="_blank" rel="noreferrer">{SOCIAL_LABELS[k]}<span dir="ltr">{soc[k].trim()}</span></a>)}
      </div>
      <div className="pc-qr">
        <img alt="QR" src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&color=0a1f44&data=${encodeURIComponent(text)}`}/>
        <span>امسح الرمز لحفظ حساباتي</span>
      </div>
    </div>
    <div className="pc-actions">
      <button className="btn" onClick={share}><Share2 size={17}/> مشاركة البطاقة</button>
      <button className="btn" onClick={()=>wa(text)}><MessageCircle size={17}/> إرسال واتساب</button>
      <button className="btn" onClick={()=>copy(text)}><Copy size={17}/> نسخ</button>
    </div>
    <p className="social-note">هذه بطاقتك الجاهزة للإرسال لأي أحد: الاسم والتخصص وكل حساباتك ورمز QR في رسالة واحدة مرتبة. عدّل الحسابات من قسم «حساباتي» وتتحدث البطاقة تلقائيًا.</p>
  </Section>;
}

/* 2) محفظة سفر */
export function Trips({data,upd,setSheet,copy,wa}){
  const trips=[...(data.trips||[])].sort((a,b)=>(a.from||'9999').localeCompare(b.from||'9999'));
  return <Section title="محفظة السفر" action={()=>setSheet({kind:'trip'})} actionLabel="رحلة جديدة">
    {trips.length===0?<Empty big text="أضف رحلتك القادمة: الوجهة والتواريخ والحجوزات والتذاكر والفندق، وسيظهر العدّ التنازلي لها تلقائيًا."/>:
    <div className="cards">{trips.map(t=>{const n=daysLeft(t.from);return <article className="card item trip" key={t.id}>
      {t.img?<img className="doc-img" src={t.img} alt=""/>:<div className="avatar"><Plane/></div>}
      <div className="item-body"><b>✈️ {t.title}</b>
        <span>{fmtDate(t.from)}{t.to?` ← ${fmtDate(t.to)}`:''}</span>
        {n!==null&&n>=0&&<span className="badge green">باقي {n} يوم على السفر</span>}
        {t.flight&&<span>🛫 {t.flight}</span>}{t.hotel&&<span>🏨 {t.hotel}</span>}
        {t.booking&&<span dir="ltr" className="num">رقم الحجز: {t.booking}</span>}
        {t.notes&&<span>{t.notes}</span>}
        {(t.files||[]).length>0&&<div className="file-chips">{t.files.map((f,i)=>
          f.data?<a key={i} className="file-chip" href={f.data} download={f.name}><Download size={14}/> {f.name}</a>:
          <span key={i} className="file-chip"><FileText size={14}/> {f.name}</span>)}</div>}
      </div>
      <div className="row-actions">
        <button title="واتساب" onClick={()=>wa(`✈️ ${t.title}\n${fmtDate(t.from)}${t.flight?'\n'+t.flight:''}${t.hotel?'\n🏨 '+t.hotel:''}${t.booking?'\nرقم الحجز: '+t.booking:''}`)}><MessageCircle size={18}/></button>
        <button title="تعديل" onClick={()=>setSheet({kind:'trip',item:t})}><FileText size={18}/></button>
        <button title="حذف" onClick={()=>upd('trips',a=>a.filter(x=>x.id!==t.id))}><Trash2 size={18}/></button>
      </div></article>})}</div>}
  </Section>;
}

/* 3) ألبوم العائلة */
export function Family({data,upd,setSheet,copy,wa,shareText}){
  const fam=(data.docs||[]).filter(d=>['كرت عائلة','هوية ابنة','صورة شخصية 4×6'].includes(d.type));
  return <Section title="ألبوم العائلة" action={()=>setSheet({kind:'doc'})} actionLabel="إضافة وثيقة عائلية">
    <p className="social-note">كرت العائلة وهويات البنات والصور الشخصية 4×6 في مكان واحد، جاهزة للإرسال بضغطة. أي وثيقة تضيفها بهذه الأنواع من قسم الوثائق تظهر هنا تلقائيًا.</p>
    {fam.length===0?<Empty big text="ارفع كرت العائلة أو هوية بنتك أو صورتها 4×6 من زر الإضافة، واختر النوع المناسب."/>:
    <div className="cards">{fam.map(d=>{const n=daysLeft(d.expiry);return <article className="card item" key={d.id}>
      {d.img?<img className="doc-img" src={d.img} alt=""/>:<div className="avatar"><Users/></div>}
      <div className="item-body"><b>{d.type}</b><span>{d.owner}</span>
        {d.number&&<span dir="ltr" className="num">{d.number}</span>}
        {d.expiry&&expiryBadge('الانتهاء',d.expiry)}</div>
      <div className="row-actions">
        <button title="واتساب" onClick={()=>wa(`${d.type} — ${d.owner}\nالرقم: ${d.number||''}\nالانتهاء: ${fmtDate(d.expiry)}`)}><MessageCircle size={18}/></button>
        <button title="إيميل" onClick={()=>location.href=`mailto:?subject=${encodeURIComponent(d.type)}&body=${encodeURIComponent(`${d.owner}\n${d.number||''}\n${fmtDate(d.expiry)}`)}`}><Mail size={18}/></button>
        <button title="نسخ" onClick={()=>copy(`${d.type} — ${d.owner} — ${d.number||''}`)}><Copy size={18}/></button>
        {d.img&&<a className="btn small" href={d.img} download={`${d.type}-${d.owner||''}.jpg`}><Download size={15}/> الصورة</a>}
      </div></article>})}</div>}
  </Section>;
}

/* 4) سجل السيارات */
export function Cars({data,upd,setSheet,wa}){
  const cars=data.cars||[];
  return <Section title="سجل السيارات" action={()=>setSheet({kind:'car'})} actionLabel="سيارة جديدة">
    {cars.length===0?<Empty big text="أضف كل سيارة: الاستمارة والتأمين وتواريخ انتهائها وموعد الصيانة، وسأنبهك قبل انتهاء أي منها."/>:
    <div className="cards">{cars.map(c=><article className="card item" key={c.id}>
      {c.img?<img className="doc-img" src={c.img} alt=""/>:<div className="avatar"><Car/></div>}
      <div className="item-body"><b>🚗 {c.name}</b>
        {c.plate&&<span>اللوحة: {c.plate}</span>}
        {expiryBadge('الاستمارة',c.registrationExpiry)}
        {expiryBadge('التأمين',c.insuranceExpiry)}
        {c.nextService&&<span>🔧 الصيانة القادمة: {fmtDate(c.nextService)}{c.serviceKm?` عند ${c.serviceKm} كم`:''}</span>}
        {c.insuranceCompany&&<span>شركة التأمين: {c.insuranceCompany}{c.policy?` · وثيقة ${c.policy}`:''}</span>}
        {c.notes&&<span>{c.notes}</span>}
      </div>
      <div className="row-actions">
        <button title="تعديل" onClick={()=>setSheet({kind:'car',item:c})}><FileText size={18}/></button>
        <button title="حذف" onClick={()=>upd('cars',a=>a.filter(x=>x.id!==c.id))}><Trash2 size={18}/></button>
      </div></article>)}</div>}
  </Section>;
}

/* 5) أهداف ومتابعة */
export function Goals({data,upd,setSheet}){
  const goals=data.goals||[];
  return <Section title="أهداف ومتابعة" action={()=>setSheet({kind:'goal'})} actionLabel="هدف جديد">
    {goals.length===0?<Empty big text="أضف هدفًا صحيًا أو قراءة أو تصوير، وحرّك نسبة الإنجاز كل ما تقدمت."/>:
    <div className="cards">{goals.map(g=><article className="card goal" key={g.id}>
      <div className="cd-head"><b>{g.emoji||'🎯'} {g.title}</b>
        <span className="row-actions"><button title="تعديل" onClick={()=>setSheet({kind:'goal',item:g})}><FileText size={16}/></button>
        <button title="حذف" onClick={()=>upd('goals',a=>a.filter(x=>x.id!==g.id))}><Trash2 size={16}/></button></span></div>
      {g.category&&<span className="badge green">{g.category}</span>}
      {g.deadline&&<span className="cd-date">الموعد المستهدف: {fmtDate(g.deadline)}{daysLeft(g.deadline)>=0?` · باقي ${daysLeft(g.deadline)} يوم`:''}</span>}
      <div className="progress"><div style={{width:(g.progress||0)+'%'}}/></div>
      <div className="goal-row"><b>{g.progress||0}%</b>
        <input type="range" min="0" max="100" step="5" value={g.progress||0}
          onChange={e=>upd('goals',a=>a.map(x=>x.id===g.id?{...x,progress:+e.target.value}:x))}/>
        {(g.progress||0)>=100&&<span>🎉 أنجزته!</span>}</div>
      {g.notes&&<p className="social-note">{g.notes}</p>}
    </article>)}</div>}
  </Section>;
}

/* 6) خزنة ملفات */
export const VAULT_CATS=['شهادات','مؤتمرات','دورات','أبحاث','عقود','أخرى'];
export function Vault({data,upd,setSheet,copy,wa}){
  const[q,setQ]=useState('');const[cat,setCat]=useState('الكل');
  const files=(data.vault||[]).filter(f=>(cat==='الكل'||f.category===cat)&&
    (!q||`${f.title} ${f.category} ${f.notes||''}`.toLowerCase().includes(q.toLowerCase())));
  return <Section title="خزنة الملفات" action={()=>setSheet({kind:'vault'})} actionLabel="ملف جديد">
    <div className="searchbar"><Search size={18}/><input placeholder="ابحث في ملفاتك وشهاداتك…" value={q} onChange={e=>setQ(e.target.value)}/></div>
    <div className="chips">{['الكل',...VAULT_CATS].map(c=><button key={c} className={cat===c?'chip on':'chip'} onClick={()=>setCat(c)}>{c}</button>)}</div>
    {files.length===0?<Empty big text="ارفع شهاداتك وملفاتك المهمة مصنفة وقابلة للبحث. الشهادات والمؤتمرات هنا ترتبط بسيرتك الذاتية أيضًا."/>:
    <div className="cards">{files.map(f=><article className="card item" key={f.id}>
      {f.img?<img className="doc-img" src={f.img} alt=""/>:<div className="avatar"><Archive/></div>}
      <div className="item-body"><b>{f.title}</b><span>{f.category}{f.date?` · ${fmtDate(f.date)}`:''}</span>
        {f.fileName&&<span dir="ltr" className="num">{f.fileName}</span>}{f.notes&&<span>{f.notes}</span>}</div>
      <div className="row-actions">
        {(f.data||f.img)&&<a className="btn small" href={f.data||f.img} download={f.fileName||f.title}><Download size={15}/> تنزيل</a>}
        <button title="واتساب" onClick={()=>wa(`${f.title} (${f.category})${f.date?' — '+fmtDate(f.date):''}`)}><MessageCircle size={18}/></button>
        <button title="حذف" onClick={()=>upd('vault',a=>a.filter(x=>x.id!==f.id))}><Trash2 size={18}/></button>
      </div></article>)}</div>}
  </Section>;
}

/* 7) السيرة الذاتية */
export const CV_KINDS={education:'التعليم والزمالة',experience:'الخبرة العملية',certificate:'الشهادات والدورات',conference:'المؤتمرات والملتقيات',publication:'الأبحاث والمنشورات',skill:'المهارات'};
const KIND_ICON={education:GraduationCap,experience:Briefcase,certificate:Award,conference:Users,publication:BookOpen,skill:Stethoscope};
export const CV_SEED={
 name:'Dr. Sajjad Al Kadhem',title:'Pediatric Intensivist',
 summary:'Pediatric intensivist with Saudi Board Fellowship in Pediatric Intensive Care. Interested in physiology-based critical care, PCICU, ECMO, and medical education for clinicians and parents.',
 email:'sadaoy.15@gmail.com',phone:'',location:'Al-Ahsa, Saudi Arabia',
 entries:[
  {id:'seed1',kind:'education',title:'Saudi Board Fellowship in Pediatric Intensive Care',org:'Saudi Commission for Health Specialties (SCFHS)',date:'',desc:''},
  {id:'seed2',kind:'education',title:'Saudi Board of Pediatrics',org:'Saudi Commission for Health Specialties (SCFHS)',date:'',desc:''},
  {id:'seed3',kind:'education',title:'MBBS in Medicine & Surgery',org:'University of Dammam',date:'',desc:''},
 ]};

export function CV({data,upd,setSheet,copy,wa,notify}){
  const cv=data.cv||CV_SEED;
  const entries=cv.entries||[];
  const setCv=(patch)=>upd('cv',c=>({...CV_SEED,...(c||{}),...patch}));
  const delEntry=id=>setCv({entries:entries.filter(e=>e.id!==id)});
  const shareText=`${cv.name} — ${cv.title}\n${cv.summary}\nInstagram: @${data.social?.ig1||'sajjady15'} · @${data.social?.ig2||'sajjady15_picu'}`;
  return <>
  <Section title="سيرتي الذاتية CV">
    <div className="card cv-hero">
      <div className="social-avatar">س</div>
      <div className="grow"><b>{cv.name}</b><span>{cv.title}</span>
      <small>{entries.length} إدخال في سيرتك · تتحدث تلقائيًا كل ما أضفت شهادة أو مؤتمرًا</small></div>
    </div>
    <div className="pc-actions">
      <button className="btn" onClick={()=>setSheet({kind:'cvCert'})}><Award size={17}/> إضافة شهادة / مؤتمر بصورة</button>
      <button className="btn" onClick={()=>setSheet({kind:'cvEntry'})}><Plus size={17}/> إدخال يدوي</button>
      <button className="btn" onClick={()=>window.print()}><Printer size={17}/> طباعة / PDF</button>
      <button className="btn" onClick={()=>wa(shareText)}><MessageCircle size={17}/> مشاركة</button>
    </div>
    <div className="card">
      <h2>البيانات الأساسية</h2>
      {[['name','الاسم (إنجليزي)'],['title','المسمى'],['email','البريد'],['phone','الجوال'],['location','المدينة']].map(([k,l])=>
        <label className="field" key={k}><span>{l}</span>
          <input dir="ltr" value={cv[k]||''} onChange={e=>setCv({[k]:e.target.value})}/></label>)}
      <label className="field"><span>نبذة مهنية (إنجليزي)</span>
        <textarea className="cv-summary" dir="ltr" rows={3} value={cv.summary||''} onChange={e=>setCv({summary:e.target.value})}/></label>
    </div>
    {Object.keys(CV_KINDS).map(kind=>{
      const list=entries.filter(e=>e.kind===kind).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      const Icon=KIND_ICON[kind];
      return <div className="card" key={kind}>
        <div className="card-head"><h2><Icon size={19}/> {CV_KINDS[kind]}</h2>
          <button className="ghost" onClick={()=>setSheet({kind:'cvEntry',presetKind:kind})}><Plus size={15}/> إضافة</button></div>
        {list.length===0?<Empty text="لا إدخالات بعد."/>:list.map(e=>
          <div className="cv-entry" key={e.id}>
            {e.img&&<img className="doc-img" src={e.img} alt=""/>}
            <div className="grow"><b dir="auto">{e.title}</b>
              <small dir="auto">{[e.org,e.date?fmtDate(e.date):'',e.end?`← ${fmtDate(e.end)}`:''].filter(Boolean).join(' · ')}</small>
              {e.desc&&<small dir="auto">{e.desc}</small>}</div>
            <button className="icon" title="تعديل" onClick={()=>setSheet({kind:'cvEntry',item:e})}><FileText size={16}/></button>
            <button className="icon" title="حذف" onClick={()=>delEntry(e.id)}><Trash2 size={16}/></button>
          </div>)}
      </div>})}
    <p className="social-note">كيف يتحدث CV؟ ارفع صورة أو ملف أي شهادة أو مؤتمر تحضره من زر «إضافة شهادة / مؤتمر بصورة»، وسأقرأ العنوان والتاريخ والجهة وأضيفه لخطك الزمني هنا وفي خزنة الملفات معًا، بعد مراجعتك. زر الطباعة ينتج CV إنجليزيًا أنيقًا جاهزًا للحفظ PDF.</p>
  </Section>

  {/* نسخة الطباعة الإنجليزية */}
  <div className="print-cv" dir="ltr">
    <header><h1>{cv.name}</h1><h2>{cv.title}</h2>
      <p>{[cv.location,cv.email,cv.phone,`Instagram @${data.social?.ig1||'sajjady15'} / @${data.social?.ig2||'sajjady15_picu'}`].filter(Boolean).join('  ·  ')}</p></header>
    {cv.summary&&<section><h3>Professional Summary</h3><p>{cv.summary}</p></section>}
    {Object.keys(CV_KINDS).map(kind=>{
      const list=entries.filter(e=>e.kind===kind).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
      if(!list.length)return null;
      const titles={education:'Education & Fellowship',experience:'Professional Experience',certificate:'Certificates & Courses',conference:'Conferences',publication:'Publications',skill:'Skills'};
      return <section key={kind}><h3>{titles[kind]}</h3>
        {list.map(e=><div className="pcv-entry" key={e.id}>
          <div><b>{e.title}</b>{e.org&&<span> — {e.org}</span>}{e.desc&&<p>{e.desc}</p>}</div>
          <span className="pcv-date">{e.date?new Date(e.date+'T00:00:00').getFullYear():''}{e.end?` – ${new Date(e.end+'T00:00:00').getFullYear()}`:''}</span>
        </div>)}</section>})}
  </div>
  </>;
}

export const MORE_ITEMS=[
 ['profile','بطاقة التعريف','هويتك الرقمية وQR للمشاركة',IdCard],
 ['cv','سيرتي الذاتية CV','تتحدث بشهاداتك ومؤتمراتك',GraduationCap],
 ['trips','محفظة السفر','رحلاتك وحجوزاتك وتذاكرك',Plane],
 ['family','ألبوم العائلة','كرت العائلة وهويات البنات والصور',Users],
 ['cars','سجل السيارات','استمارة وتأمين وصيانة وتنبيهات',Car],
 ['goals','أهداف ومتابعة','أهدافك ونسب إنجازها',Target],
 ['vault','خزنة الملفات','شهادات وملفات مصنفة وقابلة للبحث',Archive],
];
export function More({setTab}){
  return <Section title="المزيد">
    <div className="cards">{MORE_ITEMS.map(([id,label,desc,Icon])=>
      <button key={id} className="card item more-item" onClick={()=>setTab(id)}>
        <div className="avatar"><Icon/></div>
        <div className="item-body"><b>{label}</b><span>{desc}</span></div>
      </button>)}</div>
  </Section>;
}
