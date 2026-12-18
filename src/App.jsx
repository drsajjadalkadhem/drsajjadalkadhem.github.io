import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Home,FileText,Landmark,MapPin,CheckSquare,CalendarDays,Plus,Copy,Share2,Trash2,Check,Bell,Sunrise,CloudSun,ChevronRight,ChevronLeft,X,ImagePlus,ScanLine,ExternalLink,Mail,MessageCircle,Sparkles,AtSign,QrCode,LayoutGrid,Plane,Car,Target,Archive,GraduationCap,Users,IdCard,Camera,HeartPulse,Send,Ghost,Music,Clock,RefreshCw} from './icons.jsx';
import {ProfileCard,Trips,Family,Cars,Goals,Vault,CV,More,CV_KINDS,VAULT_CATS,CV_SEED,mergeCV} from './sections.jsx';
import {SyncSection,loadMeta,saveMeta,diffMeta,mergeData,loadConfig,loadSession,cloudPull,cloudPush} from './sync.jsx';

const KEY='yawmi-v1';
const empty={docs:[],accounts:[],places:[],tasks:[],routine:[],shifts:[],countdowns:[],trips:[],cars:[],goals:[],vault:[],cv:null,scheduleImg:'',social:{ig1:'sajjady15',ig2:'sajjady15_picu',telegram:'',snapchat:'',whatsapp:'',x:'',tiktok:''}};
const load=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');return{...empty,...d,social:{...empty.social,...(d.social||{})}}}catch{return empty}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const todayStr=()=>new Date().toISOString().slice(0,10);
const daysLeft=d=>d?Math.ceil((new Date(d+'T00:00:00')-new Date(todayStr()+'T00:00:00'))/864e5):null;
const fmtGreg=d=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(d);
const fmtHijri=d=>new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d);
const fmtDate=s=>{if(!s)return'—';const d=new Date(s+'T00:00:00');return`${fmtGreg(d)} · ${fmtHijri(d)}`};
const docTypes=['هوية','استمارة سيارة','تأمين سيارة','كرت عائلة','هوية ابنة','صورة شخصية 4×6','جواز سفر','رخصة قيادة','أخرى'];
const cats=['مطعم','قهوة','تسوق','طبيعة','ترفيه','إقامة','أخرى'];

const catGuess=s=>{s=(s||'').toLowerCase();
  if(/مطعم|restaurant|kitchen|grill|burger|pizza|sushi|cafe restaurant|مأكولات|شاورما|برجر/.test(s))return'مطعم';
  if(/كافيه|قهوة|coffee|cafe|café|bakery|مخبز|حلويات|dessert/.test(s))return'قهوة';
  if(/فندق|hotel|resort|منتجع|شقق|suites|inn\b/.test(s))return'إقامة';
  if(/مول|mall|سوق|market|store|متجر|shopping/.test(s))return'تسوق';
  if(/حديقة|park|شاطئ|beach|جبل|mountain|بحيرة|lake|وادي|طبيعة/.test(s))return'طبيعة';
  if(/متحف|museum|سينما|cinema|ملاهي|ترفيه|aquarium|حديقة حيوان|zoo/.test(s))return'ترفيه';
  return'أخرى'};

const cleanName=s=>decodeURIComponent(s||'').replace(/\+/g,' ').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim()
  .replace(/\s*[|·•-]\s*(Google Maps|خرائط Google|Tripadvisor|Instagram|Apple Maps).*$/i,'').trim();

async function reverseGeo(lat,lon){
  const r=await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&addressdetails=1&accept-language=ar`);
  const j=await r.json();const a=j.address||{};
  return{country:a.country||'',city:a.city||a.town||a.village||a.county||a.state||'',area:a.suburb||a.neighbourhood||a.city_district||'',
    name:(j.name||'').trim(),type:j.type||'',cls:j.class||''};
}
async function searchGeo(q){
  const r=await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&limit=5&accept-language=ar`);
  const j=await r.json();
  return j.map(x=>{const a=x.address||{};return{name:(x.name||x.display_name.split(',')[0]).trim(),
    country:a.country||'',city:a.city||a.town||a.village||a.county||a.state||'',area:a.suburb||a.neighbourhood||'',
    lat:+x.lat,lon:+x.lon,category:catGuess(`${x.name} ${x.type} ${x.class}`),
    maps:`https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lon}`}});
}

function parsePlaceUrl(raw){
  let u;try{u=new URL(raw.trim())}catch{return null}
  const out={maps:raw.trim(),name:'',lat:null,lon:null,query:''};
  const path=decodeURIComponent(u.pathname);
  let m;
  if(m=path.match(/\/maps\/place\/([^/@]+)/))out.name=cleanName(m[1]);
  if(m=path.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)){out.lat=+m[1];out.lon=+m[2]}
  if(m=raw.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)){out.lat=+m[1];out.lon=+m[2]}
  const q=u.searchParams.get('q')||u.searchParams.get('query')||u.searchParams.get('destination')||u.searchParams.get('daddr')||'';
  if(q){const cm=q.match(/^(-?\d+\.\d+),\s*(-?\d+\.\d+)$/);
    if(cm){out.lat=+cm[1];out.lon=+cm[2]}else out.query=cleanName(q)}
  if(m=path.match(/\/maps\/search\/([^/@]+)/))out.query=cleanName(m[1]);
  if(u.hostname.includes('apple.com')){out.query=out.query||cleanName(u.searchParams.get('q')||'');
    const ll=u.searchParams.get('ll')||u.searchParams.get('coordinate')||'';
    const cm=ll.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);if(cm){out.lat=+cm[1];out.lon=+cm[2]}}
  if(u.hostname.includes('tripadvisor')){const seg=path.split('/').filter(Boolean).pop()||'';
    out.name=cleanName(seg.replace(/\.html$/,'').replace(/^Review-.*?-Reviews-/,'').replace(/^Restaurant_Review-.*?-Reviews-/,'').replace(/^Hotel_Review-.*?-Reviews-/,''))}
  if(u.hostname.includes('instagram')){const seg=path.split('/').filter(Boolean);
    if(seg[0]==='explore'&&seg[1]==='locations')out.name=cleanName(seg[3]||'');
    else if(seg[0])out.name=cleanName(seg[0])}
  if(!out.name&&!out.query&&!out.lat){
    const seg=path.split('/').filter(Boolean).pop()||'';
    if(seg.length>3&&!/^(maps|place|search|index\.html?)$/i.test(seg))out.name=cleanName(seg.replace(/\.(html?|php)$/i,''))}
  out.name=out.name||out.query;
  return out;
}

async function resolvePlaceInput(input){
  const text=input.trim();
  if(!/^https?:\/\//i.test(text)){
    const results=await searchGeo(text);
    if(!results.length)throw new Error('ما لقيت مكان بهذا الاسم، جرّب تضيف المدينة');
    return{results};
  }
  let parsed=parsePlaceUrl(text);
  // روابط مختصرة أو بلا بيانات: حاول تتبع التحويل، ثم قارئ صفحات كبديل
  if(!parsed.lat&&!parsed.name||/maps\.app\.goo\.gl|goo\.gl|g\.co|bit\.ly|t\.co/.test(text)){
    try{const r=await fetch(text,{redirect:'follow'});if(r.url&&r.url!==text){const p2=parsePlaceUrl(r.url);if(p2&&(p2.lat||p2.name))parsed={...p2,maps:text}}}catch{}
  }
  if(!parsed.lat&&!parsed.name){
    try{const r=await fetch('https://r.jina.ai/'+text);const t=await r.text();
      const title=(t.match(/^Title:\s*(.+)$/m)||[])[1]||'';
      const cm=t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
      if(cm){parsed.lat=+cm[1];parsed.lon=+cm[2]}
      if(title&&!/google maps/i.test(title))parsed.name=cleanName(title);
    }catch{}
  }
  let geo={};
  if(parsed.lat!=null){try{geo=await reverseGeo(parsed.lat,parsed.lon)}catch{}}
  let name=parsed.name||geo.name||'';
  // اسم بلا إحداثيات: ابحث عنه لتكملة الدولة والمدينة
  if(name&&!geo.country){
    try{const rs=await searchGeo(name);if(rs.length){const b=rs[0];
      return{place:{name,country:b.country,city:b.city,area:b.area,category:catGuess(name+' '+b.category),maps:text,lat:b.lat,lon:b.lon}}}}catch{}
  }
  if(!name&&!geo.country)throw new Error('ما قدرت أقرأ هذا الرابط. اكتب اسم المكان بس، وأنا أكمل الباقي');
  return{place:{name:name||'مكان',country:geo.country||'',city:geo.city||'',area:geo.area||'',
    category:catGuess(`${name} ${geo.type||''} ${geo.cls||''}`),maps:text,lat:parsed.lat,lon:parsed.lon}};
}


// رموز البنوك السعودية في الآيبان (الخانتان 5-6)
const BANKS={
 '05':{name:'مصرف الإنماء',short:'الإنماء',mark:'إن',color:'#7a1f2b'},
 '10':{name:'البنك الأهلي السعودي SNB',short:'الأهلي SNB',mark:'SNB',color:'#006747'},
 '15':{name:'بنك البلاد',short:'البلاد',mark:'بلاد',color:'#8a1538'},
 '20':{name:'بنك الرياض',short:'الرياض',mark:'رياض',color:'#003da5'},
 '30':{name:'البنك العربي الوطني ANB',short:'العربي ANB',mark:'ANB',color:'#005b4f'},
 '36':{name:'بنك D360',short:'D360',mark:'D360',color:'#111827'},
 '40':{name:'البنك الأهلي السعودي SNB (سامبا سابقًا)',short:'الأهلي SNB',mark:'SNB',color:'#006747'},
 '45':{name:'البنك السعودي الأول SAB',short:'الأول SAB',mark:'SAB',color:'#c8102e'},
 '50':{name:'البنك السعودي الأول SAB (الأول سابقًا)',short:'الأول SAB',mark:'SAB',color:'#c8102e'},
 '55':{name:'البنك السعودي الفرنسي BSF',short:'الفرنسي BSF',mark:'BSF',color:'#00539b'},
 '60':{name:'بنك الجزيرة',short:'الجزيرة',mark:'جزيرة',color:'#8c6a00'},
 '65':{name:'البنك السعودي للاستثمار SAIB',short:'الاستثمار',mark:'SAIB',color:'#00594c'},
 '80':{name:'مصرف الراجحي',short:'الراجحي',mark:'راجحي',color:'#0038a8'},
};
const normDigits=t=>(t||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const cleanIban=t=>normDigits(t).toUpperCase().replace(/[^A-Z0-9]/g,'');
function ibanValid(iban){
  if(!/^SA\d{22}$/.test(iban))return false;
  const rearr=iban.slice(4)+iban.slice(0,4);let rem=0;
  for(const ch of rearr){const v=ch>='A'?String(ch.charCodeAt(0)-55):ch;
    for(const d of v)rem=(rem*10+ +d)%97}
  return rem===1;
}
const fmtIban=i=>cleanIban(i).replace(/(.{4})/g,'$1 ').trim();
function bankFromIban(iban){const c=cleanIban(iban);return BANKS[c.slice(4,6)]||null}
function extractBank(text){
  const t=normDigits(text||'');
  const flat=t.toUpperCase().replace(/[^A-Z0-9]/g,'');
  let iban=(flat.match(/SA\d{22}/)||[])[0]||'';
  // إصلاح أخطاء OCR الشائعة داخل الآيبان
  if(!iban){const m=flat.match(/SA[0-9OILSB]{22}/);if(m){const fix=m[0].replace(/O/g,'0').replace(/[IL]/g,'1').replace(/S/g,'5').replace(/B/g,'8');if(ibanValid(fix))iban=fix}}
  const bank=bankFromIban(iban);
  const acct=iban?iban.slice(6).replace(/^0+/,''):'';
  // اسم صاحب الحساب: سطر بعد كلمات مفتاحية أو أطول سطر اسمي
  let owner='';
  const lines=t.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  for(let i=0;i<lines.length;i++){
    if(/اسم صاحب الحساب|اسم المستفيد|account holder|beneficiary|account name|customer name/i.test(lines[i])){
      const after=lines[i].replace(/.*?(اسم صاحب الحساب|اسم المستفيد|account holder|beneficiary|account name|customer name)\s*[:：-]?\s*/i,'').trim();
      owner=after.length>2?after:(lines[i+1]||'');break}
  }
  if(!owner){const cand=lines.filter(l=>/^[A-Za-z\u0600-\u06FF .'-]{6,60}$/.test(l)&&!/bank|iban|account|بنك|مصرف|آيبان|حساب|شهادة|certificate|statement/i.test(l));
    owner=cand.sort((a,b)=>b.length-a.length)[0]||''}
  // اسم البنك من النص إن غاب الآيبان
  let bankName=bank?bank.name:'';
  if(!bankName){for(const b of Object.values(BANKS)){if(t.includes(b.short.replace(' SNB','').replace(' SAB','').replace(' ANB','').replace(' BSF',''))){bankName=b.name;break}}}
  return{iban:iban?fmtIban(iban):'',bank:bankName,owner:owner.trim(),account:acct,valid:iban?ibanValid(iban):false};
}
function BankMark({iban,bank,size=56}){
  const b=bankFromIban(iban||'')||Object.values(BANKS).find(x=>bank&&bank.includes(x.short.split(' ')[0]));
  const color=b?b.color:'#123a7d';
  return <div className="bank-mark" style={{background:`linear-gradient(135deg,${color},${color}cc)`,width:size,height:size}}>
    <span>{b?b.mark:<Landmark size={22}/>}</span></div>;
}
async function pdfText(file){
  if(!window.pdfjsLib){await new Promise((res,rej)=>{const s=document.createElement('script');
    s.src='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'}
  const buf=await file.arrayBuffer();
  const pdf=await window.pdfjsLib.getDocument({data:buf}).promise;
  let text='';
  for(let i=1;i<=Math.min(pdf.numPages,4);i++){const page=await pdf.getPage(i);
    const tc=await page.getTextContent();text+=tc.items.map(x=>x.str).join(' ')+'\n'}
  return text;
}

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
  return{expiry:dates.sort().pop()||'',number:nums[0]||'',iban,text:t,bankInfo:extractBank(t)};
}

export default function App(){
  const[tab,setTab]=useState('home');
  const[data,setData]=useState(load);
  const[toast,setToast]=useState('');
  const[weather,setWeather]=useState(null);
  const[sheet,setSheet]=useState(null); // {kind, item?}
  const[install,setInstall]=useState(()=>!localStorage.getItem('yawmi-install-dismissed')&&!window.matchMedia('(display-mode: standalone)').matches);
  const[meta,setMeta]=useState(loadMeta);
  const[syncStatus,setSyncStatus]=useState('');
  const prevData=useRef(data);
  const suppressDiff=useRef(false);
  const lastCloudHash=useRef('');
  const cloudReady=()=>{const c=loadConfig();return c&&loadSession()?c:null};
  const applyMerged=(mergedData,mergedMeta)=>{
    suppressDiff.current=true;prevData.current=mergedData;
    setData({...empty,...mergedData,social:{...empty.social,...(mergedData.social||{})}});
    setMeta(mergedMeta);saveMeta(mergedMeta);
  };
  // ختم التعديلات المحلية لدمج الأحدث عند المزامنة
  useEffect(()=>{
    if(suppressDiff.current){suppressDiff.current=false;prevData.current=data;return}
    setMeta(m=>{const nm=diffMeta(prevData.current,data,m);prevData.current=data;
      if(nm!==m)saveMeta(nm);return nm});
  },[data]);
  // سحابة: سحب ودمج عند الفتح، ورفع تلقائي بعد كل تعديل
  useEffect(()=>{const cfg=cloudReady();if(!cfg)return;
    (async()=>{try{setSyncStatus('أتحقق من السحابة…');
      const row=await cloudPull(cfg);
      if(row?.payload?.data){
        setData(cur=>{const merged=mergeData(cur,row.payload.data,loadMeta(),row.payload.meta,Date.parse(row.updated_at)||0);
          suppressDiff.current=true;prevData.current=merged.data;
          setMeta(merged.meta);saveMeta(merged.meta);
          lastCloudHash.current=JSON.stringify(merged.data);
          return{...empty,...merged.data,social:{...empty.social,...(merged.data.social||{})}}});
      }
      setSyncStatus('المزامنة السحابية مفعّلة');
    }catch{setSyncStatus('تعذر الاتصال بالسحابة، بياناتك المحلية محفوظة')}})();
  },[]);
  useEffect(()=>{const cfg=cloudReady();if(!cfg)return;
    const hash=JSON.stringify(data);
    if(hash===lastCloudHash.current)return;
    const t=setTimeout(async()=>{try{await cloudPush(cfg,data,meta);
      lastCloudHash.current=hash;
      localStorage.setItem('yawmi-last-sync',String(Date.now()));
      setSyncStatus('تمت المزامنة تلقائيًا');
    }catch{setSyncStatus('تعذر الرفع للسحابة، سيُعاد عند التعديل التالي')}},2500);
    return()=>clearTimeout(t);
  },[data,meta]);

  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch{notify('مساحة التخزين ممتلئة، احذف صورًا كبيرة')}},[data]);
  useEffect(()=>{fetch('https://api.open-meteo.com/v1/forecast?latitude=25.43&longitude=49.59&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FRiyadh').then(r=>r.json()).then(setWeather).catch(()=>{})},[]);
  const expiring=useMemo(()=>{const docs=data.docs.filter(d=>{const n=daysLeft(d.expiry);return n!==null&&n<=30}).map(d=>({id:d.id,label:`${d.type} — ${d.owner||''}`,days:daysLeft(d.expiry),date:d.expiry}));
    const cars=(data.cars||[]).flatMap(c=>[['استمارة',c.registrationExpiry],['تأمين',c.insuranceExpiry]].filter(([,dt])=>{const n=daysLeft(dt);return n!==null&&n<=30}).map(([l,dt])=>({id:c.id+l,label:`${l} ${c.name}`,days:daysLeft(dt),date:dt})));
    return[...docs,...cars].sort((a,b)=>a.days-b.days)},[data.docs,data.cars]);
  useEffect(()=>{if(expiring.length&&'Notification'in window&&Notification.permission==='granted'){
    const k='yawmi-notified-'+todayStr();if(!localStorage.getItem(k)){localStorage.setItem(k,'1');
      new Notification('يومي — تنبيه انتهاء',{body:expiring.map(d=>`${d.label}: ${d.days} يوم`).join('\n')})}}},[expiring]);

  const notify=m=>{setToast(m);setTimeout(()=>setToast(''),2600)};
  const upd=(k,fn)=>setData(d=>({...d,[k]:fn(d[k])}));
  const copy=async t=>{try{await navigator.clipboard.writeText(t);notify('تم النسخ')}catch{notify('تعذر النسخ')}};
  const shareText=t=>{if(navigator.share)navigator.share({text:t}).catch(()=>{});else copy(t)};
  const wa=t=>window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');

  const hour=new Date().getHours();
  const greeting=hour<12?'صباح الخير':hour<18?'نهارك سعيد':'مساء الخير';
  const dateLine=`${new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())} · ${fmtHijri(new Date())}`;
  const todayTasks=data.tasks.filter(t=>!t.date||t.date===todayStr());
  const todayShift=data.shifts.find(s=>s.date===todayStr());

  const tabs=[['home','الرئيسية',Home],['docs','الوثائق',FileText],['accounts','الحسابات',Landmark],['places','الأماكن',MapPin],['tasks','المهام',CheckSquare],['shifts','المناوبات',CalendarDays],['social','حساباتي',AtSign],
    ['profile','بطاقة التعريف',IdCard],['cv','سيرتي الذاتية',GraduationCap],['trips','محفظة السفر',Plane],['family','ألبوم العائلة',Users],['cars','سجل السيارات',Car],['goals','أهداف ومتابعة',Target],['vault','خزنة الملفات',Archive],['sync','المزامنة والنسخ',RefreshCw]];
  const mobileTabs=[['home','الرئيسية',Home],['docs','الوثائق',FileText],['accounts','الحسابات',Landmark],['tasks','المهام',CheckSquare],['more','المزيد',LayoutGrid]];

  return <div className="app">
    <div className="aurora"/>
    <aside className="sidebar">
      <div className="brand"><img src="./icon-192.png" alt=""/><div><b>يومي</b><span>لوحة سجاد الشخصية</span></div></div>
      {tabs.map(([id,label,Icon])=><button key={id} className={tab===id?'nav on':'nav'} onClick={()=>setTab(id)}><Icon size={20}/>{label}</button>)}
      <div className="side-note">{syncStatus||'بياناتك على هذا الجهاز. فعّل النقل أو المزامنة من قسم «المزامنة والنسخ» لتظهر في كل أجهزتك.'}</div>
    </aside>

    <main key={tab} className="screen">
      {tab==='home'&&<>
        <header className="hero">
          <div className="hero-main">
            <div className="hero-mono" aria-hidden="true">س</div>
            <div>
              <p className="date">{dateLine}</p>
              <h1>{greeting}، سجاد</h1>
              <p className="sub">{todayShift?`مناوبتك اليوم: ${todayShift.title} ${todayShift.time||''}`:'يومك مرتب في مكان واحد.'}</p>
            </div>
          </div>
          <div className="weather">
            <CloudSun size={30}/>
            {weather?<><b>{Math.round(weather.current.temperature_2m)}°</b><span>الأحساء · العظمى {Math.round(weather.daily.temperature_2m_max[0])}° / الصغرى {Math.round(weather.daily.temperature_2m_min[0])}°</span></>:<span>طقس الأحساء…</span>}
          </div>
        </header>

        {install&&<section className="card install"><Sparkles/><div><b>ثبّت «يومي» كتطبيق</b><p>آيفون: مشاركة ← إضافة إلى الشاشة الرئيسية. أندرويد: القائمة ← تثبيت التطبيق.</p></div><button className="ghost" onClick={()=>{localStorage.setItem('yawmi-install-dismissed','1');setInstall(false)}}>لاحقًا</button></section>}

        {expiring.length>0&&<section className="card alert"><Bell/><div><b>وثائق تقترب من الانتهاء</b>{expiring.map(d=><p key={d.id}>{d.label} · {d.days<0?'منتهية':`باقي ${d.days} يوم`} ({fmtDate(d.date)})</p>)}</div>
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

        <section>
          <div className="sec-head"><h2 className="cd-title">العدّ التنازلي <span>للمناسبات القادمة</span></h2>
            <button className="btn small" onClick={()=>setSheet({kind:'countdown'})}><Plus size={15}/> مناسبة</button></div>
          {(data.countdowns||[]).length===0?<div className="card"><Empty text="أضف مناسبة قادمة — سفر، عيد ميلاد، إجازة — وشاهد العدّ التنازلي الحي."/></div>:
          <div className="cards">{[...data.countdowns].sort((a,b)=>a.date.localeCompare(b.date)).map(c=>
            <CountdownCard key={c.id} c={c}
              onEdit={()=>setSheet({kind:'countdown',item:c})}
              onDelete={()=>upd('countdowns',a=>a.filter(x=>x.id!==c.id))}/>)}</div>}
        </section>

        <section className="card">
          <h2>إجراءات سريعة</h2>
          <div className="quick">
            <button onClick={()=>setSheet({kind:'doc'})}><FileText/> إضافة وثيقة بصورة</button>
            <button onClick={()=>setTab('accounts')}><Landmark/> نسخ آيبان</button>
            <button onClick={()=>setSheet({kind:'place'})}><MapPin/> مكان مفضل</button>
            <button onClick={()=>setSheet({kind:'shift'})}><CalendarDays/> إضافة مناوبة</button>
            <button onClick={()=>setSheet({kind:'cvCert'})}><GraduationCap/> شهادة / مؤتمر للـCV</button>
            <button onClick={()=>setTab('profile')}><IdCard/> بطاقة تعريفي</button>
            <button onClick={()=>setSheet({kind:'trip'})}><Plane/> رحلة جديدة</button>
            <button onClick={()=>setTab('vault')}><Archive/> خزنة الملفات</button>
            <button onClick={()=>setTab('sync')}><RefreshCw/> المزامنة والنسخ</button>
          </div>
        </section>
      </>}

      {tab==='docs'&&<Section title="الوثائق" action={()=>setSheet({kind:'doc'})} actionLabel="وثيقة جديدة">
        {data.docs.length===0?<Empty big text="ارفع صورة بطاقتك أو الاستمارة أو التأمين، وسأحاول قراءة الرقم وتاريخ الانتهاء تلقائيًا، ثم راجع وأكد."/>:
        <div className="cards">{[...data.docs].sort((a,b)=>(daysLeft(a.expiry)??9999)-(daysLeft(b.expiry)??9999)).map(d=>{const n=daysLeft(d.expiry);return <article className="card item wallet-pass" key={d.id}>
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
        {data.accounts.length===0?<Empty big text="ارفع صورة أو ملف الحساب بس، وأنا أستخرج الآيبان وأتعرف على البنك وأرتبه لك."/>:
        <div className="cards">{data.accounts.map(a=>{const bc=(bankFromIban(a.iban||'')||{}).color||'#123a7d';return <article className="card item bank-card" key={a.id} style={{'--bank':bc}}>
          <BankMark iban={a.iban} bank={a.bank}/>
          <div className="item-body"><b>{a.bank||'حساب بنكي'}</b><span>{a.owner}</span><span dir="ltr" className="num">{fmtIban(a.iban)}</span>{a.account&&<span dir="ltr" className="num">رقم الحساب: {a.account}</span>}</div>
          <div className="row-actions">
            <button className="btn small" onClick={()=>copy(a.iban.replace(/\s/g,''))}><Copy size={16}/> نسخ الآيبان</button>
            <button title="واتساب" onClick={()=>wa(`${a.bank}\n${a.owner}\n${a.iban}`)}><MessageCircle size={18}/></button>
            <button title="حذف" onClick={()=>upd('accounts',x=>x.filter(y=>y.id!==a.id))}><Trash2 size={18}/></button>
          </div></article>})}</div>}
      </Section>}

      {tab==='social'&&<Social data={data} upd={upd} copy={copy} wa={wa} notify={notify}/>}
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
      {tab==='more'&&<More setTab={setTab}/>}
      {tab==='profile'&&<ProfileCard data={data} copy={copy} wa={wa} notify={notify}/>}
      {tab==='trips'&&<Trips data={data} upd={upd} setSheet={setSheet} copy={copy} wa={wa}/>}
      {tab==='family'&&<Family data={data} upd={upd} setSheet={setSheet} copy={copy} wa={wa} shareText={shareText}/>}
      {tab==='cars'&&<Cars data={data} upd={upd} setSheet={setSheet} wa={wa}/>}
      {tab==='goals'&&<Goals data={data} upd={upd} setSheet={setSheet}/>}
      {tab==='vault'&&<Vault data={data} upd={upd} setSheet={setSheet} copy={copy} wa={wa}/>}
      {tab==='cv'&&<CV data={data} upd={upd} setSheet={setSheet} copy={copy} wa={wa} notify={notify}/>}
      {tab==='sync'&&<SyncSection data={data} meta={meta} applyMerged={applyMerged} notify={notify} copy={copy} syncStatus={syncStatus}/>}
    </main>

    <nav className="tabbar"><span className="tab-ind" style={{transform:`translateX(${-(Math.max(0,mobileTabs.findIndex(t=>t[0]===tab||(t[0]==='more'&&!mobileTabs.some(x=>x[0]===tab)))))*100}%)`}}/>{mobileTabs.map(([id,label,Icon])=><button key={id} className={tab===id||(id==='more'&&!mobileTabs.some(t=>t[0]===tab))?'on':''} onClick={()=>setTab(id)}><Icon size={21}/><span>{label}</span></button>)}</nav>

    {sheet&&<Sheet sheet={sheet} close={()=>setSheet(null)} upd={upd} notify={notify} setData={setData}/>}
    {toast&&<div className="toast">{toast}</div>}
  </div>;
}

function Empty({text,big}){return <div className={'empty'+(big?' big':'')}><Sparkles size={big?30:20}/><p>{text}</p></div>}
function Section({title,action,actionLabel,children}){return <section><div className="sec-head"><h1>{title}</h1>{action&&<button className="btn" onClick={action}><Plus size={17}/> {actionLabel}</button>}</div>{children}</section>}
function CheckRow({item,done,onToggle,sub}){return <button className={'checkrow'+(done?' done':'')} onClick={onToggle}><span className="box">{done&&<Check size={15}/>}</span><span>{item.title}{sub&&<small>{sub}</small>}</span></button>}

function CountdownCard({c,onEdit,onDelete}){
  const[,tick]=useState(0);
  useEffect(()=>{const t=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(t)},[]);
  const target=new Date(`${c.date}T${c.time||'00:00'}:00`);
  const diff=target-Date.now();
  const past=diff<=0;
  const abs=Math.abs(diff);
  const d=Math.floor(abs/864e5),h=Math.floor(abs/36e5)%24,mi=Math.floor(abs/6e4)%60,s=Math.floor(abs/1e3)%60;
  const units=[[d,'يوم'],[h,'ساعة'],[mi,'دقيقة'],[s,'ثانية']];
  return <article className="card countdown">
    <div className="cd-head"><b><Clock size={20}/> {c.title}</b>
      <span className="row-actions"><button title="تعديل" onClick={onEdit}><Sparkles size={16}/></button>
      <button title="حذف" onClick={onDelete}><Trash2 size={16}/></button></span></div>
    <span className="cd-date">{fmtDate(c.date)}{c.time?` · ${c.time}`:''}</span>
    {past?<p className="cd-past">حان الموعد</p>:
    <div className="cd-units">{units.map(([v,l])=><div key={l} className="cd-unit"><b>{v}</b><span>{l}</span></div>)}</div>}
  </article>;
}


const SOCIALS=[
 {k:'ig1',label:'إنستغرام — للأهالي والتصوير',icon:Camera,color:'#c13584',prefix:'@',url:v=>`https://instagram.com/${v.replace('@','')}`},
 {k:'ig2',label:'إنستغرام — PICU للزملاء',icon:HeartPulse,color:'#833ab4',prefix:'@',url:v=>`https://instagram.com/${v.replace('@','')}`},
 {k:'telegram',label:'تيليغرام',icon:Send,color:'#229ed9',prefix:'@',url:v=>`https://t.me/${v.replace('@','')}`},
 {k:'snapchat',label:'سناب شات',icon:Ghost,color:'#b8a600',prefix:'@',url:v=>`https://snapchat.com/add/${v.replace('@','')}`},
 {k:'whatsapp',label:'واتساب',icon:MessageCircle,color:'#128c4a',prefix:'+',url:v=>`https://wa.me/${v.replace(/[^0-9]/g,'')}`},
 {k:'x',label:'منصة X',icon:X,color:'#111827',prefix:'@',url:v=>`https://x.com/${v.replace('@','')}`},
 {k:'tiktok',label:'تيك توك',icon:Music,color:'#111827',prefix:'@',url:v=>`https://tiktok.com/@${v.replace('@','')}`},
];
function Social({data,upd,copy,wa,notify}){
  const soc=data.social||{};
  const[qr,setQr]=useState(null);
  const filled=SOCIALS.filter(x=>(soc[x.k]||'').trim());
  const shareText=['د. سجاد الكاظم — طبيب عناية مركزة أطفال','',
    ...filled.map(x=>`${x.label.split(' —')[0]}: ${x.url(soc[x.k].trim())}`)].join('\n');
  return <>
    <section className="card social-hero">
      <div className="social-avatar">س</div>
      <div><h2>د. سجاد الكاظم</h2><p>طبيب عناية مركزة أطفال · أشرح للأهالي ما يُخيفهم، ببساطة</p></div>
      <button className="btn small" onClick={()=>wa(shareText)}><Share2 size={15}/> شارك حساباتي</button>
    </section>
    <Section title="حساباتي">
      <div className="cards">{SOCIALS.map(x=>{const v=(soc[x.k]||'').trim();const url=v?x.url(v):'';
        return <article className="card social-card" key={x.k}>
          <div className="bank-mark" style={{background:`linear-gradient(135deg,${x.color},${x.color}bb)`,width:56,height:56}}><span><x.icon size={24}/></span></div>
          <div className="item-body"><b>{x.label}</b>
            <input className="social-input" dir="ltr" value={soc[x.k]||''}
              placeholder={x.k==='whatsapp'?'9665xxxxxxxx':'username'}
              onChange={e=>upd('social',s=>({...s,[x.k]:e.target.value}))}/>
            {v&&<span dir="ltr" className="social-url">{url}</span>}
          </div>
          <div className="row-actions">
            {v&&<><a className="btn small" href={url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> فتح</a>
            <button title="نسخ الرابط" onClick={()=>copy(url)}><Copy size={18}/></button>
            <button title="مشاركة واتساب" onClick={()=>wa(`${x.label}: ${url}`)}><MessageCircle size={18}/></button>
            <button title="رمز QR" onClick={()=>setQr(qr===x.k?null:x.k)}><QrCode size={18}/></button></>}
          </div>
          {qr===x.k&&v&&<div className="qr-box">
            <img alt="QR" src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&color=0a1f44&data=${encodeURIComponent(url)}`}/>
            <span>امسح للوصول إلى {x.label}</span></div>}
        </article>})}</div>
      <p className="social-note">عدّل أي اسم مستخدم أو رقم وسيُحفظ تلقائيًا. زر «شارك حساباتي» يرسل كل روابطك برسالة واحدة مرتبة.</p>
    </Section>
  </>;
}

function Places({data,upd,setSheet}){
  const[f,setF]=useState('الكل');
  const countries=['الكل',...new Set(data.places.map(p=>p.country).filter(Boolean))];
  const list=data.places.filter(p=>f==='الكل'||p.country===f);
  return <Section title="الأماكن المفضلة" action={()=>setSheet({kind:'place'})} actionLabel="مكان جديد">
    {countries.length>1&&<div className="chips">{countries.map(c=><button key={c} className={f===c?'chip on':'chip'} onClick={()=>setF(c)}>{c}</button>)}</div>}
    {list.length===0?<Empty big text="الصق رابط أي مكان، وأنا أعبّي اسمه ودولته ومدينته وتصنيفه تلقائيًا."/>:
    <div className="cards">{list.map(p=><article className="card item" key={p.id}>
      <div className="avatar"><MapPin/></div>
      <div className="item-body"><b>{p.name}</b><span>{p.category} · {[p.area,p.city,p.country].filter(Boolean).join('، ')}</span>{p.notes&&<span>{p.notes}</span>}</div>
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
          <b>{new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{month:'long',year:'numeric'}).format(month)}<small className="cal-hijri">{new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{month:'long',year:'numeric'}).format(month)} – {new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{month:'long',year:'numeric'}).format(new Date(y,m+1,0))}</small></b>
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
          <input type="file" accept="image/*" hidden onChange={async e=>{const f=e.target.files[0];if(f){upd('scheduleImg',()=> '');const img=await compress(f,1600);upd('scheduleImg',()=>img);notify('تم حفظ الجدول')}}}/></label>
      </div>
    </Section>
  </>;
}

function PlaceForm({f,set,setF,notify}){
  const[input,setInput]=useState('');
  const[busy,setBusy]=useState(false);
  const[results,setResults]=useState([]);
  const[done,setDone]=useState(false);
  const apply=p=>{setF(s=>({...s,name:p.name,country:p.country,city:p.city,area:p.area||'',
    category:p.category||'أخرى',maps:p.maps||s.maps||'',lat:p.lat,lon:p.lon}));setDone(true);setResults([])};
  const resolve=async()=>{
    if(!input.trim())return notify('الصق رابط المكان أو اكتب اسمه');
    setBusy(true);setResults([]);
    try{const r=await resolvePlaceInput(input);
      if(r.results){if(r.results.length===1)apply(r.results[0]);else setResults(r.results)}
      else apply(r.place);
    }catch(e){notify(e.message||'تعذر قراءة الرابط، اكتب اسم المكان')}
    setBusy(false);
  };
  const F=({k,label,...p})=><label className="field"><span>{label}</span><input value={f[k]||''} onChange={e=>set(k,e.target.value)} {...p}/></label>;
  return <>
    <div className="place-paste">
      <b><MapPin size={18}/> الصق رابط المكان بس</b>
      <p>رابط خرائط Google أو Apple أو إنستغرام أو TripAdvisor، أو اكتب اسم المكان. أنا أعبّي الدولة والمدينة والتصنيف.</p>
      <textarea dir="auto" rows={2} value={input} onChange={e=>setInput(e.target.value)}
        placeholder="https://maps.app.goo.gl/…  أو  مطعم … الأحساء"/>
      <button className="btn big" onClick={resolve} disabled={busy}>{busy?'أقرأ الرابط…':'عبّي البيانات تلقائيًا'}</button>
    </div>
    {results.length>0&&<div className="place-results"><b>اختر المكان الصحيح:</b>
      {results.map((r,i)=><button key={i} className="place-result" onClick={()=>apply(r)}>
        <MapPin size={17}/><span><b>{r.name}</b><small>{r.category} · {r.city}، {r.country}</small></span></button>)}
    </div>}
    {done&&<p className="place-done">عبّيت البيانات، راجعها وعدّل أي شي قبل الحفظ.</p>}
    <F k="name" label="اسم المكان"/><F k="country" label="الدولة"/><F k="city" label="المدينة"/><F k="area" label="الحي / المنطقة"/>
    <label className="field"><span>التصنيف</span><select value={f.category} onChange={e=>set('category',e.target.value)}>{cats.map(c=><option key={c}>{c}</option>)}</select></label>
    <F k="notes" label="ملاحظات"/><F k="maps" label="الرابط" dir="ltr"/>
  </>;
}

function Sheet({sheet,close,upd,notify}){
  const[f,setF]=useState({type:docTypes[0],category:cats[0],date:todayStr(),emoji:'',kind:sheet.presetKind||'certificate',vaultCat:'شهادات',progress:0,files:[],...(sheet.item||{})});
  const[busy,setBusy]=useState('');
  const set=(k,v)=>setF(s=>({...s,[k]:v}));
  const titles={doc:'وثيقة جديدة',account:'حساب بنكي جديد',place:'مكان مفضل',task:'مهمة جديدة',routine:'خطوة روتين',shift:'مناوبة جديدة',countdown:sheet.item?'تعديل المناسبة':'مناسبة جديدة',trip:sheet.item?'تعديل الرحلة':'رحلة جديدة',car:sheet.item?'تعديل السيارة':'سيارة جديدة',goal:sheet.item?'تعديل الهدف':'هدف جديد',vault:'ملف جديد للخزنة',cvEntry:sheet.item?'تعديل إدخال CV':'إدخال جديد في CV',cvCert:'إضافة شهادة / مؤتمر للـCV'};

  const guessDocType=t=>/تأمين|insurance/i.test(t)?'تأمين سيارة':/استمارة|registration/i.test(t)?'استمارة سيارة':
    /كرت العائلة|family/i.test(t)?'كرت عائلة':/جواز|passport/i.test(t)?'جواز سفر':/رخصة|driving/i.test(t)?'رخصة قيادة':
    /هوية|national id|identity/i.test(t)?'هوية':null;
  const onDocFile=async file=>{
    if(!file)return;setBusy('أقرأ الملف…');
    try{
      let img='',r;
      if(file.type.startsWith('image/')){img=await compress(file);set('img',img);r=await ocr(img)}
      else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){const text=await pdfText(file);r={text,...extractBank(text),
        expiry:(text.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/)||[]).slice(1).join('-'),
        number:(text.replace(/[^0-9]/g,' ').match(/\b\d{9,16}\b/)||[])[0]||''}}
      else{notify('ارفع صورة أو ملف PDF');setBusy('');return}
      const gt=guessDocType(r.text||'');
      setF(s=>({...s,img:img||s.img,type:gt||s.type,number:s.number||r.number||'',
        expiry:s.expiry||r.expiry||'',owner:s.owner||r.bankInfo?.owner||''}));
      notify(r.number||r.expiry?'قرأت البيانات ورتبتها، راجعها وأكد':'ما قدرت أقرأ بيانات واضحة، عبّها يدويًا');
    }catch{notify('تعذرت القراءة التلقائية، عبّ البيانات يدويًا')}
    setBusy('');
  };
  const onBankFile=async file=>{
    if(!file)return;setBusy('أقرأ الحساب…');
    try{
      let info;
      if(file.type.startsWith('image/')){const img=await compress(file);const r=await ocr(img);info=r.bankInfo;set('img',img)}
      else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){info=extractBank(await pdfText(file))}
      else{notify('ارفع صورة أو ملف PDF');setBusy('');return}
      setF(s=>({...s,bank:info.bank||s.bank,owner:info.owner||s.owner,iban:info.iban||s.iban,account:info.account||s.account}));
      notify(info.iban?(info.valid?'تعرفت على البنك والآيبان راجع وأكد':'وجدت آيبانًا لكن تحققه غير مكتمل، راجعه'):'ما لقيت آيبانًا واضحًا، الصقه يدويًا');
    }catch{notify('تعذرت القراءة، الصق الآيبان يدويًا')}
    setBusy('');
  };
  const onIbanPaste=v=>{
    const info=extractBank(v);
    if(info.iban)setF(s=>({...s,iban:info.iban,bank:info.bank||s.bank,account:info.account||s.account,owner:info.owner||s.owner}));
    else set('iban',v);
  };

  const readFileData=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
  const onGenericFile=async(file,cb)=>{
    if(!file)return;setBusy('أقرأ الملف…');
    try{
      let img='',data='',text='';
      if(file.type.startsWith('image/')){img=await compress(file);const r=await ocr(img);text=r.text||'';cb({img,text,r})}
      else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
        text=await pdfText(file).catch(()=>'');
        if(file.size<2500000)data=await readFileData(file);
        cb({img:'',data,text,r:null});
      }else{notify('ارفع صورة أو ملف PDF');}
    }catch{notify('تعذرت قراءة الملف، عبّ البيانات يدويًا')}
    setBusy('');
  };
  const guessTitle=text=>{
    const lines=(text||'').split(/\n+/).map(x=>x.trim()).filter(x=>x.length>8&&x.length<110);
    const key=lines.find(l=>/certificate|شهادة|conference|مؤتمر|course|دورة|workshop|ورشة|symposium|ملتقى|diploma|fellowship|زمالة/i.test(l));
    return key||lines.sort((a,b)=>b.length-a.length)[0]||'';
  };
  const guessOrg=text=>{
    const lines=(text||'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const key=lines.find(l=>/university|جامعة|hospital|مستشفى|commission|هيئة|ministry|وزارة|society|جمعية|academy|أكاديمية|institute|معهد|center|مركز/i.test(l)&&l.length<110);
    return key||'';
  };
  const guessDate=text=>{
    const m=(text||'').match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})|(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if(!m)return'';
    let y,mo,d;if(m[1]){y=m[1];mo=m[2];d=m[3]}else{d=m[4];mo=m[5];y=m[6]}
    if(+y<1990||+y>2045)return'';
    return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  };
  const onCertFile=file=>onGenericFile(file,({img,data,text})=>{
    const isConf=/conference|مؤتمر|symposium|ملتقى|congress/i.test(text);
    setF(s=>({...s,img:img||s.img,data:data||s.data,fileName:file.name,
      title:s.title||guessTitle(text),org:s.org||guessOrg(text),
      date:s.date&&s.date!==todayStr()?s.date:(guessDate(text)||s.date),
      kind:isConf?'conference':(s.kind||'certificate')}));
    notify(guessTitle(text)?'قرأت الشهادة ورتبتها، راجعها وأكد وستدخل CV والخزنة':'ما قدرت أقرأ عنوانًا واضحًا، عبّه يدويًا');
  });
  const onVaultFile=file=>onGenericFile(file,({img,data,text})=>{
    setF(s=>({...s,img:img||s.img,data:data||s.data,fileName:file.name,
      title:s.title||guessTitle(text)||file.name.replace(/\.[^.]+$/,''),
      date:s.date&&s.date!==todayStr()?s.date:(guessDate(text)||s.date)}));
    notify('قرأت الملف، راجع العنوان والتصنيف وأكد');
  });
  const onTripFiles=async files=>{
    const list=[...(f.files||[])];
    for(const file of files){
      if(file.type.startsWith('image/'))list.push({name:file.name,data:await compress(file,1400)});
      else if(file.size<2500000)list.push({name:file.name,data:await readFileData(file)});
      else list.push({name:file.name});
    }
    set('files',list);notify('أضفت الملفات للرحلة');
  };

  const save=()=>{
    const id=uid();
    if(sheet.kind==='doc'){if(!f.owner&&!f.number)return notify('عبّ الاسم أو الرقم على الأقل');upd('docs',a=>[{id,...f},...a])}
    if(sheet.kind==='account'){if(!f.iban)return notify('ارفع صورة الحساب أو الصق الآيبان');const info=extractBank(f.iban);upd('accounts',a=>[{id,...f,bank:f.bank||info.bank,iban:fmtIban(f.iban),account:f.account||info.account},...a])}
    if(sheet.kind==='place'){if(!f.name)return notify('عبّ اسم المكان');upd('places',a=>[{id,...f},...a])}
    if(sheet.kind==='task'){if(!f.title)return notify('عبّ عنوان المهمة');upd('tasks',a=>[{id,title:f.title,date:f.date,done:false},...a])}
    if(sheet.kind==='routine'){if(!f.title)return notify('عبّ الخطوة');upd('routine',a=>[...a,{id,title:f.title,doneDate:''}])}
    if(sheet.kind==='shift'){if(!f.title||!f.date)return notify('عبّ العنوان والتاريخ');upd('shifts',a=>[...a,{id,title:f.title,date:f.date,time:f.time||''}])}
    if(sheet.kind==='countdown'){if(!f.title||!f.date)return notify('عبّ اسم المناسبة وتاريخها');
      const item={id:sheet.item?sheet.item.id:id,title:f.title,date:f.date,time:f.time||'',emoji:''};
      upd('countdowns',a=>sheet.item?a.map(x=>x.id===item.id?item:x):[...a,item])}

    if(sheet.kind==='trip'){if(!f.title)return notify('عبّ وجهة الرحلة');
      const item={...f,id:sheet.item?sheet.item.id:id};
      upd('trips',a=>sheet.item?a.map(x=>x.id===item.id?item:x):[item,...a]);
      if(f.from&&daysLeft(f.from)>=0)upd('countdowns',a=>a.some(c=>c.tripId===item.id)?a.map(c=>c.tripId===item.id?{...c,title:'سفر '+f.title,date:f.from}:c):[...a,{id:uid(),tripId:item.id,title:'سفر '+f.title,date:f.from,time:'',emoji:''}]);
    }
    if(sheet.kind==='car'){if(!f.name)return notify('عبّ اسم السيارة');
      const item={...f,id:sheet.item?sheet.item.id:id};
      upd('cars',a=>sheet.item?a.map(x=>x.id===item.id?item:x):[item,...a])}
    if(sheet.kind==='goal'){if(!f.title)return notify('عبّ عنوان الهدف');
      const item={...f,progress:+f.progress||0,id:sheet.item?sheet.item.id:id};
      upd('goals',a=>sheet.item?a.map(x=>x.id===item.id?item:x):[item,...a])}
    if(sheet.kind==='vault'){if(!f.title)return notify('ارفع الملف أو عبّ عنوانه');
      upd('vault',a=>[{id,title:f.title,category:f.vaultCat||'أخرى',date:f.date,notes:f.notes||'',img:f.img||'',data:f.data||'',fileName:f.fileName||''},...a])}
    if(sheet.kind==='cvEntry'||sheet.kind==='cvCert'){
      if(!f.title)return notify('ارفع صورة الشهادة أو عبّ العنوان');
      const entry={...(sheet.item||{}),id:sheet.item?sheet.item.id:id,kind:f.kind||'certificate',title:f.title,org:f.org||'',date:f.date||'',end:f.end||'',dateLabel:f.dateLabel||'',doi:f.doi||'',desc:f.desc||'',img:f.img||''};
      upd('cv',c=>{const base=mergeCV(c);const entries=base.entries||[];
        return{...base,entries:sheet.item?entries.map(e=>e.id===entry.id?entry:e):[entry,...entries]}});
      if(sheet.kind==='cvCert'&&!sheet.item){
        upd('vault',a=>[{id:uid(),title:f.title,category:f.kind==='conference'?'مؤتمرات':'شهادات',date:f.date,notes:f.org||'',img:f.img||'',data:f.data||'',fileName:f.fileName||''},...a]);
        notify('أضفتها إلى CV وخزنة الملفات');close();return;
      }
    }
    notify('تم الحفظ');close();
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
    {sheet.kind==='account'&&<>
      <label className="upload"><ImagePlus size={26}/><b>{busy||'ارفع صورة أو ملف الحساب بس'}</b>
        <span>شهادة آيبان، لقطة من تطبيق البنك، أو PDF — أستخرج الآيبان وأتعرف على البنك تلقائيًا</span>
        <input type="file" accept="image/*,.pdf" hidden onChange={e=>onBankFile(e.target.files[0])}/></label>
      {(f.bank||f.iban)&&<div className="bank-preview"><BankMark iban={f.iban} bank={f.bank}/>
        <div><b>{f.bank||'بنك غير معروف بعد'}</b><span dir="ltr">{fmtIban(f.iban||'')}</span>
        {f.iban&&<span className={'badge '+(ibanValid(cleanIban(f.iban))?'green':'amber')}>{ibanValid(cleanIban(f.iban))?'آيبان صحيح':'تحقق من الآيبان'}</span>}</div></div>}
      <label className="field"><span>أو الصق الآيبان هنا</span>
        <input dir="ltr" value={f.iban||''} placeholder="SA.." onChange={e=>onIbanPaste(e.target.value)}/></label>
      <F k="bank" label="البنك (يعبأ تلقائيًا)"/><F k="owner" label="اسم صاحب الحساب"/><F k="account" label="رقم الحساب" dir="ltr"/>
    </>}
    {sheet.kind==='place'&&<PlaceForm f={f} set={set} setF={setF} notify={notify}/>}
    {(sheet.kind==='task'||sheet.kind==='routine')&&<><F k="title" label={sheet.kind==='task'?'المهمة':'الخطوة'}/>{sheet.kind==='task'&&<F k="date" label="التاريخ" type="date"/>}</>}
    {sheet.kind==='shift'&&<><F k="title" label="المناوبة" placeholder="مثال: مناوبة PICU ليلية"/><F k="date" label="التاريخ" type="date"/><F k="time" label="الوقت" placeholder="مثال: 7م – 7ص"/></>}
    {sheet.kind==='countdown'&&<><F k="title" label="المناسبة" placeholder="مثال: سفر موريشيوس، عيد ميلاد، إجازة"/>
      <F k="date" label="التاريخ (ميلادي، ويظهر الهجري تلقائيًا)" type="date"/>
      {f.date&&<p className="place-done">{fmtDate(f.date)}</p>}
      <F k="time" label="الوقت (اختياري)" type="time"/></>}


    {sheet.kind==='trip'&&<>
      <F k="title" label="الوجهة" placeholder="مثال: موريشيوس، الرياض، دبي"/>
      <F k="from" label="تاريخ السفر" type="date"/><F k="to" label="تاريخ العودة" type="date"/>
      <F k="flight" label="الطيران" placeholder="مثال: الخطوط السعودية SV123 — 9ص"/>
      <F k="hotel" label="الفندق"/><F k="booking" label="رقم الحجز" dir="ltr"/><F k="notes" label="ملاحظات"/>
      <label className="upload"><ImagePlus size={24}/><b>تذاكر وحجوزات (صور أو PDF)</b><span>تقدر ترفع أكثر من ملف</span>
        <input type="file" accept="image/*,.pdf" multiple hidden onChange={e=>onTripFiles([...e.target.files])}/></label>
      {(f.files||[]).length>0&&<div className="file-chips">{f.files.map((x,i)=><span className="file-chip" key={i}>{x.name}</span>)}</div>}
    </>}
    {sheet.kind==='car'&&<>
      <label className="upload"><ImagePlus size={24}/><b>{busy||'صورة السيارة أو الاستمارة (اختياري)'}</b><span>سأحاول قراءة الرقم وتاريخ الانتهاء</span>
        <input type="file" accept="image/*,.pdf" hidden onChange={e=>onGenericFile(e.target.files[0],({img,text,r})=>{
          setF(s=>({...s,img:img||s.img,plate:s.plate||r?.number||'',registrationExpiry:s.registrationExpiry||r?.expiry||''}));
          notify('راجع البيانات وأكد')})}/></label>
      {f.img&&<img className="preview" src={f.img} alt=""/>}
      <F k="name" label="السيارة" placeholder="مثال: لاندكروزر 2022"/><F k="plate" label="رقم اللوحة"/>
      <F k="registrationExpiry" label="انتهاء الاستمارة" type="date"/>
      <F k="insuranceExpiry" label="انتهاء التأمين" type="date"/>
      <F k="insuranceCompany" label="شركة التأمين"/><F k="policy" label="رقم وثيقة التأمين" dir="ltr"/>
      <F k="nextService" label="موعد الصيانة القادمة" type="date"/><F k="serviceKm" label="عند عداد (كم)" dir="ltr"/>
      <F k="notes" label="ملاحظات"/>
    </>}
    {sheet.kind==='goal'&&<>
      <F k="title" label="الهدف" placeholder="مثال: قراءة كتاب، وزن مثالي، 50 صورة"/>
      <label className="field"><span>التصنيف</span><select value={f.category} onChange={e=>set('category',e.target.value)}>
        {['صحة','قراءة','تصوير','مهني','عائلي','مالي','أخرى'].map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="field"><span>نسبة الإنجاز: {f.progress||0}%</span>
        <input type="range" min="0" max="100" step="5" value={f.progress||0} onChange={e=>set('progress',+e.target.value)}/></label>
      <F k="deadline" label="الموعد المستهدف" type="date"/><F k="notes" label="ملاحظات"/>
    </>}
    {sheet.kind==='vault'&&<>
      <label className="upload"><ImagePlus size={26}/><b>{busy||'ارفع الملف أو صوّره'}</b><span>شهادة، عقد، بحث، أي ملف مهم — أقرأ عنوانه وتاريخه</span>
        <input type="file" accept="image/*,.pdf" hidden onChange={e=>onVaultFile(e.target.files[0])}/></label>
      {f.img&&<img className="preview" src={f.img} alt=""/>}
      <F k="title" label="عنوان الملف"/>
      <label className="field"><span>التصنيف</span><select value={f.vaultCat} onChange={e=>set('vaultCat',e.target.value)}>
        {VAULT_CATS.map(c=><option key={c}>{c}</option>)}</select></label>
      <F k="date" label="التاريخ" type="date"/><F k="notes" label="ملاحظات"/>
    </>}
    {(sheet.kind==='cvEntry'||sheet.kind==='cvCert')&&<>
      {sheet.kind==='cvCert'&&<label className="upload"><ImagePlus size={26}/><b>{busy||'ارفع صورة أو ملف الشهادة / المؤتمر'}</b>
        <span>أقرأ العنوان والتاريخ والجهة، وتدخل CV وخزنة الملفات معًا بعد تأكيدك</span>
        <input type="file" accept="image/*,.pdf" hidden onChange={e=>onCertFile(e.target.files[0])}/></label>}
      {f.img&&<img className="preview" src={f.img} alt=""/>}
      <label className="field"><span>النوع</span><select value={f.kind} onChange={e=>set('kind',e.target.value)}>
        {Object.entries(CV_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <F k="title" label="العنوان (يفضل إنجليزي للـCV)" placeholder="مثال: ECMO Course Certificate"/>
      <F k="org" label="الجهة / المنظم" placeholder="مثال: SCFHS, King Faisal Specialist Hospital"/>
      <F k="date" label="التاريخ" type="date"/><F k="end" label="تاريخ الانتهاء (اختياري)" type="date"/>
      <F k="dateLabel" label="نص التاريخ في CV (اختياري)" placeholder="مثال: 2023 – January 2027 (expected)" dir="ltr"/>
      <F k="doi" label="DOI للمنشور (اختياري)" placeholder="10.xxxx/..." dir="ltr"/>
      <label className="field"><span>وصف / تفاصيل (كل نقطة في سطر)</span>
        <textarea className="cv-summary" dir="auto" rows={3} value={f.desc||''} onChange={e=>set('desc',e.target.value)}/></label>
    </>}
    <button className="btn big" onClick={save} disabled={!!busy}>{busy||'حفظ'}</button>
  </div></div>;
}
