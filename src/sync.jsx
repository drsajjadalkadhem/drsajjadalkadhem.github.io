import React,{useEffect,useRef,useState} from 'react';
import {Download,Upload,Copy,Share2,Check,CloudSun,Lock,RefreshCw,Trash2} from './icons.jsx';

/* ===== مزامنة خاصة بسجاد فقط =====
   1) نقل فوري: تصدير مشفر (AES-GCM + كلمة مرور) كملف أو كود نصي أو QR، واستيراد يدمج بالأحدث.
   2) سحابة اختيارية: مشروع Supabase مجاني يملكه هو، تسجيل دخول بريد/كلمة مرور،
      صف واحد في جدول yawmi_sync محمي بـ RLS، دمج على مستوى العنصر بـ updatedAt + tombstones.
   البيانات تبقى محلية أولًا دائمًا؛ السحابة نسخة مزامنة فقط. */

export const COLLECTIONS=['docs','accounts','places','tasks','routine','shifts','countdowns','trips','cars','goals','vault'];
const META_KEY='yawmi-sync-meta';
const CONFIG_KEY='yawmi-sync-config';
const SESSION_KEY='yawmi-sync-session';

export const emptyMeta=()=>({stamps:{},tombstones:{},updatedAt:0});
export const loadMeta=()=>{try{return{...emptyMeta(),...JSON.parse(localStorage.getItem(META_KEY)||'{}')}}catch{return emptyMeta()}};
export const saveMeta=m=>{try{localStorage.setItem(META_KEY,JSON.stringify(m))}catch{}};
export const loadConfig=()=>{try{return JSON.parse(localStorage.getItem(CONFIG_KEY)||'null')}catch{return null}};
export const loadSession=()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{return null}};

/* ختم العناصر المتغيرة/المحذوفة عند كل تغيير محلي */
export function diffMeta(prev,next,meta){
  const now=Date.now();
  const stamps={...meta.stamps},tombstones={...meta.tombstones};
  let changed=false;
  for(const col of COLLECTIONS){
    const before=new Map((prev[col]||[]).map(x=>[x.id,JSON.stringify(x)]));
    const after=new Map((next[col]||[]).map(x=>[x.id,JSON.stringify(x)]));
    for(const[id,json]of after)if(before.get(id)!==json){stamps[`${col}:${id}`]=now;delete tombstones[`${col}:${id}`];changed=true}
    for(const id of before.keys())if(!after.has(id)){tombstones[`${col}:${id}`]=now;changed=true}
  }
  if(JSON.stringify(prev.cv||null)!==JSON.stringify(next.cv||null)){stamps.cv=now;changed=true}
  if((prev.scheduleImg||'')!==(next.scheduleImg||'')){stamps.scheduleImg=now;changed=true}
  const ps=prev.social||{},ns=next.social||{};
  for(const k of new Set([...Object.keys(ps),...Object.keys(ns)]))
    if((ps[k]||'')!==(ns[k]||'')){stamps[`social.${k}`]=now;changed=true}
  if(!changed)return meta;
  return{stamps,tombstones,updatedAt:now};
}

const stampOf=(meta,key,fallback=0)=>meta?.stamps?.[key]||fallback||0;

/* دمج نسختين: الأحدث يفوز على مستوى العنصر، والحذف (tombstone) يُحترم */
export function mergeData(local,remote,localMeta,remoteMeta,remoteFallback=0){
  const out={...local};
  const stamps={},tombstones={};
  for(const k of new Set([...Object.keys(localMeta?.stamps||{}),...Object.keys(remoteMeta?.stamps||{})]))
    stamps[k]=Math.max(localMeta?.stamps?.[k]||0,remoteMeta?.stamps?.[k]||0);
  for(const k of new Set([...Object.keys(localMeta?.tombstones||{}),...Object.keys(remoteMeta?.tombstones||{})]))
    tombstones[k]=Math.max(localMeta?.tombstones?.[k]||0,remoteMeta?.tombstones?.[k]||0);

  for(const col of COLLECTIONS){
    const byId=new Map();
    for(const item of local[col]||[])byId.set(item.id,{item,ts:stampOf(localMeta,`${col}:${item.id}`)});
    for(const item of remote[col]||[]){
      const ts=stampOf(remoteMeta,`${col}:${item.id}`,remoteFallback);
      const cur=byId.get(item.id);
      if(!cur||ts>cur.ts||(ts===cur.ts&&JSON.stringify(item).length>JSON.stringify(cur.item).length))
        byId.set(item.id,{item,ts});
    }
    out[col]=[...byId.entries()]
      .filter(([id,{ts}])=>!(tombstones[`${col}:${id}`]>ts))
      .map(([,{item}])=>item);
  }
  // CV: الأحدث، وعند التعادل الأكمل
  const lcv=stampOf(localMeta,'cv'),rcv=stampOf(remoteMeta,'cv',remoteFallback);
  if(remote.cv&&(rcv>lcv||(rcv===lcv&&!local.cv)))out.cv=remote.cv;
  // صورة الجدول
  if(remote.scheduleImg&&stampOf(remoteMeta,'scheduleImg',remoteFallback)>=stampOf(localMeta,'scheduleImg'))
    out.scheduleImg=remote.scheduleImg;
  // حسابات التواصل: حقلًا حقلًا، وغير الفارغ يفوز عند التعادل
  const social={...(local.social||{})};
  for(const[k,v]of Object.entries(remote.social||{})){
    const lts=stampOf(localMeta,`social.${k}`),rts=stampOf(remoteMeta,`social.${k}`,remoteFallback);
    if(rts>lts||(rts===lts&&v&&!social[k]))social[k]=v;
  }
  out.social=social;
  return{data:out,meta:{stamps,tombstones,updatedAt:Math.max(localMeta?.updatedAt||0,remoteMeta?.updatedAt||0,Date.now())}};
}

export const countItems=d=>COLLECTIONS.reduce((n,c)=>n+(d[c]?.length||0),0);

/* ===== تشفير التصدير: AES-GCM بمفتاح مشتق من كلمة مرورك (PBKDF2) ===== */
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveKey(pass,salt){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},base,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptPayload(payload,pass){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await deriveKey(pass,salt);
  // ضغط قبل التشفير إن توفر (يقلل حجم الكود/QR كثيرًا)
  let plain=new TextEncoder().encode(JSON.stringify(payload)),compressed=false;
  if(globalThis.CompressionStream){
    try{const cs=new CompressionStream('gzip');
      plain=new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(cs)).arrayBuffer());
      compressed=true}catch{}
  }
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain);
  // base64 على دفعات لتجنب تجاوز مكدس الوسائط مع الملفات الكبيرة
  const toB64=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode(...u8.subarray(i,i+32768));return btoa(s)};
  return{app:'yawmi',kind:'encrypted-backup',version:1,exportedAt:payload.exportedAt,compressed,
    salt:toB64(salt),iv:toB64(iv),data:toB64(new Uint8Array(ct))};
}
export async function decryptPayload(pkg,pass){
  if(pkg?.app!=='yawmi'||!pkg.data)throw new Error('هذا ليس ملف نسخة من «يومي»');
  const key=await deriveKey(pass,unb64(pkg.salt));
  let plain;
  try{plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(pkg.iv)},key,unb64(pkg.data))}
  catch{throw new Error('كلمة المرور غير صحيحة أو الملف تالف')}
  if(pkg.compressed&&globalThis.DecompressionStream){
    const ds=new DecompressionStream('gzip');
    plain=await new Response(new Blob([plain]).stream().pipeThrough(ds)).arrayBuffer();
  }
  return JSON.parse(new TextDecoder().decode(plain));
}

/* ===== Supabase REST (بدون مكتبات) ===== */
const sbHeaders=(cfg,token)=>({apikey:cfg.anonKey,'Content-Type':'application/json',
  ...(token?{Authorization:`Bearer ${token}`}:{})});
async function sbFetch(cfg,path,opts={}){
  const r=await fetch(cfg.url.replace(/\/$/,'')+path,opts);
  const text=await r.text();
  let json=null;try{json=JSON.parse(text)}catch{}
  if(!r.ok)throw new Error(json?.msg||json?.message||json?.error_description||json?.hint||`خطأ ${r.status}: ${text.slice(0,160)}`);
  return json;
}
export async function sbAuth(cfg,email,password,mode){
  const path=mode==='signup'?'/auth/v1/signup':'/auth/v1/token?grant_type=password';
  const j=await sbFetch(cfg,path,{method:'POST',headers:sbHeaders(cfg),
    body:JSON.stringify({email,password})});
  if(!j.access_token)throw new Error('تم إنشاء الحساب. أكّد بريدك من رسالة Supabase ثم سجّل الدخول.');
  const session={access_token:j.access_token,refresh_token:j.refresh_token,
    user_id:j.user?.id,expires_at:Date.now()+(j.expires_in||3600)*1000,email};
  localStorage.setItem(SESSION_KEY,JSON.stringify(session));
  return session;
}
async function sbSession(cfg){
  let s=loadSession();
  if(!s)throw new Error('سجّل الدخول أولًا');
  if(Date.now()>s.expires_at-60000&&s.refresh_token){
    const j=await sbFetch(cfg,'/auth/v1/token?grant_type=refresh_token',
      {method:'POST',headers:sbHeaders(cfg),body:JSON.stringify({refresh_token:s.refresh_token})});
    s={...s,access_token:j.access_token,refresh_token:j.refresh_token||s.refresh_token,
      user_id:j.user?.id||s.user_id,expires_at:Date.now()+(j.expires_in||3600)*1000};
    localStorage.setItem(SESSION_KEY,JSON.stringify(s));
  }
  return s;
}
export async function cloudPull(cfg){
  const s=await sbSession(cfg);
  const rows=await sbFetch(cfg,'/rest/v1/yawmi_sync?select=payload,updated_at',
    {headers:sbHeaders(cfg,s.access_token)});
  return rows?.[0]||null; // {payload:{data,meta}, updated_at} أو null
}
export async function cloudPush(cfg,data,meta){
  const s=await sbSession(cfg);
  await sbFetch(cfg,'/rest/v1/yawmi_sync',{method:'POST',
    headers:{...sbHeaders(cfg,s.access_token),Prefer:'resolution=merge-duplicates,return=minimal'},
    body:JSON.stringify({user_id:s.user_id,payload:{data,meta},updated_at:new Date().toISOString()})});
  return Date.now();
}

const SETUP_SQL=`create table if not exists public.yawmi_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.yawmi_sync enable row level security;
drop policy if exists "own row" on public.yawmi_sync;
create policy "own row" on public.yawmi_sync
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

const fmtWhen=ts=>ts?new Intl.DateTimeFormat('ar-SA-u-ca-gregory',
  {day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}).format(new Date(ts)):'—';

export function SyncSection({data,meta,applyMerged,notify,copy,syncStatus}){
  const[pass,setPass]=useState('');
  const[codeOut,setCodeOut]=useState('');
  const[codeIn,setCodeIn]=useState('');
  const[importPass,setImportPass]=useState('');
  const[busy,setBusy]=useState('');
  const qrRef=useRef(null);
  const[cfg,setCfg]=useState(()=>loadConfig()||{url:'',anonKey:''});
  const[email,setEmail]=useState(()=>loadSession()?.email||'');
  const[password,setPassword]=useState('');
  const[session,setSession]=useState(loadSession);
  const[lastSync,setLastSync]=useState(()=>+localStorage.getItem('yawmi-last-sync')||0);
  const[mode,setMode]=useState(null); // 'export' | 'import'

  const payload=()=>({data,meta,exportedAt:Date.now()});
  const requirePass=()=>{if(pass.length<4){notify('اختر كلمة مرور 4 أحرف فأكثر، وستحتاجها نفسها عند الاستيراد');return false}return true};

  const exportFile=async()=>{
    if(!requirePass())return;setBusy('أشفّر النسخة…');
    try{const pkg=await encryptPayload(payload(),pass);
      const blob=new Blob([JSON.stringify(pkg)],{type:'application/json'});
      const name=`yawmi-backup-${new Date().toISOString().slice(0,10)}.json`;
      const file=new File([blob],name,{type:'application/json'});
      if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:'نسخة يومي المشفرة'});
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
      localStorage.setItem('yawmi-last-backup',String(Date.now()));notify('تم إنشاء النسخة المشفرة');
    }catch(e){if(e.name!=='AbortError')notify(e.message||'تعذر التصدير')}
    setBusy('');
  };
  const exportCode=async()=>{
    if(!requirePass())return;setBusy('أجهّز الكود…');
    try{const pkg=await encryptPayload(payload(),pass);
      setCodeOut(btoa(JSON.stringify(pkg)));localStorage.setItem('yawmi-last-backup',String(Date.now()));notify('الكود جاهز: انسخه والصقه في الجهاز الثاني');
    }catch(e){notify(e.message||'تعذر تجهيز الكود')}
    setBusy('');
  };
  // QR محليًا فقط (لا يخرج الكود لأي خدمة) إن كان الحجم مناسبًا
  useEffect(()=>{
    if(!codeOut||codeOut.length>1400||!qrRef.current)return;
    let dead=false;
    const draw=()=>{if(dead||!window.qrcode||!qrRef.current)return;
      try{const qr=window.qrcode(0,'M');qr.addData(codeOut);qr.make();
        qrRef.current.innerHTML=qr.createSvgTag({cellSize:5,margin:12,scalable:true})}
      catch{qrRef.current.innerHTML=''}};
    if(window.qrcode)draw();
    else{const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
      s.onload=draw;document.head.appendChild(s)}
    return()=>{dead=true};
  },[codeOut]);

  const doImport=async pkg=>{
    if(importPass.length<4)return notify('أدخل كلمة مرور النسخة');
    setBusy('أفك التشفير وأدمج…');
    try{const remote=await decryptPayload(pkg,importPass);
      const merged=mergeData(data,remote.data,meta,remote.meta,remote.exportedAt||0);
      applyMerged(merged.data,merged.meta);
      notify(`تم الدمج: صار عندك ${countItems(merged.data)} عنصرًا في هذا الجهاز`);
      setCodeIn('');
    }catch(e){notify(e.message||'تعذر الاستيراد')}
    setBusy('');
  };
  const importFile=async file=>{
    if(!file)return;
    try{await doImport(JSON.parse(await file.text()))}
    catch{notify('تعذرت قراءة الملف')}
  };
  const importCode=async()=>{
    try{await doImport(JSON.parse(atob(codeIn.trim())))}
    catch{notify('الكود غير مكتمل، انسخه كاملًا من الجهاز الأول')}
  };

  const saveCfg=()=>{const c={url:cfg.url.trim(),anonKey:cfg.anonKey.trim()};
    if(!/^https:\/\/.+\.supabase\.co$/.test(c.url)||c.anonKey.length<20)
      return notify('الصق رابط المشروع ومفتاح anon كما هما من Supabase');
    localStorage.setItem(CONFIG_KEY,JSON.stringify(c));setCfg(c);notify('تم حفظ إعداد السحابة على هذا الجهاز');return c};
  const auth=async mode=>{
    const c=saveCfg();if(!c)return;
    if(!email||password.length<6)return notify('أدخل بريدك وكلمة مرور 6 أحرف فأكثر');
    setBusy(mode==='signup'?'أنشئ الحساب…':'أسجّل الدخول…');
    try{const s=await sbAuth(c,email.trim(),password,mode);setSession(s);setPassword('');
      notify('تم تسجيل الدخول. اضغط «مزامنة الآن»');
    }catch(e){notify(e.message)}
    setBusy('');
  };
  const syncNow=async()=>{
    const c=loadConfig();if(!c)return notify('احفظ إعداد السحابة أولًا');
    setBusy('أزامن…');
    try{
      const row=await cloudPull(c);
      let cur=data,curMeta=meta;
      if(row?.payload?.data){
        const merged=mergeData(data,row.payload.data,meta,row.payload.meta,
          Date.parse(row.updated_at)||0);
        cur=merged.data;curMeta=merged.meta;applyMerged(cur,curMeta);
      }
      await cloudPush(c,cur,curMeta);
      const now=Date.now();localStorage.setItem('yawmi-last-sync',String(now));setLastSync(now);
      notify(`تمت المزامنة: ${countItems(cur)} عنصرًا محدثًا في السحابة وجهازك`);
    }catch(e){notify('تعذرت المزامنة: '+e.message)}
    setBusy('');
  };
  const signOut=()=>{localStorage.removeItem(SESSION_KEY);setSession(null);notify('سجّلت الخروج من هذا الجهاز، وبياناتك المحلية باقية')};

  const step=(n,text)=><li><span className="sync-step-num">{n}</span><span>{text}</span></li>;

  return <section>
    <div className="sec-head"><h1>انقل بياناتي لجهاز ثاني</h1></div>
    <div className="card sync-hero">
      <div className="avatar"><RefreshCw/></div>
      <div className="grow"><b>من جوالك لكمبيوترك، أو العكس</b>
        <span>هذا الجهاز فيه الآن {countItems(data)} عنصرًا. اختر وش تبي تسوي، وأمشي معك خطوة خطوة.
        بياناتك مشفرة بكلمة سر تختارها، ولك وحدك.</span>
        {(syncStatus||lastSync>0)&&<span className="badge green">{syncStatus||`آخر مزامنة تلقائية: ${fmtWhen(lastSync)}`}</span>}
      </div>
    </div>

    <div className="sync-choice">
      <button className={'sync-big-btn'+(mode==='export'?' on':'')} onClick={()=>setMode('export')}>
        <Download size={30}/><b>أرسل من هذا الجهاز</b>
        <span>عندي بيانات هنا وأبي أوصلها لجهازي الثاني</span>
      </button>
      <button className={'sync-big-btn'+(mode==='import'?' on':'')} onClick={()=>setMode('import')}>
        <Upload size={30}/><b>أستقبل على هذا الجهاز</b>
        <span>أرسلت نسخة من جهازي الثاني وأبي أنزلها هنا</span>
      </button>
    </div>

    {mode==='export'&&<div className="card sync-wizard">
      <h2>الإرسال من هذا الجهاز</h2>
      <ol className="sync-wizard-steps">
        {step(1,'اختر كلمة سر للنسخة واحفظها. بتحتاجها نفسها في الجهاز الثاني، وبدونها ما تنفتح النسخة.')}
        {step(2,'اضغط «أرسل ملف النسخة» وشاركه لنفسك: AirDrop أو واتساب أو إيميل. أو انسخ كود النقل.')}
        {step(3,'افتح التطبيق في جهازك الثاني، واختر «أستقبل على هذا الجهاز»، وأدخل كلمة السر نفسها.')}
      </ol>
      <label className="field"><span>١) كلمة سر النسخة</span>
        <input type="password" dir="ltr" value={pass} onChange={e=>setPass(e.target.value)}
          placeholder="اختر كلمة سر" autoComplete="new-password"/></label>
      <div className="pc-actions">
        <button className="btn sync-action" disabled={!!busy} onClick={exportFile}>
          <Download size={18}/> ٢) أرسل ملف النسخة</button>
        <button className="btn sync-action alt" disabled={!!busy} onClick={exportCode}>
          <Copy size={18}/> أو أنشئ كود نقل للنسخ</button>
      </div>
      {busy&&<p className="social-note">{busy}</p>}
      {codeOut&&<>
        <label className="field"><span>كود النقل — انسخه كاملًا والصقه في الجهاز الثاني</span>
          <textarea className="cv-summary" dir="ltr" rows={4} readOnly value={codeOut}/></label>
        <div className="pc-actions">
          <button className="btn small" onClick={()=>copy(codeOut)}><Copy size={15}/> نسخ الكود</button>
          <button className="btn small" onClick={()=>navigator.share?navigator.share({text:codeOut}):copy(codeOut)}><Share2 size={15}/> مشاركة الكود</button>
        </div>
        {codeOut.length<=1400
          ?<div className="qr-box"><div ref={qrRef} className="sync-qr"/><span>أو امسح الرمز بكاميرا الجهاز الثاني ثم الصق النص في خانة الاستقبال</span></div>
          :<p className="social-note">بياناتك فيها صور وملفات، فهي أكبر من رمز QR واحد. استخدم ملف النسخة أو الكود.</p>}
      </>}
    </div>}

    {mode==='import'&&<div className="card sync-wizard">
      <h2>الاستقبال على هذا الجهاز</h2>
      <ol className="sync-wizard-steps">
        {step(1,'أدخل كلمة سر النسخة نفسها اللي اخترتها في الجهاز الأول.')}
        {step(2,'اختر ملف النسخة اللي وصلّك، أو الصق كود النقل.')}
        {step(3,'خلاص. بيانات الجهازين بتندمج، وما ينمسح شي عندك هنا: الأحدث يفوز.')}
      </ol>
      <label className="field"><span>١) كلمة سر النسخة</span>
        <input type="password" dir="ltr" value={importPass} onChange={e=>setImportPass(e.target.value)}
          placeholder="كلمة السر نفسها" autoComplete="current-password"/></label>
      <div className="field"><span>٢) ملف النسخة أو الكود</span>
        <label className="btn sync-action file-btn"><Upload size={18}/> اختر ملف النسخة
          <input type="file" accept=".json,application/json" hidden
            onChange={e=>{importFile(e.target.files[0]);e.target.value=''}}/></label>
      </div>
      <label className="field"><span>أو الصق كود النقل هنا</span>
        <textarea className="cv-summary" dir="ltr" rows={4} value={codeIn}
          onChange={e=>setCodeIn(e.target.value)} placeholder="الصق الكود هنا"/></label>
      <button className="btn sync-action" disabled={!!busy||!codeIn.trim()} onClick={importCode}>
        <Check size={18}/> استقبل الكود وادمجه</button>
      {busy&&<p className="social-note">{busy}</p>}
    </div>}

    <details className="card sync-advanced">
      <summary>مزامنة تلقائية (متقدم) — اختياري، إعداد مرة واحدة</summary>
      <p className="social-note">لو تبي بياناتك تنعكس تلقائيًا بين أجهزتك بدون إرسال ملفات كل مرة:
      مشروع Supabase مجاني بحسابك أنت، وبياناتك في جدول واحد لا يراه إلا حسابك.
      بعد الإعداد، المزامنة تلقائية عند فتح التطبيق وبعد كل تعديل.</p>
      <ol className="sync-steps">
        <li>ادخل <a href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com</a> وأنشئ حسابًا ومشروعًا مجانيًا جديدًا.</li>
        <li>من المشروع: <b>SQL Editor</b> ← الصق الكود التالي وشغّله مرة واحدة:
          <textarea className="cv-summary" dir="ltr" rows={7} readOnly value={SETUP_SQL}/>
          <button className="btn small" onClick={()=>copy(SETUP_SQL)}><Copy size={15}/> نسخ كود الإعداد</button></li>
        <li>من <b>Project Settings ← API</b> انسخ <b>Project URL</b> ومفتاح <b>anon public</b> والصقهما هنا.</li>
        <li>أنشئ حسابك بالبريد وكلمة المرور هنا أول مرة، ثم سجّل الدخول بنفسهما في كل جهاز واضغط «مزامنة الآن».</li>
      </ol>
      <label className="field"><span>Project URL</span>
        <input dir="ltr" value={cfg.url} onChange={e=>setCfg({...cfg,url:e.target.value})}
          placeholder="https://xxxx.supabase.co"/></label>
      <label className="field"><span>anon public key</span>
        <input dir="ltr" value={cfg.anonKey} onChange={e=>setCfg({...cfg,anonKey:e.target.value})}
          placeholder="eyJ…"/></label>
      <label className="field"><span>بريدك</span>
        <input dir="ltr" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label className="field"><span>كلمة المرور</span>
        <input dir="ltr" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/></label>
      {session
        ?<><p className="social-note">مسجّل الدخول: <b dir="ltr">{session.email}</b>{lastSync>0?` · آخر مزامنة ${fmtWhen(lastSync)}`:''}</p>
          <div className="pc-actions">
            <button className="btn" disabled={!!busy} onClick={syncNow}><CloudSun size={17}/> مزامنة الآن</button>
            <button className="btn" onClick={signOut}><Trash2 size={17}/> تسجيل الخروج</button>
          </div></>
        :<div className="pc-actions">
            <button className="btn" disabled={!!busy} onClick={()=>auth('signin')}><Check size={17}/> تسجيل الدخول</button>
            <button className="btn" disabled={!!busy} onClick={()=>auth('signup')}>إنشاء حساب أول مرة</button>
          </div>}
      {busy&&<p className="social-note">{busy}</p>}
      <p className="social-note"><Lock size={14}/> ملاحظة أمان: مفتاح anon وحده لا يفتح بياناتك؛ الوصول مربوط بتسجيل دخولك وبسياسة RLS على جدولك.
      الصور والملفات تُزامن ضمن البيانات نفسها، فكلما كبرت مكتبتك طالت المزامنة.</p>
    </details>
  </section>;
}
