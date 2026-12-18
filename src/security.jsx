import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Lock,Check,X,Archive,RefreshCw,Sparkles} from './icons.jsx';
import {Section} from './sections.jsx';

/* قفل التطبيق: رمز PIN يُحفظ كبصمة PBKDF2 فقط (لا يُحفظ الرمز نفسه).
   مهم: هذا قفل واجهة يمنع الفضول، وليس تشفيرًا للبيانات المخزنة في المتصفح. */
const CFG='yawmi-lock', FAIL='yawmi-lock-fail', HIDDEN='yawmi-hidden-at';
const ITER=150000;
const b64=u8=>btoa(String.fromCharCode(...u8));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pin,salt){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITER},key,256));
}
export const readLock=()=>{try{return JSON.parse(localStorage.getItem(CFG)||'null')}catch{return null}};
export async function setPin(pin,{timeout=60}={}){
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const hash=await derive(pin,salt);
  localStorage.setItem(CFG,JSON.stringify({salt:b64(salt),hash:b64(hash),len:pin.length,timeout}));
  localStorage.removeItem(FAIL);
}
export const setTimeoutSec=timeout=>{const c=readLock();if(c)localStorage.setItem(CFG,JSON.stringify({...c,timeout}))};
export const removePin=()=>{localStorage.removeItem(CFG);localStorage.removeItem(FAIL)};
export async function checkPin(pin){
  const c=readLock();if(!c)return true;
  const h=await derive(pin,unb64(c.salt));const want=unb64(c.hash);
  let diff=h.length^want.length;for(let i=0;i<h.length;i++)diff|=h[i]^want[i];
  return diff===0;
}
const failState=()=>{try{return JSON.parse(localStorage.getItem(FAIL)||'{"n":0,"until":0}')}catch{return{n:0,until:0}}};

/* إدارة القفل التلقائي عند الإخفاء / العودة */
export function useAppLock(){
  const[locked,setLocked]=useState(()=>!!readLock());
  useEffect(()=>{
    const onVis=()=>{
      const c=readLock();if(!c)return;
      if(document.visibilityState==='hidden'){sessionStorage.setItem(HIDDEN,String(Date.now()))}
      else{const at=+sessionStorage.getItem(HIDDEN)||0;
        if(at&&Date.now()-at>=(c.timeout??60)*1000)setLocked(true)}
    };
    document.addEventListener('visibilitychange',onVis);
    return()=>document.removeEventListener('visibilitychange',onVis);
  },[]);
  return{locked,lock:()=>readLock()&&setLocked(true),unlock:()=>setLocked(false)};
}

const AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
export function LockScreen({onUnlock}){
  const cfg=readLock();const len=cfg?.len||4;
  const[pin,setPinV]=useState('');
  const[bad,setBad]=useState(false);
  const[wait,setWait]=useState(()=>Math.max(0,Math.ceil((failState().until-Date.now())/1000)));
  const busy=useRef(false);
  useEffect(()=>{if(wait<=0)return;const t=setInterval(()=>setWait(Math.max(0,Math.ceil((failState().until-Date.now())/1000))),500);return()=>clearInterval(t)},[wait>0]);
  const press=useCallback(d=>{if(wait>0||busy.current)return;setBad(false);setPinV(p=>p.length<len?p+d:p)},[wait,len]);
  const back=useCallback(()=>setPinV(p=>p.slice(0,-1)),[]);
  useEffect(()=>{
    const k=e=>{if(/^[0-9]$/.test(e.key))press(e.key);else if(e.key==='Backspace')back()};
    window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k);
  },[press,back]);
  useEffect(()=>{
    if(pin.length!==len)return;
    busy.current=true;
    checkPin(pin).then(ok=>{
      if(ok){localStorage.removeItem(FAIL);onUnlock()}
      else{const f=failState();const n=f.n+1;
        const until=n>=5?Date.now()+Math.min(900,30*2**(n-5))*1000:0;
        localStorage.setItem(FAIL,JSON.stringify({n,until}));
        setBad(true);setPinV('');setWait(Math.ceil((until-Date.now())/1000));
        navigator.vibrate?.(120)}
      busy.current=false;
    });
  },[pin]);
  return <div className="lockscreen" role="dialog" aria-modal="true" aria-label="التطبيق مقفل">
    <div className="lock-card">
      <div className="hero-mono lock-mono" aria-hidden="true">س</div>
      <h1>يومي مقفل</h1>
      <p className={'lock-msg'+(bad?' bad':'')} role="status">{wait>0?`محاولات كثيرة. انتظر ${wait} ثانية`:bad?'الرمز غير صحيح، حاول مرة ثانية':'أدخل رمز الدخول'}</p>
      <div className={'lock-dots'+(bad?' shake':'')} dir="ltr" aria-hidden="true">
        {Array.from({length:len}).map((_,i)=><i key={i} className={i<pin.length?'on':''}/>)}
      </div>
      <div className="lock-pad" dir="ltr">
        {[1,2,3,4,5,6,7,8,9].map(n=><button key={n} onClick={()=>press(String(n))} aria-label={String(n)} disabled={wait>0}>{AR[n]}<small>{n}</small></button>)}
        <span/>
        <button onClick={()=>press('0')} aria-label="0" disabled={wait>0}>{AR[0]}<small>0</small></button>
        <button className="lock-back" onClick={back} aria-label="حذف رقم"><X size={22}/></button>
      </div>
    </div>
  </div>;
}

/* قسم الأمان والتخزين */
function PinForm({title,onDone,onCancel,len:lenInit=4}){
  const[len,setLen]=useState(lenInit);
  const[a,setA]=useState('');const[b,setB]=useState('');const[err,setErr]=useState('');
  const ok=new RegExp(`^\\d{${len}}$`);
  const submit=async()=>{
    if(!ok.test(a))return setErr(`الرمز لازم يكون ${len} أرقام`);
    if(a!==b)return setErr('الرمزان غير متطابقين');
    await onDone(a);
  };
  return <div className="pin-form">
    <b>{title}</b>
    <div className="seg" role="group" aria-label="طول الرمز">
      {[4,6].map(n=><button key={n} className={len===n?'on':''} onClick={()=>{setLen(n);setA('');setB('')}}>{n} أرقام</button>)}
    </div>
    <label className="field"><span>الرمز الجديد</span>
      <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={len} dir="ltr" value={a} onChange={e=>{setA(e.target.value.replace(/\D/g,''));setErr('')}}/></label>
    <label className="field"><span>أعد كتابة الرمز</span>
      <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={len} dir="ltr" value={b} onChange={e=>{setB(e.target.value.replace(/\D/g,''));setErr('')}}/></label>
    {err&&<p className="place-warn" role="alert">{err}</p>}
    <div className="pc-actions"><button className="btn" onClick={submit}><Check size={17}/> حفظ</button>
      <button className="btn ghosty" onClick={onCancel}>إلغاء</button></div>
  </div>;
}
const fmtMB=b=>(b/1048576).toLocaleString('ar-SA',{maximumFractionDigits:1});
export function SecuritySection({data,notify,lock,setTab}){
  const[cfg,setCfg]=useState(readLock);
  const[mode,setMode]=useState(null); // 'set' | 'change' | 'remove'
  const[cur,setCur]=useState('');
  const[persisted,setPersisted]=useState(null);
  const refresh=()=>setCfg(readLock());
  useEffect(()=>{navigator.storage?.persisted?.().then(setPersisted).catch(()=>{})},[]);
  const used=new Blob([localStorage.getItem('yawmi-v1')||'']).size;
  const quota=5*1048576; // تقدير شائع لـ localStorage
  const pct=Math.min(100,Math.round(used/quota*100));
  const lastBackup=+localStorage.getItem('yawmi-last-backup')||0;
  const verifyThen=async fn=>{
    if(!await checkPin(cur)){notify('الرمز الحالي غير صحيح');return}
    setCur('');await fn();
  };
  return <Section title="الأمان والتخزين">
    <section className="card sec-lock">
      <div className="sync-hero"><div className="avatar"><Lock/></div>
        <div><b>قفل التطبيق</b>
          <span>{cfg?`مفعّل · رمز من ${cfg.len} أرقام`:'غير مفعّل. التطبيق فيه هوياتك وآيباناتك، فالأفضل تقفله.'}</span>
          <span className={'badge '+(cfg?'green':'amber')}>{cfg?'محمي':'مفتوح لأي أحد يمسك جهازك'}</span></div></div>

      {!cfg&&mode!=='set'&&<button className="btn big" onClick={()=>setMode('set')}>تفعيل رمز القفل</button>}
      {!cfg&&mode==='set'&&<PinForm title="اختر رمز الدخول" onCancel={()=>setMode(null)}
        onDone={async pin=>{await setPin(pin);refresh();setMode(null);notify('تم تفعيل القفل')}}/>}

      {cfg&&!mode&&<>
        <label className="field"><span>القفل التلقائي بعد مغادرة التطبيق</span>
          <select value={cfg.timeout??60} onChange={e=>{setTimeoutSec(+e.target.value);refresh();notify('تم الحفظ')}}>
            <option value={0}>فورًا</option><option value={30}>بعد 30 ثانية</option><option value={60}>بعد دقيقة</option>
            <option value={300}>بعد 5 دقائق</option><option value={900}>بعد 15 دقيقة</option></select></label>
        <div className="pc-actions">
          <button className="btn" onClick={lock}><Lock size={17}/> اقفل الآن</button>
          <button className="btn ghosty" onClick={()=>setMode('change')}>تغيير الرمز</button>
          <button className="btn ghosty danger" onClick={()=>setMode('remove')}>إلغاء القفل</button>
        </div></>}

      {cfg&&(mode==='change'||mode==='remove')&&<div className="pin-form">
        <label className="field"><span>أدخل الرمز الحالي</span>
          <input type="password" inputMode="numeric" maxLength={cfg.len} dir="ltr" autoComplete="current-password" value={cur} onChange={e=>setCur(e.target.value.replace(/\D/g,''))}/></label>
        {mode==='remove'?<div className="pc-actions">
          <button className="btn danger-fill" onClick={()=>verifyThen(async()=>{removePin();refresh();setMode(null);notify('تم إلغاء القفل')})}>تأكيد إلغاء القفل</button>
          <button className="btn ghosty" onClick={()=>{setMode(null);setCur('')}}>رجوع</button></div>
        :<ChangeStep cur={cur} cfg={cfg} verify={async()=>await checkPin(cur)} notify={notify}
           onDone={()=>{refresh();setMode(null);setCur('')}} onCancel={()=>{setMode(null);setCur('')}}/>}
      </div>}
      <p className="social-note">القفل يمنع من يمسك جهازك من فتح التطبيق، لكنه ليس تشفيرًا للبيانات. للحماية الكاملة استخدم قفل شاشة الجوال، والنسخة الاحتياطية المشفرة من قسم «نقل البيانات».</p>
    </section>

    <section className="card">
      <h2><Archive size={19}/> التخزين على هذا الجهاز</h2>
      <div className="meter" role="img" aria-label={`المستخدم ${pct}% من المساحة التقديرية`}><div style={{width:pct+'%'}} className={pct>80?'hot':''}/></div>
      <p className="social-note" style={{margin:'8px 2px'}}>تستخدم بياناتك نحو {fmtMB(used)} ميغابايت من ~{fmtMB(quota)} ميغابايت (تقدير؛ تختلف المساحة حسب المتصفح). الصور الكبيرة هي أكثر ما يملأها.</p>
      <div className="pc-actions">
        {persisted===false&&navigator.storage?.persist&&<button className="btn" onClick={async()=>{const r=await navigator.storage.persist();setPersisted(r);notify(r?'سيحمي المتصفح بياناتك من المسح التلقائي':'المتصفح رفض الطلب، ثبّت التطبيق على الشاشة الرئيسية ثم جرّب')}}><Sparkles size={17}/> اطلب حماية من المسح التلقائي</button>}
        {persisted&&<span className="badge green">التخزين محمي من المسح التلقائي</span>}
      </div>
    </section>

    <section className="card">
      <h2><RefreshCw size={19}/> النسخ الاحتياطي</h2>
      <p className="social-note" style={{margin:'0 2px 12px'}}>{lastBackup?`آخر نسخة مشفرة: ${new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'}).format(lastBackup)}`:'ما أخذت أي نسخة احتياطية بعد. لو انمسحت بيانات المتصفح تضيع كل بياناتك.'}</p>
      <button className="btn" onClick={()=>setTab('sync')}>اذهب لقسم النسخ والنقل</button>
    </section>
  </Section>;
}
function ChangeStep({verify,onDone,onCancel,notify,cfg}){
  const[stage,setStage]=useState(0);
  const[bad,setBad]=useState(false);
  if(stage===0)return <div className="pc-actions">
    <button className="btn" onClick={async()=>{if(await verify())setStage(1);else{setBad(true);notify('الرمز الحالي غير صحيح')}}}>متابعة</button>
    <button className="btn ghosty" onClick={onCancel}>رجوع</button>{bad&&<span className="badge red">غير صحيح</span>}</div>;
  return <PinForm title="اختر الرمز الجديد" len={cfg.len} onCancel={onCancel}
    onDone={async pin=>{await setPin(pin,{timeout:cfg.timeout??60});notify('تم تغيير الرمز');onDone()}}/>;
}
