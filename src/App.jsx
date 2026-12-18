import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Home,FileText,Landmark,MapPin,CheckSquare,CalendarDays,Plus,Copy,Share2,Trash2,Check,Bell,Sunrise,CloudSun,ChevronRight,ChevronLeft,X,ImagePlus,ScanLine,ExternalLink,Mail,MessageCircle,Sparkles} from 'lucide-react';

const KEY='yawmi-v1';
const empty={docs:[],accounts:[],places:[],tasks:[],routine:[],shifts:[],scheduleImg:''};
const load=()=>{try{return{...empty,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return empty}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const todayStr=()=>new Date().toISOString().slice(0,10);
const daysLeft=d=>d?Math.ceil((new Date(d+'T00:00:00')-new Date(todayStr()+'T00:00:00'))/864e5):null;
const fmtDate=d=>d?new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(new Date(d+'T00:00:00')):'—';
const docTypes=['هوية','استمارة سيارة','تأمين سيارة','كرت عائلة','هوية ابنة','صورة شخصية 4×6','جواز سفر','رخصة قيادة','أخرى'];
const cats=['مطعم','قهوة','تسوق','طبيعة','ترفيه','إقامة','أخرى'];

function compress(file,max=1200){return new Promise((res,rej)=>{const img=new Image();const url=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.82))};img.onerror=rej;img.src=url})}

async function ocr(dataUrl){
  if(!window.Tesseract){await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
  const{data}=await window.Tesseract.recognize(dataUrl,'ara+eng');
  const t=data.text||'';
  const dates=[...t.matchAll(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})|(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/g)].map(m=>{
    let y,mo,d;if(m[1]){y=m[1];mo=m[2];d=m[3]}else{d=m[4];mo=m[5];y=m[6]}
    return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`}).filter(d=>{const y=+d.slice(0,4);return y>2015&&y<2045});
  const nums=[...t.replace(/[^0-9A-Za-z]/g,' ').matchAll(/\b\d{9,16}\b/g)].map(m=>m[0]);
  const iban=(t.replace(/\s/g,'').match(/SA\d{22}/i)||[])[0]||'';
  return{expiry:dates.sort().pop()||'',number:nums[0]||'',iban,text:t};
}

export default function App(){
  const[tab,setTab]=useState('home');
  const[data,setData]=useState(load);
  const[toast,setToast]=useState('');
  const[weather,setWeather]=useState(null);
  const[sheet,setSheet]=useState(null); // {kind, item?}
  const[install,setInstall]=useState(()=>!localStorage.getItem('yawmi-install-dismissed')&&!window.matchMedia('(display-mode: standalone)').matches);

  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{notify('مساحة التخزين ممتلئة، احذف صورًا كبيرة')}},[data]);
  useEffect(()=>{fetch('https://api.open-meteo.com/v1/forecast?latitude=25.43&longitude=49.59&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FRiyadh').then(r=>r.json()).then(setWeather).catch(()=>{})},[]);
  const expiring=useMemo(()=>data.docs.filter(d=>{const n=daysLeft(d.expiry);return n!==null&&n<=30}).sort((a,b)=>daysLeft(a.expiry)-daysLeft(b.expiry)),[data.docs]);
  useEffect(()=>{if(expiring.length&&'Notification'in window&&Notification.permission==='granted'){
    const k='yawmi-notified-'+todayStr();if(!localStorage.getItem(k)){localStorage.setItem(k,'1');
      new Notification('يومي — تنبيه انتهاء وثائق',{body:expiring.map(d=>`${d.type} (${d.owner||''}): ${daysLeft(d.expiry)} يوم`).join('\n')})}}},[expiring]);

  const notify=m=>{setToast(m);setTimeout(()=>setToast(''),2600)};
  const upd=(k,fn)=>setData(d=>({...d,[k]:fn(d[k])}));
  const copy=async t=>{try{await navigator.clipboard.writeText(t);notify('تم النسخ ✓')}catch{notify('تعذر النسخ')}};
  const shareText=t=>{if(navigator.share)navigator.share({text:t}).catch(()=>{});else copy(t)};
  const wa=t=>window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');

  const hour=new Date().getHours();
  const greeting=hour<12?'صباح الخير':hour<18?'نهارك سعيد':'مساء الخير';
  const dateLine=new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
  const todayTasks=data.tasks.filter(t=>!t.date||t.date===todayStr());
  const todayShift=data.shifts.find(s=>s.date===todayStr());

  const tabs=[['home','الرئيسية',Home],['docs','الوثائق',FileText],['accounts','الحسابات',Landmark],['places','الأماكن',MapPin],['tasks','المهام',CheckSquare],['shifts','المناوبات',CalendarDays]];

  return <div className="app">
    <div className="aurora"/>
    <aside className="sidebar">
      <div className="brand"><img src="./icon-192.png" alt=""/><div><b>يومي</b><span>لوحة سجاد الشخصية</span></div></div>
      {tabs.map(([id,label,Icon])=><button key={id} className={tab===id?'nav on':'nav'} onClick={()=>setTab(id)}><Icon size={20}/>{label}</button>)}
      <div className="side-note">بياناتك محفوظة على هذا الجهاز حاليًا. المزامنة السحابية وحساب زوجتك في المرحلة الثانية.</div>
    </aside>

    <main>
      {tab==='home'&&<>
        <header className="hero">
          <div>
            <p className="date">{dateLine}</p>
            <h1>{greeting}، سجاد</h1>
            <p className="sub">{todayShift?`مناوبتك اليوم: ${todayShift.title} ${todayShift.time||''}`:'يومك مرتب في مكان واحد.'}</p>
          </div>
          <div className="weather">
            <CloudSun size={30}/>
            {weather?<><b>{Math.round(weather.current.temperature_2m)}°</b><span>الأحساء · العظمى {Math.round(weather.daily.temperature_2m_max[0])}° / الصغرى {Math.round(weather.daily.temperature_2m_min[0])}°</span></>:<span>طقس الأحساء…</span>}
          </div>
        </header>

        {install&&<section className="card install"><Sparkles/><div><b>ثبّت «يومي» كتطبيق</b><p>آيفون: مشاركة ← إضافة إلى الشاشة الرئيسية. أندرويد: القائمة ← تثبيت التطبيق.</p></div><button className="ghost" onClick={()=>{localStorage.setItem('yawmi-install-dismissed','1');setInstall(false)}}>لاحقًا</button></section>}

        {expiring.length>0&&<section className="card alert"><Bell/><div><b>وثائق تقترب من الانتهاء</b>{expiring.map(d=><p key={d.id}>{d.type} — {d.owner} · {daysLeft(d.expiry)<0?'منتهية':`باقي ${daysLeft(d.expiry)} يوم`} ({fmtDate(d.expiry)})</p>)}</div>
          {'Notification'in window&&Notification.permission!=='granted'&&<button className="btn small" onClick={async()=>{await Notification.requestPermission();notify('تم تفعيل التنبيهات')}}>فعّل التنبيهات</button>}</section>}

        <div className="grid2">
          <section className="card">
            <div className="card-head"><h2><Sunrise size={19}/> روتين الصباح</h2><button className="ghost" onClick={()=>setTab('tasks')}>تعديل</button></div>
            {data.routine.length===0?<Empty text="أضف خطوات روتينك الصباحي من تبويب المهام."/>:
              data.routine.map(r=><CheckRow key={r.id} item={r} onToggle={()=>upd('routine',a=>a.map(x=>x.id===r.id?{...x,doneDate:x.doneDate===todayStr()?'':todayStr()}:x))} done={r.doneDate===todayStr()}/>)}
          </section>
          <section className="card">
            <div className="card-head"><h2><CheckSquare size={19}/> مهام اليوم</h2><button className="ghost" onClick={()=>setSheet({kind:'task'})}><Plus size={16}/> مهمة</button></div>
            {todayTasks.length===0?<Empty text="لا مهام اليوم. أضف أول مهمة."/>:
              todayTasks.map(t=><CheckRow key={t.id} item={t} done={t.done} onToggle={()=>upd('tasks',a=>a.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/>)}
          </section>
        </div>

        <section className="card">
          <h2>إجراءات سريعة</h2>
          <div className="quick">
            <button onClick={()=>setSheet({kind:'doc'})}><FileText/> إضافة وثيقة بصورة</button>
            <button onClick={()=>setTab('accounts')}><Landmark/> نسخ آيبان</button>
            <button onClick={()=>setSheet({kind:'place'})}><MapPin/> مكان مفضل</button>
            <button onClick={()=>setSheet({kind:'shift'})}><CalendarDays/> إضافة مناوبة</button>
          </div>
        </section>
      </>}

      {tab==='docs'&&<Section title="الوثائق" action={()=>setSheet({kind:'doc'})} actionLabel="وثيقة جديدة">
        {data.docs.length===0?<Empty big text="ارفع صورة بطاقتك أو الاستمارة أو التأمين، وسأحاول قراءة الرقم وتاريخ الانتهاء تلقائيًا، ثم راجع وأكد."/>:
        <div className="cards">{[...data.docs].sort((a,b)=>(daysLeft(a.expiry)??9999)-(daysLeft(b.expiry)??9999)).map(d=>{const n=daysLeft(d.expiry);return <article className="card item" key={d.id}>
          {d.img?<img className="doc-img" src={d.img} alt=""/>:<div className="doc-img ph"><FileText size={34}/></div>}
          <div className="item-body"><b>{d.type}</b><span>{d.owner}</span>{d.number&&<span dir="ltr" className="num">{d.number}</span>}
          {d.expiry&&<span className={'badge '+(n<0?'red':n<=30?'amber':'green')}>{n<0?`منتهية منذ ${-n} يوم`:`باقي ${n} يوم`} · {fmtDate(d.expiry)}</span>}</div>
          <div className="row-actions">
            <button title="واتساب" onClick={()=>wa(`${d.type} — ${d.owner}\nالرقم: ${d.number||''}\nالانتهاء: ${fmtDate(d.expiry)}`)}><MessageCircle size={18}/></button>
            <button title="إيميل" onClick={()=>location.href=`mailto:?subject=${encodeURIComponent(d.type)}&body=${encodeURIComponent(`${d.owner}\n${d.number||''}\n${fmtDate(d.expiry)}`)}`}><Mail size={18}/></button>
            <button title="نسخ" onClick={()=>copy(`${d.type} — ${d.owner} — ${d.number||''} — ${fmtDate(d.expiry)}`)}><Copy size={18}/></button>
            <button title="مشاركة" onClick={()=>shareText(`${d.type} — ${d.owner} — ${d.number||''}`)}><Share2 size={18}/></button>
            <button title="حذف" onClick={()=>upd('docs',a=>a.filter(x=>x.id!==d.id))}><Trash2 size={18}/></button>
          </div></article>})}</div>}
      </Section>}

      {tab==='accounts'&&<Section title="الحسابات البنكية" action={()=>setSheet({kind:'account'})} actionLabel="حساب جديد">
        {data.accounts.length===0?<Empty big text="أضف آيباناتك هنا لنسخها وإرسالها بضغطة واحدة."/>:
        <div className="cards">{data.accounts.map(a=><article className="card item" key={a.id}>
          <div className="avatar"><Landmark/></div>
          <div className="item-body"><b>{a.bank}</b><span>{a.owner}</span><span dir="ltr" className="num">{a.iban}</span></div>
          <div className="row-actions">
            <button className="btn small" onClick={()=>copy(a.iban.replace(/\s/g,''))}><Copy size={16}/> نسخ الآيبان</button>
            <button title="واتساب" onClick={()=>wa(`${a.bank}\n${a.owner}\n${a.iban}`)}><MessageCircle size={18}/></button>
            <button title="حذف" onClick={()=>upd('accounts',x=>x.filter(y=>y.id!==a.id))}><Trash2 size={18}/></button>
          </div></article>)}</div>}
      </Section>}

      {tab==='places'&&<Places data={data} upd={upd} setSheet={setSheet}/>}

      {tab==='tasks'&&<>
        <Section title="روتين الصباح" action={()=>setSheet({kind:'routine'})} actionLabel="خطوة جديدة">
          {data.routine.length===0?<Empty text="مثال: صلاة، قهوة، مراجعة المناوبة، رياضة."/>:
            data.routine.map(r=><div className="card line" key={r.id}><CheckRow item={r} done={r.doneDate===todayStr()} onToggle={()=>upd('routine',a=>a.map(x=>x.id===r.id?{...x,doneDate:x.doneDate===todayStr()?'':todayStr()}:x))}/><button className="icon" onClick={()=>upd('routine',a=>a.filter(x=>x.id!==r.id))}><Trash2 size={17}/></button></div>)}
        </Section>
        <Section title="المهام" action={()=>setSheet({kind:'task'})} actionLabel="مهمة جديدة">
          {data.tasks.length===0?<Empty text="أضف مهامك اليومية ومواعيدها."/>:
            [...data.tasks].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')).map(t=><div className="card line" key={t.id}><CheckRow item={t} done={t.done} sub={t.date?fmtDate(t.date):''} onToggle={()=>upd('tasks',a=>a.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><button className="icon" onClick={()=>upd('tasks',a=>a.filter(x=>x.id!==t.id))}><Trash2 size={17}/></button></div>)}
        </Section>
      </>}

      {tab==='shifts'&&<Shifts data={data} upd={upd} setSheet={setSheet} notify={notify}/>}
    </main>

    <nav className="tabbar">{tabs.map(([id,label,Icon])=><button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}><Icon size={21}/><span>{label}</span></button>)}</nav>

    {sheet&&<Sheet sheet={sheet} close={()=>setSheet(null)} upd={upd} notify={notify} setData={setData}/>}
    {toast&&<div className="toast">{toast}</div>}
  </div>;
}

function Empty({text,big}){return <div className={'empty'+(big?' big':'')}><Sparkles size={big?30:20}/><p>{text}</p></div>}
function Section({title,action,actionLabel,children}){return <section><div className="sec-head"><h1>{title}</h1>{action&&<button className="btn" onClick={action}><Plus size={17}/> {actionLabel}</button>}</div>{children}</section>}
function CheckRow({item,done,onToggle,sub}){return <button className={'checkrow'+(done?' done':'')} onClick={onToggle}><span className="box">{done&&<Check size={15}/>}</span><span>{item.title}{sub&&<small>{sub}</small>}</span></button>}

function Places({data,upd,setSheet}){
  const[f,setF]=useState('الكل');
  const countries=['الكل',...new Set(data.places.map(p=>p.country).filter(Boolean))];
  const list=data.places.filter(p=>f==='الكل'||p.country===f);
  return <Section title="الأماكن المفضلة" action={()=>setSheet({kind:'place'})} actionLabel="مكان جديد">
    {countries.length>1&&<div className="chips">{countries.map(c=><button key={c} className={f===c?'chip on':'chip'} onClick={()=>setF(c)}>{c}</button>)}</div>}
    {list.length===0?<Empty big text="احفظ مطاعمك وأماكنك المفضلة حسب الدولة والمدينة والتصنيف."/>:
    <div className="cards">{list.map(p=><article className="card item" key={p.id}>
      <div className="avatar"><MapPin/></div>
      <div className="item-body"><b>{p.name}</b><span>{p.category} · {p.city}، {p.country}</span>{p.notes&&<span>{p.notes}</span>}</div>
      <div className="row-actions">
        <a className="btn small" target="_blank" rel="noreferrer" href={p.maps||`https://www.google.com/maps/search/${encodeURIComponent(p.name+' '+p.city)}`}><ExternalLink size={15}/> الخرائط</a>
        <button onClick={()=>upd('places',a=>a.filter(x=>x.id!==p.id))}><Trash2 size={18}/></button>
      </div></article>)}</div>}
  </Section>;
}

function Shifts({data,upd,setSheet,notify}){
  const[month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1)});
  const y=month.getFullYear(),m=month.getMonth();
  const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
  const cells=[...Array(first).fill(null),...Array.from({length:days},(_,i)=>i+1)];
  const shiftOn=d=>data.shifts.filter(s=>s.date===`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
  return <>
    <Section title="المناوبات" action={()=>setSheet({kind:'shift'})} actionLabel="مناوبة جديدة">
      <div className="card">
        <div className="cal-head"><button className="icon" onClick={()=>setMonth(new Date(y,m-1,1))}><ChevronRight/></button>
          <b>{new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{month:'long',year:'numeric'}).format(month)}</b>
          <button className="icon" onClick={()=>setMonth(new Date(y,m+1,1))}><ChevronLeft/></button></div>
        <div className="cal dow">{['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'].map(d=><span key={d}>{d}</span>)}</div>
        <div className="cal">{cells.map((d,i)=><div key={i} className={'cell'+(d&&`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`===todayStr()?' today':'')}>
          {d&&<><b>{d}</b>{shiftOn(d).map(s=><span className="shift-tag" key={s.id}>{s.title}</span>)}</>}</div>)}</div>
      </div>
      {data.shifts.filter(s=>s.date>=todayStr()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,10).map(s=>
        <div className="card line" key={s.id}><div className="grow"><b>{s.title}</b><small>{fmtDate(s.date)} {s.time||''}</small></div>
        <button className="icon" onClick={()=>upd('shifts',a=>a.filter(x=>x.id!==s.id))}><Trash2 size={17}/></button></div>)}
    </Section>
    <Section title="صورة جدول المناوبات">
      <div className="card">
        {data.scheduleImg?<img className="schedule" src={data.scheduleImg} alt="جدول المناوبات"/>:<Empty text="ارفع صورة جدولك الشهري للرجوع لها بسرعة."/>}
        <label className="btn file-btn"><ImagePlus size={17}/> رفع صورة الجدول
          <input type="file" accept="image/*" hidden onChange={async e=>{const f=e.target.files[0];if(f){upd('scheduleImg',()=> '');const img=await compress(f,1600);upd('scheduleImg',()=>img);notify('تم حفظ الجدول ✓')}}}/></label>
      </div>
    </Section>
  </>;
}

function Sheet({sheet,close,upd,notify}){
  const[f,setF]=useState({type:docTypes[0],category:cats[0],date:todayStr()});
  const[busy,setBusy]=useState('');
  const set=(k,v)=>setF(s=>({...s,[k]:v}));
  const titles={doc:'وثيقة جديدة',account:'حساب بنكي جديد',place:'مكان مفضل',task:'مهمة جديدة',routine:'خطوة روتين',shift:'مناوبة جديدة'};

  const onDocFile=async file=>{
    if(!file)return;
    if(file.type.startsWith('image/')){const img=await compress(file);set('img',img);
      setBusy('أقرأ الصورة…');try{const r=await ocr(img);
        setF(s=>({...s,img,number:s.number||r.number,expiry:s.expiry||r.expiry}));
        notify(r.number||r.expiry?'قرأت بعض البيانات، راجعها وأكد':'ما قدرت أقرأ بيانات واضحة، عبّها يدويًا');
      }catch{notify('تعذرت القراءة التلقائية، عبّ البيانات يدويًا')}setBusy('');
    }else notify('الملف غير صورة، عبّ البيانات يدويًا واحفظ');
  };

  const save=()=>{
    const id=uid();
    if(sheet.kind==='doc'){if(!f.owner&&!f.number)return notify('عبّ الاسم أو الرقم على الأقل');upd('docs',a=>[{id,...f},...a])}
    if(sheet.kind==='account'){if(!f.iban)return notify('عبّ الآيبان');upd('accounts',a=>[{id,...f},...a])}
    if(sheet.kind==='place'){if(!f.name)return notify('عبّ اسم المكان');upd('places',a=>[{id,...f},...a])}
    if(sheet.kind==='task'){if(!f.title)return notify('عبّ عنوان المهمة');upd('tasks',a=>[{id,title:f.title,date:f.date,done:false},...a])}
    if(sheet.kind==='routine'){if(!f.title)return notify('عبّ الخطوة');upd('routine',a=>[...a,{id,title:f.title,doneDate:''}])}
    if(sheet.kind==='shift'){if(!f.title||!f.date)return notify('عبّ العنوان والتاريخ');upd('shifts',a=>[...a,{id,title:f.title,date:f.date,time:f.time||''}])}
    notify('تم الحفظ ✓');close();
  };

  const F=({k,label,...p})=><label className="field"><span>{label}</span><input value={f[k]||''} onChange={e=>set(k,e.target.value)} {...p}/></label>;

  return <div className="overlay" onClick={close}><div className="sheet" onClick={e=>e.stopPropagation()}>
    <div className="grab"/><div className="sheet-head"><h2>{titles[sheet.kind]}</h2><button className="icon" onClick={close}><X/></button></div>

    {sheet.kind==='doc'&&<>
      <label className="upload"><ImagePlus size={26}/><b>{busy||'ارفع صورة أو ملف الوثيقة'}</b><span>سأحاول قراءة الرقم وتاريخ الانتهاء تلقائيًا</span>
        <input type="file" accept="image/*,.pdf" hidden onChange={e=>onDocFile(e.target.files[0])}/></label>
      {f.img&&<img className="preview" src={f.img} alt=""/>}
      <label className="field"><span>النوع</span><select value={f.type} onChange={e=>set('type',e.target.value)}>{docTypes.map(t=><option key={t}>{t}</option>)}</select></label>
      <F k="owner" label="الاسم / صاحب الوثيقة" placeholder="مثال: سجاد، زوجتي، اسم البنت"/>
      <F k="number" label="الرقم" dir="ltr"/>
      <F k="expiry" label="تاريخ الانتهاء" type="date"/>
    </>}
    {sheet.kind==='account'&&<><F k="bank" label="البنك" placeholder="مثال: الراجحي"/><F k="owner" label="اسم صاحب الحساب"/><F k="iban" label="الآيبان / رقم الحساب" dir="ltr" placeholder="SA.."/></>}
    {sheet.kind==='place'&&<><F k="name" label="اسم المكان"/><F k="country" label="الدولة"/><F k="city" label="المدينة"/>
      <label className="field"><span>التصنيف</span><select value={f.category} onChange={e=>set('category',e.target.value)}>{cats.map(c=><option key={c}>{c}</option>)}</select></label>
      <F k="notes" label="ملاحظات"/><F k="maps" label="رابط خرائط (اختياري)" dir="ltr"/></>}
    {(sheet.kind==='task'||sheet.kind==='routine')&&<><F k="title" label={sheet.kind==='task'?'المهمة':'الخطوة'}/>{sheet.kind==='task'&&<F k="date" label="التاريخ" type="date"/>}</>}
    {sheet.kind==='shift'&&<><F k="title" label="المناوبة" placeholder="مثال: مناوبة PICU ليلية"/><F k="date" label="التاريخ" type="date"/><F k="time" label="الوقت" placeholder="مثال: 7م – 7ص"/></>}

    <button className="btn big" onClick={save} disabled={!!busy}>{busy||'حفظ'}</button>
  </div></div>;
}
