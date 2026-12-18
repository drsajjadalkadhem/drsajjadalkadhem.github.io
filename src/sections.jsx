import React,{useMemo,useState} from 'react';
import {Lock,Plus,Copy,Share2,Trash2,Check,ExternalLink,Mail,MessageCircle,QrCode,Plane,Car,Target,Archive,GraduationCap,Users,IdCard,Search,Printer,Download,FileText,ImagePlus,CalendarDays,MapPin,Landmark,Home,FileBadge,Award,BookOpen,Briefcase,Stethoscope,Clock,Wrench,RefreshCw} from './icons.jsx';

export const fmtGreg=d=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(d);
export const fmtHijri=d=>new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d);
export const fmtDate=s=>{if(!s)return'—';const d=new Date(s+'T00:00:00');return`${fmtGreg(d)} · ${fmtHijri(d)}`};
export const daysLeft=d=>d?Math.ceil((new Date(d+'T00:00:00')-new Date(new Date().toISOString().slice(0,10)+'T00:00:00'))/864e5):null;
export function Empty({text,big,cta,onCta}){return <div className={'empty'+(big?' big':'')}><p>{text}</p>{cta&&<button className="btn small" onClick={onCta}><Plus size={15}/> {cta}</button>}</div>}
export function Section({title,action,actionLabel,children}){return <section><div className="sec-head"><h1>{title}</h1>{action&&<button className="btn" onClick={action}><Plus size={17}/> {actionLabel}</button>}</div>{children}</section>}
const expiryBadge=(label,date)=>{const n=daysLeft(date);if(n===null)return null;
  return <span className={'badge '+(n<0?'red':n<=30?'amber':'green')}>{label}: {n<0?`منتهي منذ ${-n} يوم`:`باقي ${n} يوم`} · {fmtDate(date)}</span>};

const SOCIAL_URLS={
 ig1:v=>`https://instagram.com/${v.replace('@','')}`,ig2:v=>`https://instagram.com/${v.replace('@','')}`,
 telegram:v=>`https://t.me/${v.replace('@','')}`,snapchat:v=>`https://snapchat.com/add/${v.replace('@','')}`,
 whatsapp:v=>`https://wa.me/${v.replace(/[^0-9]/g,'')}`,x:v=>`https://x.com/${v.replace('@','')}`,
 tiktok:v=>`https://tiktok.com/@${v.replace('@','')}`};
const SOCIAL_LABELS={ig1:'إنستغرام',ig2:'إنستغرام PICU',telegram:'تيليغرام',snapchat:'سناب شات',whatsapp:'واتساب',x:'منصة X',tiktok:'تيك توك'};

/* 1) بطاقة تعريف رقمية */
export function ProfileCard({data,copy,wa,notify}){
  const soc=data.social||{};
  const filled=Object.keys(SOCIAL_URLS).filter(k=>(soc[k]||'').trim());
  const cardUrl='https://drsajjadalkadhem.github.io/';
  const text=['د. سجاد الكاظم','طبيب عناية مركزة أطفال','أشرح للأهالي ما يُخيفهم، ببساطة','',
    ...filled.map(k=>`${SOCIAL_LABELS[k]}: ${SOCIAL_URLS[k](soc[k].trim())}`)].join('\n');
  const share=async()=>{if(navigator.share){try{await navigator.share({title:'د. سجاد الكاظم',text})}catch{}}else copy(text)};
  return <Section title="بطاقة التعريف الرقمية">
    <div className="profile-card">
      <div className="pc-glow"/>
      <div className="social-avatar big">س</div>
      <h2>د. سجاد الكاظم</h2>
      <p className="pc-title">طبيب عناية مركزة أطفال · Pediatric Intensivist</p>
      <p className="pc-tag">أشرح للأهالي ما يُخيفهم، ببساطة · وبين المناوبات… أصوّر</p>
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
    {trips.length===0?<Empty big text="أضف رحلتك القادمة: الوجهة والتواريخ والحجوزات والتذاكر والفندق، وسيظهر العدّ التنازلي لها تلقائيًا." cta="أضف رحلة" onCta={()=>setSheet({kind:'trip'})}/>:
    <div className="cards">{trips.map(t=>{const n=daysLeft(t.from);return <article className="card item trip" key={t.id}>
      {t.img?<img className="doc-img" src={t.img} alt=""/>:<div className="avatar"><Plane/></div>}
      <div className="item-body"><b>{t.title}</b>
        <span>{fmtDate(t.from)}{t.to?` ← ${fmtDate(t.to)}`:''}</span>
        {n!==null&&n>=0&&<span className="badge green">باقي {n} يوم على السفر</span>}
        {t.flight&&<span>الطيران: {t.flight}</span>}{t.hotel&&<span>الفندق: {t.hotel}</span>}
        {t.booking&&<span dir="ltr" className="num">رقم الحجز: {t.booking}</span>}
        {t.notes&&<span>{t.notes}</span>}
        {(t.files||[]).length>0&&<div className="file-chips">{t.files.map((f,i)=>
          f.data?<a key={i} className="file-chip" href={f.data} download={f.name}><Download size={14}/> {f.name}</a>:
          <span key={i} className="file-chip"><FileText size={14}/> {f.name}</span>)}</div>}
      </div>
      <div className="row-actions">
        <button title="واتساب" aria-label="واتساب" onClick={()=>wa(`${t.title}\n${fmtDate(t.from)}${t.flight?'\n'+t.flight:''}${t.hotel?'\nالفندق: '+t.hotel:''}${t.booking?'\nرقم الحجز: '+t.booking:''}`)}><MessageCircle size={18}/></button>
        <button title="تعديل" aria-label="تعديل" onClick={()=>setSheet({kind:'trip',item:t})}><FileText size={18}/></button>
        <button title="حذف" aria-label="حذف" onClick={()=>upd('trips',a=>a.filter(x=>x.id!==t.id))}><Trash2 size={18}/></button>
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
        <button title="واتساب" aria-label="واتساب" onClick={()=>wa(`${d.type} — ${d.owner}\nالرقم: ${d.number||''}\nالانتهاء: ${fmtDate(d.expiry)}`)}><MessageCircle size={18}/></button>
        <button title="إيميل" aria-label="إيميل" onClick={()=>location.href=`mailto:?subject=${encodeURIComponent(d.type)}&body=${encodeURIComponent(`${d.owner}\n${d.number||''}\n${fmtDate(d.expiry)}`)}`}><Mail size={18}/></button>
        <button title="نسخ" aria-label="نسخ" onClick={()=>copy(`${d.type} — ${d.owner} — ${d.number||''}`)}><Copy size={18}/></button>
        {d.img&&<a className="btn small" href={d.img} download={`${d.type}-${d.owner||''}.jpg`}><Download size={15}/> الصورة</a>}
      </div></article>})}</div>}
  </Section>;
}

/* 4) سجل السيارات */
export function Cars({data,upd,setSheet,wa}){
  const cars=data.cars||[];
  return <Section title="سجل السيارات" action={()=>setSheet({kind:'car'})} actionLabel="سيارة جديدة">
    {cars.length===0?<Empty big text="أضف كل سيارة: الاستمارة والتأمين وتواريخ انتهائها وموعد الصيانة، وسأنبهك قبل انتهاء أي منها." cta="أضف سيارة" onCta={()=>setSheet({kind:'car'})}/>:
    <div className="cards">{cars.map(c=><article className="card item" key={c.id}>
      {c.img?<img className="doc-img" src={c.img} alt=""/>:<div className="avatar"><Car/></div>}
      <div className="item-body"><b>{c.name}</b>
        {c.plate&&<span>اللوحة: {c.plate}</span>}
        {expiryBadge('الاستمارة',c.registrationExpiry)}
        {expiryBadge('التأمين',c.insuranceExpiry)}
        {c.nextService&&<span>الصيانة القادمة: {fmtDate(c.nextService)}{c.serviceKm?` عند ${c.serviceKm} كم`:''}</span>}
        {c.insuranceCompany&&<span>شركة التأمين: {c.insuranceCompany}{c.policy?` · وثيقة ${c.policy}`:''}</span>}
        {c.notes&&<span>{c.notes}</span>}
      </div>
      <div className="row-actions">
        <button title="تعديل" aria-label="تعديل" onClick={()=>setSheet({kind:'car',item:c})}><FileText size={18}/></button>
        <button title="حذف" aria-label="حذف" onClick={()=>upd('cars',a=>a.filter(x=>x.id!==c.id))}><Trash2 size={18}/></button>
      </div></article>)}</div>}
  </Section>;
}

/* 5) أهداف ومتابعة */
export function Goals({data,upd,setSheet}){
  const goals=data.goals||[];
  return <Section title="أهداف ومتابعة" action={()=>setSheet({kind:'goal'})} actionLabel="هدف جديد">
    {goals.length===0?<Empty big text="أضف هدفًا صحيًا أو قراءة أو تصوير، وحرّك نسبة الإنجاز كل ما تقدمت." cta="أضف هدفًا" onCta={()=>setSheet({kind:'goal'})}/>:
    <div className="cards">{goals.map(g=><article className="card goal" key={g.id}>
      <div className="cd-head"><b><Target size={20}/> {g.title}</b>
        <span className="row-actions"><button title="تعديل" aria-label="تعديل" onClick={()=>setSheet({kind:'goal',item:g})}><FileText size={16}/></button>
        <button title="حذف" aria-label="حذف" onClick={()=>upd('goals',a=>a.filter(x=>x.id!==g.id))}><Trash2 size={16}/></button></span></div>
      {g.category&&<span className="badge green">{g.category}</span>}
      {g.deadline&&<span className="cd-date">الموعد المستهدف: {fmtDate(g.deadline)}{daysLeft(g.deadline)>=0?` · باقي ${daysLeft(g.deadline)} يوم`:''}</span>}
      <div className="progress"><div style={{width:(g.progress||0)+'%'}}/></div>
      <div className="goal-row"><b>{g.progress||0}%</b>
        <input type="range" min="0" max="100" step="5" value={g.progress||0}
          onChange={e=>upd('goals',a=>a.map(x=>x.id===g.id?{...x,progress:+e.target.value}:x))}/>
        {(g.progress||0)>=100&&<span>أنجزته</span>}</div>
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
    {files.length===0?<Empty big text="ارفع شهاداتك وملفاتك المهمة مصنفة وقابلة للبحث. الشهادات والمؤتمرات هنا ترتبط بسيرتك الذاتية أيضًا." cta="أضف ملفًا" onCta={()=>setSheet({kind:'vault'})}/>:
    <div className="cards">{files.map(f=><article className="card item" key={f.id}>
      {f.img?<img className="doc-img" src={f.img} alt=""/>:<div className="avatar"><Archive/></div>}
      <div className="item-body"><b>{f.title}</b><span>{f.category}{f.date?` · ${fmtDate(f.date)}`:''}</span>
        {f.fileName&&<span dir="ltr" className="num">{f.fileName}</span>}{f.notes&&<span>{f.notes}</span>}</div>
      <div className="row-actions">
        {(f.data||f.img)&&<a className="btn small" href={f.data||f.img} download={f.fileName||f.title}><Download size={15}/> تنزيل</a>}
        <button title="واتساب" aria-label="واتساب" onClick={()=>wa(`${f.title} (${f.category})${f.date?' — '+fmtDate(f.date):''}`)}><MessageCircle size={18}/></button>
        <button title="حذف" aria-label="حذف" onClick={()=>upd('vault',a=>a.filter(x=>x.id!==f.id))}><Trash2 size={18}/></button>
      </div></article>)}</div>}
  </Section>;
}

/* 7) السيرة الذاتية */
export const CV_KINDS={education:'التعليم والتدريب',leadership:'القيادة واللجان',teaching:'التدريس والأنشطة الأكاديمية',qi:'تحسين الجودة',publication:'الأبحاث والمنشورات',certificate:'الدورات وورش العمل',conference:'المؤتمرات والملتقيات',experience:'الخبرة العملية',skill:'المهارات'};
const KIND_ICON={education:GraduationCap,leadership:Users,teaching:BookOpen,qi:Target,publication:BookOpen,certificate:Award,conference:Users,experience:Briefcase,skill:Stethoscope};
const E=(id,kind,title,org,dateLabel,desc='',extra={})=>({id,kind,title,org,dateLabel,desc,date:'',end:'',...extra});
export const CV_SEED={
 version:3,
 name:'SAJJAD MOHAMMED ALKADHEM',
 title:'Consultant Pediatrician | Pediatric Intensive Care Fellow',
 credentials:'MBBS • Saudi Board of Pediatrics | PICU Fellowship completion: January 2027 (expected)',
 summary:'Consultant Pediatrician (Saudi Board of Pediatrics) in the final year of the Saudi Board Pediatric Intensive Care Fellowship, with training at King Fahad Medical City (Riyadh) and Almoosa Specialist Hospital (Al Ahsa). Former Chief PICU Fellow with hands-on experience in advanced airway management, ultrasound-guided vascular access, VV and VA ECMO, point-of-care ultrasound and continuous kidney replacement therapy. Active in simulation-based teaching, quality improvement and clinical research, with 13 peer-reviewed publications.',
 interests:'Pediatric cardiac intensive care • Extracorporeal life support • Mechanical ventilation • Point-of-care ultrasound • Continuous kidney replacement therapy • Simulation-based education • Patient safety and quality improvement',
 languages:'Arabic, English',
 competencies:'Advanced pediatric airway management\nVV and VA ECMO\nUltrasound-guided central, arterial and dialysis access\nPoint-of-care ultrasound: vascular, cardiac and lung\nThoracic procedures: chest drains, needle decompression\nContinuous kidney replacement therapy (CKRT)\nInvasive hemodynamic monitoring\nSimulation-based education, QI and patient safety',
 email:'',phone:'+966 54 577 7608',location:'Al Ahsa, Saudi Arabia',
 entries:[
  E('cv-edu-1','education','Saudi Board Fellowship in Pediatric Intensive Care','','2023 – January 2027 (expected)','Almoosa Specialist Hospital, Al Ahsa, Saudi Arabia — Jan 2026 – Present\nKing Fahad Medical City, Riyadh, Saudi Arabia — 2023 – Dec 2025'),
  E('cv-edu-2','education','Saudi Board of Pediatrics Residency Program','Maternity and Children\'s Hospital, Al Ahsa, Saudi Arabia','2019 – 2023'),
  E('cv-edu-3','education','Rotating Medical Internship','Imam Abdulrahman Bin Faisal University, Dammam, Saudi Arabia','2019 – 2020'),
  E('cv-edu-4','education','Bachelor of Medicine and Bachelor of Surgery (MBBS)','Imam Abdulrahman Bin Faisal University, Dammam, Saudi Arabia','2012 – 2018'),

  E('cv-lead-1','leadership','Chief Pediatric Intensive Care Fellow','King Fahad Medical City, Riyadh, Saudi Arabia','2024 – 2025','Coordinated fellow schedules and duties, and served as a link between fellows and the program leadership.\nSupported multidisciplinary clinical operations and contributed to the unit’s teaching and quality-improvement activities.'),
  E('cv-lead-2','leadership','Member, PICU Fellowship Scientific and Training Committee','King Fahad Medical City, Riyadh, Saudi Arabia','2024 – 2025'),
  E('cv-lead-3','leadership','Member, PICU Morbidity and Mortality Committee','King Fahad Medical City, Riyadh, Saudi Arabia','2023 – 2025'),
  E('cv-lead-4','leadership','Deputy Chief Resident, Pediatrics','Maternity and Children\'s Hospital, Al Ahsa, Saudi Arabia','2020 – 2022'),
  E('cv-lead-5','leadership','Intern Coordinator','King Fahad Hospital of the University, Al Khobar, Saudi Arabia','2018'),

  E('cv-teach-1','teaching','Examiner, Comprehensive Pediatric OSCE Course','Iman\'z Academy','Nov 2026'),
  E('cv-teach-2','teaching','Course Instructor, Pediatric Resident (R1) Simulation Course','King Fahad Medical City, Riyadh, Saudi Arabia','2023 – 2025'),
  E('cv-teach-3','teaching','Moderator, First Neonatal and Pediatric ECMO Symposium','Academic and Training Affairs, King Fahad Medical City, Riyadh, Saudi Arabia',''),
  E('cv-teach-4','teaching','Poster Presenter, 11th Annual SWAAC ELSO Conference','Extracorporeal Life Support Organization, Abu Dhabi, United Arab Emirates',''),

  E('cv-qi-1','qi','PARDS Policy and Procedure Update','King Fahad Medical City, Riyadh, Saudi Arabia','2023 – 2025','Wrote the proposal and manuscript for an institutional update to the diagnosis and management protocol for pediatric acute respiratory distress syndrome (PARDS).'),
  E('cv-qi-2','qi','Restoring the Day–Night Cycle in the PICU','King Fahad Medical City, Riyadh, Saudi Arabia','2023 – 2025','Quality-improvement initiative targeting the environmental and care-process causes of circadian disruption in critically ill children.'),

  E('cv-pub-1','publication','Hyperosmolar hyperglycemic state as the initial presentation of type 1 diabetes mellitus in an adolescent: a case report','Cureus. 2026;18(9):e116797','2026','',{doi:'10.7759/cureus.116797'}),
  E('cv-pub-2','publication','A diagnostic challenge: necrotizing retropharyngeal lymphadenitis with microbiologically supported multifocal Pseudomonas aeruginosa infection and a tularemia-like presentation','Cureus. 2026;18(8):e115453','2026','',{doi:'10.7759/cureus.115453'}),
  E('cv-pub-3','publication','Severe pediatric diabetic ketoacidosis complicated by dialysis-requiring acute tubular injury in a child newly diagnosed with type 1 diabetes mellitus: a case report','Reports. 2026;9(3):283','2026','',{doi:'10.3390/reports9030283'}),
  E('cv-pub-4','publication','Impact of early versus delayed intravenous magnesium sulfate on clinical outcomes in pediatric severe asthma: a retrospective cohort study','Front Disaster Emerg Med. 2025;3:1689282','2025','',{doi:'10.3389/femer.2025.1689282'}),
  E('cv-pub-5','publication','Extracorporeal membrane oxygenation as a bridge to recovery in children with severe necrotizing pneumonia: case report','Cureus. 2025;17(6):e85593','2025','',{doi:'10.7759/cureus.85593'}),
  E('cv-pub-6','publication','Critical care dilemma: complex congenital pulmonary airway malformation with pulmonary hypertension in a neonate','Cureus. 2025;17(6):e85279','2025','',{doi:'10.7759/cureus.85279'}),
  E('cv-pub-7','publication','Mycoplasma pneumoniae-triggered Guillain-Barré syndrome in children: two case reports of different ICU presentations','Cureus. 2024;16(11):e74492','2024','',{doi:'10.7759/cureus.74492'}),
  E('cv-pub-8','publication','Foreign body ingestion: a common presentation among the pediatric age group in the city of Al Ahsa, Eastern Province, Saudi Arabia','Cureus. 2022;14(11):e31494','2022','',{doi:'10.7759/cureus.31494'}),
  E('cv-pub-9','publication','Kawasaki disease shock syndrome in the Eastern Region of Saudi Arabia: case series','Cureus. 2021;13(5):e14961','2021','',{doi:'10.7759/cureus.14961'}),
  E('cv-pub-10','publication','The association between admission sources and outcomes at a pediatric intensive care unit in Al-Ahsa, Saudi Arabia: a retrospective cohort study','Cureus. 2020;12(11):e11356','2020','',{doi:'10.7759/cureus.11356'}),
  E('cv-pub-11','publication','Multisystem inflammatory syndrome in children, the real disease of COVID-19 in pediatrics: a multicenter case series from Al-Ahsa, Saudi Arabia','Cureus. 2020;12(10):e11064','2020','',{doi:'10.7759/cureus.11064'}),
  E('cv-pub-12','publication','Multisystem inflammatory syndrome in children temporally related to COVID-19: a case report from Saudi Arabia','Cureus. 2020;12(9):e10589','2020','',{doi:'10.7759/cureus.10589'}),
  E('cv-pub-13','publication','Giant mediastinal lymphatic malformation in a neonate treated with sclerotherapy injection: a case report and review of the literature','J Pediatr Surg Case Rep. 2019','2019','',{doi:'10.1016/j.epsc.2018.12.025'}),

  E('cv-course-1','certificate','Advanced Pediatric ECMO Simulation Course','CRESENT Clinical Simulation Department, King Fahad Medical City, Riyadh','2025'),
  E('cv-course-2','certificate','Pediatric Cardiac Critical Care Boot Camp','Riyadh Clinical Simulation Center, KSAU-HS, Riyadh','2024'),
  E('cv-course-3','certificate','Pediatric and Neonatal Critical Care Ultrasound Course','Riyadh Clinical Simulation Center, KSAU-HS, Riyadh','2024'),
  E('cv-course-4','certificate','Pediatric and Neonatal Mechanical Ventilation','Maternity and Children\'s Hospital, Al Ahsa','2023'),
  E('cv-course-5','certificate','Al Ahsa Bleeding Disorders in Infants and Children Symposium','Maternity and Children\'s Hospital, Al Ahsa','2023'),
  E('cv-course-6','certificate','11th Neonatology Conference in Al Ahsa','Maternity and Children\'s Hospital, Al Ahsa','2023'),
  E('cv-course-7','certificate','6th Al Ahsa Symposium on Recent Advances in Pediatrics','Maternity and Children\'s Hospital, Al Ahsa','2023'),
  E('cv-course-8','certificate','Hot Topics in Pediatrics','Maternity and Children\'s Hospital, Al Ahsa','2022'),
  E('cv-course-9','certificate','Conscious Sedation Course','Maternity and Children\'s Hospital, Al Ahsa','2022'),
  E('cv-course-10','certificate','Intensive Pediatric Simulation Course for R1','CRESENT, King Fahad Medical City, Riyadh',''),
  E('cv-course-11','certificate','Focused Assessment with Sonography for Trauma (FAST) Workshop','King Fahad Hospital of the University, Al Khobar',''),
  E('cv-course-12','certificate','ECG: The Easy Way','King Fahad Specialist Hospital, Dammam',''),
 ]};

const OLD_SEED_IDS=new Set(['seed1','seed2','seed3']);
export function mergeCV(saved){
  if(!saved)return CV_SEED;
  if(saved.version>=3)return {...CV_SEED,...saved,entries:saved.entries||CV_SEED.entries};
  if(saved.version>=2)return {...CV_SEED,...saved,version:3,email:'',entries:saved.entries||CV_SEED.entries};
  const custom=(saved.entries||[]).filter(e=>!OLD_SEED_IDS.has(e.id));
  const seedIds=new Set(CV_SEED.entries.map(e=>e.id));
  return {...CV_SEED,entries:[...custom.filter(e=>!seedIds.has(e.id)),...CV_SEED.entries]};
}
const entryDate=e=>e.dateLabel||(e.date?fmtDate(e.date):'')+(e.end?` ← ${fmtDate(e.end)}`:'');
const sortedEntries=(entries,kind)=>entries.filter(e=>e.kind===kind)
  .sort((a,b)=>((b.date||'').localeCompare(a.date||''))||((a.sortOrder??999)-(b.sortOrder??999)));
CV_SEED.entries.forEach((e,i)=>e.sortOrder=i);

export function CV({data,upd,setSheet,copy,wa,notify}){
  const cv=mergeCV(data.cv);
  const entries=cv.entries||[];
  const setCv=(patch)=>upd('cv',c=>({...mergeCV(c),...patch}));
  const delEntry=id=>setCv({entries:entries.filter(e=>e.id!==id)});
  const counts=Object.fromEntries(Object.keys(CV_KINDS).map(k=>[k,entries.filter(e=>e.kind===k).length]));
  const shareText=`${cv.name} — ${cv.title}\n${cv.summary}\nInstagram: @${data.social?.ig1||'sajjady15'} · @${data.social?.ig2||'sajjady15_picu'}`;
  const printTitles={education:'Education and Postgraduate Training',leadership:'Leadership and Committee Appointments',teaching:'Teaching and Academic Activities',qi:'Quality Improvement',publication:'Peer-Reviewed Publications',certificate:'Selected Courses and Workshops',conference:'Conferences',experience:'Professional Experience',skill:'Skills'};
  return <>
  <Section title="سيرتي الذاتية CV">
    <div className="card cv-hero">
      <div className="social-avatar">س</div>
      <div className="grow"><b dir="ltr">{cv.name}</b><span dir="ltr">{cv.title}</span>
      <small>{counts.publication} منشورًا · {counts.certificate} دورة وورشة · {entries.length} إدخالًا · تتحدث تلقائيًا كل ما أضفت شهادة أو مؤتمرًا</small></div>
    </div>
    <div className="pc-actions">
      <button className="btn" onClick={()=>setSheet({kind:'cvCert'})}><Award size={17}/> إضافة شهادة / مؤتمر بصورة</button>
      <button className="btn" onClick={()=>setSheet({kind:'cvEntry'})}><Plus size={17}/> إدخال يدوي</button>
      <button className="btn" onClick={()=>window.print()}><Printer size={17}/> طباعة / PDF</button>
      <button className="btn" onClick={()=>wa(shareText)}><MessageCircle size={17}/> مشاركة</button>
    </div>
    <div className="card">
      <h2>البيانات الأساسية</h2>
      {[['name','الاسم (إنجليزي)'],['title','المسمى'],['credentials','المؤهلات / إتمام الزمالة'],['email','البريد'],['phone','الجوال'],['location','المدينة'],['languages','اللغات']].map(([k,l])=>
        <label className="field" key={k}><span>{l}</span>
          <input dir="ltr" value={cv[k]||''} onChange={e=>setCv({[k]:e.target.value})}/></label>)}
      <label className="field"><span>الملف المهني (إنجليزي)</span>
        <textarea className="cv-summary" dir="ltr" rows={6} value={cv.summary||''} onChange={e=>setCv({summary:e.target.value})}/></label>
      <label className="field"><span>الاهتمامات السريرية (إنجليزي)</span>
        <textarea className="cv-summary" dir="ltr" rows={3} value={cv.interests||''} onChange={e=>setCv({interests:e.target.value})}/></label>
      <label className="field"><span>الكفاءات الأساسية (كل كفاءة في سطر)</span>
        <textarea className="cv-summary" dir="ltr" rows={8} value={cv.competencies||''} onChange={e=>setCv({competencies:e.target.value})}/></label>
    </div>
    {Object.keys(CV_KINDS).map(kind=>{
      const list=sortedEntries(entries,kind);
      if(!list.length&&!['certificate','conference','publication'].includes(kind))return null;
      const Icon=KIND_ICON[kind];
      return <div className="card" key={kind}>
        <div className="card-head"><h2><Icon size={19}/> {CV_KINDS[kind]} <small>({list.length})</small></h2>
          <button className="ghost" onClick={()=>setSheet({kind:'cvEntry',presetKind:kind})}><Plus size={15}/> إضافة</button></div>
        {list.length===0?<Empty text="لا إدخالات بعد."/>:list.map((e,i)=>
          <div className="cv-entry" key={e.id}>
            {e.img&&<img className="doc-img" src={e.img} alt=""/>}
            <div className="grow"><b dir="auto">{kind==='publication'?`${i+1}. `:''}{e.title}</b>
              <small dir="auto">{[e.org,entryDate(e)].filter(Boolean).join(' · ')}</small>
              {e.desc&&e.desc.split('\n').map((line,j)=><small dir="auto" key={j}>{line}</small>)}
              {e.doi&&<small dir="ltr"><a href={`https://doi.org/${e.doi}`} target="_blank" rel="noreferrer">doi: {e.doi}</a></small>}</div>
            <button className="icon" title="تعديل" onClick={()=>setSheet({kind:'cvEntry',item:e})}><FileText size={16}/></button>
            <button className="icon" title="حذف" onClick={()=>delEntry(e.id)}><Trash2 size={16}/></button>
          </div>)}
      </div>})}
    <p className="social-note">كيف يتحدث CV؟ ارفع صورة أو ملف أي شهادة أو مؤتمر تحضره من زر «إضافة شهادة / مؤتمر بصورة»، وسأقرأ العنوان والتاريخ والجهة وأضيفه لخطك الزمني هنا وفي خزنة الملفات معًا، بعد مراجعتك. زر الطباعة ينتج CV إنجليزيًا أنيقًا جاهزًا للحفظ PDF.</p>
  </Section>

  {/* نسخة الطباعة الإنجليزية */}
  <div className="print-cv" dir="ltr">
    <header><h1>{cv.name}</h1><h2>{cv.title}</h2>
      <p>{[cv.location,cv.phone,cv.email].filter(Boolean).join('  •  ')}</p>
      {cv.credentials&&<p className="pcv-credentials"><b>{cv.credentials}</b></p>}</header>
    {cv.summary&&<section><h3>Professional Profile</h3><p>{cv.summary}</p>
      {cv.interests&&<p><b>Clinical interests:</b> {cv.interests}</p>}
      {cv.languages&&<p><b>Languages:</b> {cv.languages}</p>}</section>}
    {cv.competencies&&<section><h3>Core Competencies</h3>
      <ul className="pcv-competencies">{cv.competencies.split('\n').filter(Boolean).map((x,i)=><li key={i}>{x}</li>)}</ul></section>}
    {Object.keys(CV_KINDS).map(kind=>{
      const list=sortedEntries(entries,kind);
      if(!list.length)return null;
      return <section key={kind}><h3>{printTitles[kind]}</h3>
        {list.map((e,i)=><div className="pcv-entry" key={e.id}>
          <div><b>{kind==='publication'?`${i+1}. `:''}{e.title}</b>
            {e.org&&<span className="pcv-org">{kind==='publication'?' ':' — '}{e.org}</span>}
            {e.doi&&<span> doi: {e.doi}</span>}
            {e.desc&&e.desc.split('\n').map((line,j)=><p key={j}>{line}</p>)}</div>
          <span className="pcv-date">{entryDate(e)}</span>
        </div>)}</section>})}
    <p className="pcv-references"><i>Professional references and letters of recommendation are available on request.</i></p>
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
 ['sync','انقل بياناتي لجهاز ثاني','من الجوال للكمبيوتر أو العكس، بخطوات بسيطة',RefreshCw],
 ['security','الأمان والتخزين','قفل التطبيق، مساحة التخزين، حماية بياناتك',Lock],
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
