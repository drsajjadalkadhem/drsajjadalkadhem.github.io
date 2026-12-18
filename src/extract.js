/* استخراج الأماكن والوثائق والحسابات — منطق نقي قابل للاختبار.
   قاعدة صارمة: كود الرابط المختصر ليس اسم مكان أبدًا، ولا تُعبأ بيانات مشكوك فيها. */

export const normDigits = t => (t || '')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

const safeDecode = s => { try { return decodeURIComponent(s) } catch { return s || '' } };

export const cleanName = s => safeDecode(s || '')
  .replace(/\+/g, ' ').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/\s*[|·•-]\s*(Google Maps|خرائط Google|Tripadvisor|Instagram|Apple Maps|خرائط Apple).*$/i, '')
  .replace(/^(Google Maps|خرائط Google)\s*[-|]\s*/i, '').trim();

/* كود مختصر مثل J5WykZcT3GoDd9zeA: بلا مسافات، خليط حروف كبيرة/صغيرة/أرقام */
export function looksLikeCode(s) {
  const v = (s || '').trim();
  if (!v || /\s/.test(v) || /[\u0600-\u06FF]/.test(v)) return false;
  if (/^[A-Za-z0-9]{6,40}$/.test(v) &&
      ((/[a-z]/.test(v) && /[A-Z]/.test(v)) || (/[A-Za-z]/.test(v) && /\d/.test(v)))) return true;
  if (/^[A-Za-z0-9_-]{16,}$/.test(v)) return true;
  return false;
}
const usableName = s => {
  const v = cleanName(s);
  if (!v || looksLikeCode(v)) return '';
  if (/^(google maps|maps|place|search|home|index)$/i.test(v)) return '';
  if (/dynamic link not found|page not found|not found|sign in|access denied|forbidden|just a moment|attention required|redirecting|before you continue|404|403|error/i.test(v)) return '';
  if (!/[\u0600-\u06FFA-Za-z]{2,}/.test(v)) return '';
  return v;
};

export const catGuess = s => {
  s = (s || '').toLowerCase();
  if (/مطعم|مطاعم|restaurant|kitchen|grill|burger|pizza|sushi|steak|shawarma|مأكولات|شاورما|برجر|بيتزا|مشويات|مندي|كبسة/.test(s)) return 'مطعم';
  if (/كافيه|مقهى|قهوة|coffee|cafe|café|bakery|مخبز|حلويات|dessert|roastery|محمصة/.test(s)) return 'قهوة';
  if (/فندق|hotel|resort|منتجع|شقق فندقية|suites|inn\b|hostel/.test(s)) return 'إقامة';
  if (/مول|mall|سوق|market|store|متجر|shopping|plaza/.test(s)) return 'تسوق';
  if (/حديقة|park|شاطئ|beach|جبل|mountain|بحيرة|lake|وادي|كورنيش|ممشى|طبيعة/.test(s)) return 'طبيعة';
  if (/متحف|museum|سينما|cinema|ملاهي|ترفيه|aquarium|حديقة حيوان|zoo|مسرح/.test(s)) return 'ترفيه';
  return 'أخرى';
};

const COUNTRIES = {
  'saudi arabia': 'السعودية', 'المملكة العربية السعودية': 'السعودية', 'السعودية': 'السعودية',
  'united arab emirates': 'الإمارات', 'uae': 'الإمارات', 'الإمارات': 'الإمارات',
  'qatar': 'قطر', 'قطر': 'قطر', 'kuwait': 'الكويت', 'الكويت': 'الكويت',
  'bahrain': 'البحرين', 'البحرين': 'البحرين', 'oman': 'عُمان', 'عمان': 'عُمان',
  'egypt': 'مصر', 'مصر': 'مصر', 'jordan': 'الأردن', 'الأردن': 'الأردن',
  'turkey': 'تركيا', 'türkiye': 'تركيا', 'تركيا': 'تركيا',
  'united kingdom': 'المملكة المتحدة', 'uk': 'المملكة المتحدة',
  'united states': 'أمريكا', 'usa': 'أمريكا', 'france': 'فرنسا', 'فرنسا': 'فرنسا',
  'mauritius': 'موريشيوس', 'موريشيوس': 'موريشيوس', 'maldives': 'المالديف',
  'indonesia': 'إندونيسيا', 'malaysia': 'ماليزيا', 'thailand': 'تايلند',
  'morocco': 'المغرب', 'المغرب': 'المغرب', 'lebanon': 'لبنان', 'لبنان': 'لبنان',
};
const SAUDI_CITIES = {
  madinah: 'المدينة المنورة', 'al madinah': 'المدينة المنورة', medina: 'المدينة المنورة',
  riyadh: 'الرياض', jeddah: 'جدة', makkah: 'مكة المكرمة', mecca: 'مكة المكرمة',
  dammam: 'الدمام', khobar: 'الخبر', 'al khobar': 'الخبر', dhahran: 'الظهران',
  'al ahsa': 'الأحساء', 'al-ahsa': 'الأحساء', hofuf: 'الهفوف', 'al hofuf': 'الهفوف',
  taif: 'الطائف', abha: 'أبها', tabuk: 'تبوك', 'khamis mushait': 'خميس مشيط',
  jubail: 'الجبيل', 'al jubail': 'الجبيل', yanbu: 'ينبع', hail: 'حائل',
  qassim: 'القصيم', buraidah: 'بريدة', najran: 'نجران', jizan: 'جازان',
};
const stripPostcode = s => cleanName(s).replace(/\b\d{4,6}(?:-\d{4})?\b/g, '').replace(/\s+/g, ' ').trim();

/* عنوان Google بصيغة: الاسم، شارع، حي، مدينة رمز بريدي [, دولة] */
const STREET_RE = /(^|\s)(طريق|شارع|street|st\.?|road|rd\.?|highway|hwy|avenue|ave\.?)(\s|$)/i;
const DISTRICT_RE = /(^|\s)(حي|district|dist\.?)\s+(.+)$/i;
export const postcodeOf = s => ((s || '').match(/(?<!\d)\d{5}(?!\d)/) || [])[0] || '';
export function parseAddressParts(parts) {
  const p = (parts || []).map(x => cleanName(x)).filter(Boolean);
  const out = { name: '', area: '', city: '', country: '', postcode: '' };
  if (!p.length) return out;
  out.name = usableName(p[0]);
  const rest = p.slice(1);
  out.postcode = postcodeOf(rest.join(' '));
  if (!rest.length) return out;
  const lastKey = stripPostcode(rest[rest.length - 1]).toLowerCase();
  if (COUNTRIES[lastKey]) { out.country = COUNTRIES[lastKey]; rest.pop() }
  // «طريق ... حي ...» في جزء واحد ليست مدينة: نستخرج الحي منها ونتركها بدون مدينة
  const isStreetOrDistrict = x => STREET_RE.test(x) || DISTRICT_RE.test(x);
  if (rest.length) {
    const cityRaw = stripPostcode(rest[rest.length - 1]);
    const cityKey = cityRaw.toLowerCase();
    if (SAUDI_CITIES[cityKey] || (!isStreetOrDistrict(cityRaw) && cityRaw.split(' ').length <= 3)) {
      out.city = SAUDI_CITIES[cityKey] || cityRaw;
      if (SAUDI_CITIES[cityKey] && !out.country) out.country = 'السعودية';
      rest.pop();
    }
  }
  for (let i = rest.length - 1; i >= 0; i--) {
    const m = stripPostcode(rest[i]).match(DISTRICT_RE);
    if (m) { out.area = m[3].trim(); break }
  }
  if (!out.area && rest.length) {
    const areaRaw = stripPostcode(rest[rest.length - 1]);
    if (areaRaw && !/^\d+$/.test(areaRaw) && !STREET_RE.test(areaRaw) && areaRaw.length <= 60) out.area = areaRaw;
  }
  return out;
}

/* فك أغلفة Google consent / url?q= والترميز المضاعف */
export function unwrapUrl(raw) {
  let cur = (raw || '').trim();
  for (let i = 0; i < 5; i++) {
    let u;
    try { u = new URL(cur) } catch {
      const dec = safeDecode(cur);
      if (dec === cur) break;
      cur = dec; continue;
    }
    const inner = u.searchParams.get('continue') || u.searchParams.get('url') ||
      u.searchParams.get('u') || u.searchParams.get('redirect') || '';
    if (inner && /^https?:/i.test(safeDecode(inner))) { cur = safeDecode(inner); continue; }
    if (/%25[0-9A-Fa-f]{2}/.test(cur)) { cur = safeDecode(cur); continue; }
    break;
  }
  return cur;
}

const SHORT_HOSTS = /(^|\.)(maps\.app\.goo\.gl|goo\.gl|g\.co|bit\.ly|t\.co|tinyurl\.com|rb\.gy|shorturl\.at|maps\.apple\.com)$/i;
export const isShortLink = raw => {
  try { const u = new URL(raw); return SHORT_HOSTS.test(u.hostname) && u.pathname.length > 1 }
  catch { return false }
};

export function parsePlaceUrl(rawInput) {
  const raw = unwrapUrl(rawInput);
  let u;
  try { u = new URL(raw) } catch { return null }
  const out = { maps: (rawInput || '').trim(), name: '', query: '', area: '', city: '', country: '', lat: null, lon: null };
  const path = safeDecode(u.pathname);
  let m;
  if ((m = path.match(/\/maps\/place\/([^/@]+)/))) out.name = usableName(m[1]);
  if ((m = path.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))) { out.lat = +m[1]; out.lon = +m[2] }
  if ((m = raw.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))) { out.lat = +m[1]; out.lon = +m[2] }

  const q = u.searchParams.get('q') || u.searchParams.get('query') ||
    u.searchParams.get('destination') || u.searchParams.get('daddr') ||
    u.searchParams.get('address') || '';
  if (q) {
    const cm = q.trim().match(/^(-?\d+\.\d+),\s*(-?\d+\.\d+)$/);
    if (cm) { out.lat = +cm[1]; out.lon = +cm[2] }
    else if (q.includes(',')) {
      const addr = parseAddressParts(q.split(','));
      out.name = out.name || addr.name;
      out.area = addr.area; out.city = addr.city; out.country = addr.country; out.postcode = addr.postcode;
      out.query = out.name;
    } else out.query = usableName(q);
  }
  if ((m = path.match(/\/maps\/search\/([^/@]+)/))) out.query = out.query || usableName(m[1]);

  if (u.hostname.includes('apple.com')) {
    out.query = out.query || usableName(u.searchParams.get('q') || '');
    const ll = u.searchParams.get('ll') || u.searchParams.get('coordinate') || u.searchParams.get('center') || '';
    const cm = ll.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (cm) { out.lat = +cm[1]; out.lon = +cm[2] }
  }
  if (u.hostname.includes('tripadvisor')) {
    const seg = path.split('/').filter(Boolean).pop() || '';
    out.name = usableName(seg.replace(/\.html$/, '')
      .replace(/^(Restaurant_Review|Hotel_Review|Attraction_Review|Review)-.*?-Reviews-/, ''));
  }
  if (u.hostname.includes('instagram')) {
    const seg = path.split('/').filter(Boolean);
    if (seg[0] === 'explore' && seg[1] === 'locations') out.name = usableName(seg[3] || '');
    else if (seg[0] && !['p', 'reel', 'reels', 'stories', 'explore'].includes(seg[0])) out.name = usableName(seg[0]);
  }
  if (!out.name && !out.query && out.lat == null && !isShortLink(raw)) {
    const seg = path.split('/').filter(Boolean).pop() || '';
    // مقطع أخير وصفي فقط (فيه شرطات/عربي) — أبدًا كود أو رقم تعريفي
    if (seg.length > 3 && (/[-_]/.test(seg) || /[\u0600-\u06FF]/.test(safeDecode(seg))) &&
        !/^(maps|place|search|index\.html?)$/i.test(seg))
      out.name = usableName(seg.replace(/\.(html?|php)$/i, ''));
  }
  out.name = usableName(out.name) || usableName(out.query);
  out.query = out.query || out.name;
  return out;
}

/* استخراج رابط/بيانات مكان من نص حر (صفحة بروكسي أو قارئ) */
export function parsePlaceText(text) {
  const t = text || '';
  const urls = t.match(/https?:\/\/[^\s"'<>\\]+/g) || [];
  for (const cand of urls) {
    const cleaned = cand.replace(/\\u003d/g, '=').replace(/\\u0026/g, '&').replace(/[),.]+$/, '');
    const p = parsePlaceUrl(cleaned);
    if (p && (p.name || p.lat != null)) return p;
    const dec = safeDecode(cleaned);
    if (dec !== cleaned) { const p2 = parsePlaceUrl(dec); if (p2 && (p2.name || p2.lat != null)) return p2 }
  }
  const title = (t.match(/^Title:\s*(.+)$/m) || t.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || '';
  const cm = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  const name = usableName(title.replace(/\s*[-|]\s*Google Maps.*$/i, ''));
  if (name || cm) return { name, query: name, area: '', city: '', country: '',
    lat: cm ? +cm[1] : null, lon: cm ? +cm[2] : null, maps: '' };
  return null;
}

async function fetchWithTimeout(fetchImpl, url, ms = 8000, opts = {}) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
  try { return await fetchImpl(url, { ...opts, signal: ctrl?.signal }) }
  finally { if (timer) clearTimeout(timer) }
}
const useful = p => !!(p && (usableName(p.name) || p.lat != null));

/* تتبع رابط مختصر عبر عدة طرق بالتوازي؛ أول نتيجة مفيدة تفوز */
export async function resolveShortLink(url, fetchImpl = fetch) {
  const attempts = [
    async () => { // خدمة فك اختصار تعمل من المتصفح (CORS مفتوح)
      const r = await fetchWithTimeout(fetchImpl, 'https://unshorten.me/json/' + url, 9000);
      const j = await r.json();
      if (!j?.resolved_url) return null;
      return parsePlaceUrl(j.resolved_url) || parsePlaceText(j.resolved_url);
    },
    async () => { // تتبع مباشر إن سمح CORS
      const r = await fetchWithTimeout(fetchImpl, url, 7000, { redirect: 'follow' });
      if (r.url && r.url !== url) { const p = parsePlaceUrl(r.url); if (useful(p)) return p }
      return parsePlaceText(await r.text());
    },
    async () => {
      const r = await fetchWithTimeout(fetchImpl,
        'https://api.allorigins.win/get?url=' + encodeURIComponent(url), 9000);
      const j = await r.json();
      const finalUrl = j?.status?.url || '';
      const p = finalUrl ? parsePlaceUrl(finalUrl) : null;
      return useful(p) ? p : parsePlaceText(j?.contents || '');
    },
    async () => {
      const r = await fetchWithTimeout(fetchImpl,
        'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(url), 9000);
      if (r.url && !r.url.includes('codetabs')) { const p = parsePlaceUrl(r.url); if (useful(p)) return p }
      return parsePlaceText(await r.text());
    },
    async () => {
      const r = await fetchWithTimeout(fetchImpl, 'https://r.jina.ai/' + url, 9000);
      return parsePlaceText(await r.text());
    },
  ];
  const results = await Promise.allSettled(attempts.map(fn => fn()));
  // فضّل النتيجة الأكمل (اسم + مدينة/دولة أو إحداثيات)
  const scored = results.filter(r => r.status === 'fulfilled' && useful(r.value))
    .map(r => ({ p: r.value, score: (r.value.name ? 2 : 0) + (r.value.city ? 2 : 0) +
      (r.value.country ? 1 : 0) + (r.value.lat != null ? 2 : 0) + (r.value.area ? 1 : 0) }))
    .sort((a, b) => b.score - a.score);
  return scored[0]?.p || null;
}

/* Nominatim يسمح بطلب واحد في الثانية: نرتّب الطلبات في طابور، نحفظ النتائج، ونعيد المحاولة عند 429 */
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nomChain = Promise.resolve(), nomLast = 0;
const nomCache = new Map();
async function nominatim(fetchImpl, path) {
  const real = fetchImpl === globalThis.fetch;
  if (nomCache.has(path)) return nomCache.get(path);
  const run = async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (real) { const wait = nomLast + 1100 - Date.now(); if (wait > 0) await sleep(wait); nomLast = Date.now() }
      const r = await fetchWithTimeout(fetchImpl, 'https://nominatim.openstreetmap.org/' + path, 9000,
        { headers: { Accept: 'application/json' } });
      if (r.status === 429 || r.status === 503) { if (real) await sleep(1800 * (attempt + 1)); continue }
      if (!r.ok) throw new Error('nominatim ' + r.status);
      return r.json();
    }
    throw new Error('nominatim busy');
  };
  const p = nomChain.then(run, run);
  nomChain = p.catch(() => {});
  nomCache.set(path, p);
  p.catch(() => nomCache.delete(path));
  return p;
}
/* بديل عند تعذر Nominatim: خدمة عكسية مجانية تدعم المتصفح (بدون مفتاح) */
export async function reverseFallback(lat, lon, fetchImpl = fetch) {
  const r = await fetchWithTimeout(fetchImpl,
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ar`, 8000);
  if (!r.ok) throw new Error('bdc ' + r.status);
  const j = await r.json();
  return { country: j.countryName || '', city: j.city || j.locality || j.principalSubdivision || '',
    area: j.locality && j.locality !== (j.city || '') ? j.locality : '', name: '', type: '', cls: '' };
}
const addrOf = a => ({
  country: a?.country || '',
  city: a?.city || a?.town || a?.village || a?.municipality || a?.county || a?.state || '',
  area: a?.suburb || a?.neighbourhood || a?.city_district || a?.quarter || '',
});
export async function reverseGeo(lat, lon, fetchImpl = fetch) {
  const j = await nominatim(fetchImpl,
    `reverse?lat=${lat}&lon=${lon}&format=jsonv2&addressdetails=1&accept-language=ar`);
  return { ...addrOf(j.address), name: usableName(j.name || ''), type: j.type || '', cls: j.class || '' };
}
export async function searchGeo(q, fetchImpl = fetch) {
  const j = await nominatim(fetchImpl,
    `search?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&limit=5&accept-language=ar`);
  return (Array.isArray(j) ? j : []).map(x => {
    const a = addrOf(x.address);
    return { name: usableName(x.name || (x.display_name || '').split(',')[0]),
      ...a, lat: +x.lat, lon: +x.lon,
      category: catGuess(`${x.name || ''} ${x.type || ''} ${x.class || ''}`),
      maps: `https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lon}` };
  }).filter(r => r.name);
}

/* تكميل دولة/مدينة/حي بالعربية من أجزاء عنوان لاتينية */
async function enrichAddress(place, fetchImpl) {
  const out = { ...place };
  const jobs = [];
  if (out.area && !/[\u0600-\u06FF]/.test(out.area)) jobs.push((async () => {
    for (const q of [`${out.area}, ${out.city}`, out.area]) {
      try {
        const rs = await searchGeo(q, fetchImpl);
        const b = rs.find(r => r.name && /[\u0600-\u06FF]/.test(r.name) &&
          (!out.country || !r.country || r.country === out.country));
        if (b) {
          out.area = b.name;
          if (!out.country && b.country) out.country = b.country;
          break;
        }
      } catch {}
    }
  })());
  if (out.city && !/[\u0600-\u06FF]/.test(out.city)) jobs.push(
    searchGeo(out.city, fetchImpl).then(rs => {
      const b = rs.find(r => r.city) || rs[0];
      if (b) {
        if (b.city) out.city = b.city;
        if (!out.country && b.country) out.country = b.country;
      }
    }).catch(() => {}));
  await Promise.allSettled(jobs);
  return out;
}

export async function resolvePlaceInput(input, fetchImpl = fetch) {
  const text = (input || '').trim();
  if (!text) throw new Error('الصق رابط المكان أو اكتب اسمه');
  if (!/^https?:\/\//i.test(text)) {
    if (looksLikeCode(text)) throw new Error('هذا يبدو كود رابط، الصق الرابط كاملًا أو اكتب اسم المكان');
    const results = await searchGeo(text, fetchImpl);
    if (!results.length) throw new Error('ما لقيت مكانًا بهذا الاسم، جرّب تضيف المدينة');
    return { results };
  }

  let parsed = parsePlaceUrl(text);
  const insufficient = !parsed || (!parsed.name && parsed.lat == null);
  if (isShortLink(text) || insufficient) {
    const resolved = await resolveShortLink(text, fetchImpl).catch(() => null);
    if (useful(resolved)) parsed = { ...resolved, maps: text };
  }
  if (!parsed || (!usableName(parsed.name) && parsed.lat == null)) {
    // بصدق: الرابط محفوظ، نحتاج الاسم فقط
    return { needsName: true, maps: text,
      message: 'ما قدرت أقرأ بيانات هذا الرابط. اكتب اسم المكان بس، والرابط محفوظ عندي، وأنا أكمل الدولة والمدينة والتصنيف.' };
  }

  let place = { name: usableName(parsed.name), area: parsed.area || '', city: parsed.city || '',
    country: parsed.country || '', lat: parsed.lat, lon: parsed.lon, maps: text };

  if (place.lat != null) {
    let geo = null;
    try { geo = await reverseGeo(place.lat, place.lon, fetchImpl) } catch {}
    if (!geo || (!geo.city && !geo.country)) {
      try { const fb = await reverseFallback(place.lat, place.lon, fetchImpl);
        geo = { ...(geo || { name: '', type: '', cls: '' }), area: geo?.area || fb.area, city: fb.city, country: fb.country } } catch {}
    }
    if (geo) place = { ...place, name: place.name || geo.name,
      area: place.area || geo.area, city: place.city || geo.city, country: place.country || geo.country,
      _type: `${geo.type || ''} ${geo.cls || ''}` };
  }
  const postcode = parsed.postcode || postcodeOf(safeDecode(text));
  if (place.lat == null && (!place.country || !place.city)) {
    // الاسم قد يحوي «|» أو لغتين: نجرّب كل صيغة، ثم الحي، ثم الرمز البريدي، ونأخذ أول نتيجة فيها إحداثيات
    const parts = place.name.split(/\s*[|\/·•–—]\s*/).map(x => x.trim()).filter(Boolean);
    const queries = [];
    for (const part of parts) if (place.area) queries.push([part, place.area].join(' '));
    if (place.area) queries.push(place.area + (postcode ? ' ' + postcode : ''));
    for (const part of parts) queries.push([part, place.city].filter(Boolean).join(' '));
    const seen = new Set();
    for (const q of queries.filter(x => x && !seen.has(x) && seen.add(x)).slice(0, 4)) {
      try {
        const b = (await searchGeo(q, fetchImpl))[0];
        if (b && b.lat != null) {
          place = { ...place, area: place.area || b.area, city: place.city || b.city,
            country: place.country || b.country, lat: b.lat, lon: b.lon, _type: b.category };
          break;
        }
      } catch {}
    }
    if (place.lat == null && postcode) {
      try {
        const rs = await nominatim(fetchImpl,
          `search?postalcode=${postcode}&countrycodes=sa&format=jsonv2&addressdetails=1&limit=1&accept-language=ar`);
        const b = rs?.[0];
        if (b) { const a = addrOf(b.address);
          place = { ...place, city: place.city || a.city, country: place.country || a.country, lat: +b.lat, lon: +b.lon } }
      } catch {}
    }
  }
  if (place.lat != null && (!place.city || !place.country)) {
    let geo = null;
    try { geo = await reverseGeo(place.lat, place.lon, fetchImpl) } catch {}
    if (!geo || (!geo.city && !geo.country)) { try { geo = await reverseFallback(place.lat, place.lon, fetchImpl) } catch {} }
    if (geo) place = { ...place, area: place.area || geo.area, city: place.city || geo.city, country: place.country || geo.country };
  }
  place = await enrichAddress(place, fetchImpl);
  if (!place.name) return { needsName: true, maps: text,
    message: 'وصلت لموقع الرابط لكن ما ظهر اسم المكان. اكتب اسمه بس، والرابط محفوظ.' };
  const category = catGuess(`${place.name} ${place._type || ''}`);
  delete place._type;
  return { place: { ...place, category,
    confidence: place.city && place.country ? 'عالية' : 'متوسطة' } };
}

/* ===== البنوك والآيبان ===== */
export const BANKS = {
  '05': { name: 'مصرف الإنماء', short: 'الإنماء', mark: 'إن', color: '#7a1f2b' },
  '10': { name: 'البنك الأهلي السعودي SNB', short: 'الأهلي SNB', mark: 'SNB', color: '#006747' },
  '15': { name: 'بنك البلاد', short: 'البلاد', mark: 'بلاد', color: '#8a1538' },
  '20': { name: 'بنك الرياض', short: 'الرياض', mark: 'رياض', color: '#003da5' },
  '30': { name: 'البنك العربي الوطني ANB', short: 'العربي ANB', mark: 'ANB', color: '#005b4f' },
  '36': { name: 'بنك D360', short: 'D360', mark: 'D360', color: '#111827' },
  '40': { name: 'البنك الأهلي السعودي SNB (سامبا سابقًا)', short: 'الأهلي SNB', mark: 'SNB', color: '#006747' },
  '45': { name: 'البنك السعودي الأول SAB', short: 'الأول SAB', mark: 'SAB', color: '#c8102e' },
  '50': { name: 'البنك السعودي الأول SAB (الأول سابقًا)', short: 'الأول SAB', mark: 'SAB', color: '#c8102e' },
  '55': { name: 'البنك السعودي الفرنسي BSF', short: 'الفرنسي BSF', mark: 'BSF', color: '#00539b' },
  '60': { name: 'بنك الجزيرة', short: 'الجزيرة', mark: 'جزيرة', color: '#8c6a00' },
  '65': { name: 'البنك السعودي للاستثمار SAIB', short: 'الاستثمار', mark: 'SAIB', color: '#00594c' },
  '80': { name: 'مصرف الراجحي', short: 'الراجحي', mark: 'راجحي', color: '#0038a8' },
};
export const cleanIban = t => normDigits(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function ibanValid(iban) {
  const v = cleanIban(iban);
  if (!/^SA\d{22}$/.test(v)) return false;
  const rearr = v.slice(4) + v.slice(0, 4);
  let rem = 0;
  for (const ch of rearr) {
    const digits = ch >= 'A' ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) rem = (rem * 10 + +d) % 97;
  }
  return rem === 1;
}
export const fmtIban = i => cleanIban(i).replace(/(.{4})/g, '$1 ').trim();
export const bankFromIban = iban => BANKS[cleanIban(iban).slice(4, 6)] || null;

const GARBAGE_WORDS = /bank|iban|account|بنك|مصرف|آيبان|ايبان|حساب|شهادة|certificate|statement|رقم|تاريخ|date|riyadh|الرياض|المملكة|saudi|kingdom|branch|فرع|صفحة|page|www|http/i;
export function plausiblePersonName(s) {
  const v = (s || '').replace(/\s+/g, ' ').trim();
  if (v.length < 5 || v.length > 70 || /\d/.test(v) || GARBAGE_WORDS.test(v)) return '';
  if (!/^[A-Za-z\u0600-\u06FF .'-]+$/.test(v)) return '';
  const words = v.split(' ').filter(w => w.length >= 2);
  if (words.length < 2 || words.length > 7) return '';
  return v;
}
function labeledValue(lines, labelRe) {
  for (let i = 0; i < lines.length; i++) {
    if (!labelRe.test(lines[i])) continue;
    const after = lines[i].replace(labelRe, '').replace(/^[\s:：\-–—]+/, '').trim();
    const cand = plausiblePersonName(after) || plausiblePersonName(lines[i + 1] || '');
    if (cand) return cand;
    if (after && after.length >= 3 && !/\d{4,}/.test(after)) return after.slice(0, 70);
  }
  return '';
}

export function extractBank(text, ocrConfidence = null) {
  const t = normDigits(text || '');
  const flat = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  let iban = '', repaired = false;
  for (const m of flat.matchAll(/SA\d{22}/g)) if (ibanValid(m[0])) { iban = m[0]; break }
  if (!iban) iban = (flat.match(/SA\d{22}/) || [])[0] || '';
  if (!iban || !ibanValid(iban)) {
    // إصلاح أخطاء OCR الشائعة، ولا نقبل الإصلاح إلا بتحقق حسابي كامل
    for (const m of flat.matchAll(/SA[0-9OILSBZ]{22}/g)) {
      const fix = m[0].replace(/O/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5')
        .replace(/B/g, '8').replace(/Z/g, '2');
      if (ibanValid(fix)) { iban = fix; repaired = true; break }
    }
  }
  const valid = iban ? ibanValid(iban) : false;
  const bank = bankFromIban(iban);
  const lines = t.split(/\n+/).map(x => x.trim()).filter(Boolean);
  let owner = labeledValue(lines,
    /.*?(اسم صاحب الحساب|اسم المستفيد|اسم العميل|account holder|beneficiary(?: name)?|account name|customer name)\s*[:：-]?\s*/i);
  if (!owner) {
    const cand = lines.map(plausiblePersonName).filter(Boolean)
      .filter(l => !Object.values(BANKS).some(b => l.includes(b.short.split(' ')[0])));
    owner = cand.sort((a, b) => b.length - a.length)[0] || '';
  }
  // رقم حساب مصرّح به إن اختلف عن مشتق الآيبان
  let account = '';
  const acctMatch = t.match(/(?:رقم الحساب|account\s*(?:number|no\.?))\s*[:：-]?\s*([0-9][0-9\s-]{6,24})/i);
  if (acctMatch) account = acctMatch[1].replace(/\D/g, '');
  if (!account && iban) account = iban.slice(6).replace(/^0+/, '');
  let bankName = bank ? bank.name : '';
  if (!bankName) for (const b of Object.values(BANKS)) {
    const key = b.short.replace(/ (SNB|SAB|ANB|BSF)$/, '');
    if (key.length > 2 && t.includes(key)) { bankName = b.name; break }
  }
  const confidence = valid && bankName && owner ? 'عالية'
    : valid || (bankName && account) ? 'متوسطة' : 'منخفضة';
  return { iban: iban ? fmtIban(iban) : '', bank: bankName, owner, account, valid, repaired,
    confidence, ocrConfidence };
}

/* ===== الوثائق: نوع ورقم وانتهاء (ميلادي وهجري) ===== */
const AR_MONTHS = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6,
  'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
  'محرم': 1, 'صفر': 2, 'ربيع الأول': 3, 'ربيع الاول': 3, 'ربيع الآخر': 4, 'ربيع الثاني': 4,
  'جمادى الأولى': 5, 'جمادى الاولى': 5, 'جمادى الآخرة': 6, 'جمادى الثانية': 6, 'رجب': 7,
  'شعبان': 8, 'رمضان': 9, 'شوال': 10, 'ذو القعدة': 11, 'ذو الحجة': 12 };
const EN_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const HIJRI_MONTH_NAMES = new Set(['محرم', 'صفر', 'ربيع الأول', 'ربيع الاول', 'ربيع الآخر', 'ربيع الثاني',
  'جمادى الأولى', 'جمادى الاولى', 'جمادى الآخرة', 'جمادى الثانية', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة']);

/* تحويل هجري (تقويم مدني) إلى ميلادي — دقة يوم تقريبًا، تكفي لتنبيه الانتهاء */
export function hijriToGregorian(y, m, d) {
  const jd = Math.floor((11 * y + 3) / 30) + 354 * y + 30 * m - Math.floor((m - 1) / 2) + d + 1948440 - 385;
  let l = jd + 68569;
  const n = Math.floor(4 * l / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor(4000 * (l + 1) / 1461001);
  l = l - Math.floor(1461 * i / 4) + 31;
  const j = Math.floor(80 * l / 2447);
  const day = l - Math.floor(2447 * j / 80);
  l = Math.floor(j / 11);
  const month = j + 2 - 12 * l;
  const year = 100 * (n - 49) + i + l;
  return isoDate(year, month, day);
}
const isoDate = (y, m, d) => {
  if (!(y >= 1990 && y <= 2060 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export function extractDates(text) {
  const t = normDigits(text || '');
  const found = [];
  const push = (iso, index, hijri = false) => { if (iso) found.push({ iso, index, hijri }) };
  for (const m of t.matchAll(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/g)) {
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    if (y >= 1400 && y <= 1500) push(hijriToGregorian(y, mo, d), m.index, true);
    else push(isoDate(y, mo, d), m.index);
  }
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})(?!\d)/g)) {
    const [d, mo, y] = [+m[1], +m[2], +m[3]];
    if (y >= 1400 && y <= 1500) push(hijriToGregorian(y, mo, d), m.index, true);
    else push(isoDate(y, mo, d), m.index);
  }
  const monthAlt = Object.keys(AR_MONTHS).sort((a, b) => b.length - a.length).join('|');
  for (const m of t.matchAll(new RegExp(`(\\d{1,2})\\s+(${monthAlt})\\s+(\\d{4})`, 'g'))) {
    const mo = AR_MONTHS[m[2]], y = +m[3];
    if (HIJRI_MONTH_NAMES.has(m[2]) || (y >= 1400 && y <= 1500)) push(hijriToGregorian(y, mo, +m[1]), m.index, true);
    else push(isoDate(y, mo, +m[1]), m.index);
  }
  for (const m of t.matchAll(/(\d{1,2})[\s\-](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s\-,]+(\d{4})/gi))
    push(isoDate(+m[3], EN_MONTHS[m[2].toLowerCase()], +m[1]), m.index);
  for (const m of t.matchAll(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/gi))
    push(isoDate(+m[3], EN_MONTHS[m[1].toLowerCase()], +m[2]), m.index);
  // إزالة التكرار مع إبقاء أول ظهور
  const seen = new Set();
  return found.filter(x => !seen.has(x.iso + '@' + x.index) && seen.add(x.iso + '@' + x.index))
    .sort((a, b) => a.index - b.index);
}

const EXPIRY_LABEL = /انتهاء|الانتهاء|تنتهي|صالحة حتى|صالح حتى|expiry|expiration|expires|valid\s*(?:until|to|through)|exp\.?\s*date/i;
const ISSUE_LABEL = /إصدار|اصدار|تاريخ الإصدار|issue\s*date|issued|date of issue|بداية|سريان/i;
export function pickExpiry(text) {
  const t = normDigits(text || '');
  const dates = extractDates(t);
  if (!dates.length) return { expiry: '', labeled: false, hijri: false };
  const scored = dates.map(d => {
    const before = t.slice(Math.max(0, d.index - 80), d.index);
    const after = t.slice(d.index, d.index + 40);
    // أقرب عنوان قبل التاريخ يحسم: انتهاء أم إصدار
    const lastPos = re => { let p = -1; for (const m of before.matchAll(new RegExp(re.source, 'gi'))) p = m.index; return p };
    const expPos = lastPos(EXPIRY_LABEL), issPos = lastPos(ISSUE_LABEL);
    let score = 0;
    if (expPos > issPos && expPos >= 0) score += 10;
    else if (issPos >= 0) score -= 10;
    else if (EXPIRY_LABEL.test(after)) score += 10;
    return { ...d, score };
  });
  const labeled = scored.filter(d => d.score >= 10).sort((a, b) => b.iso.localeCompare(a.iso));
  if (labeled.length) return { expiry: labeled[0].iso, labeled: true, hijri: labeled[0].hijri };
  const usable = scored.filter(d => d.score > -10 && d.iso >= '2018-01-01');
  if (!usable.length) return { expiry: '', labeled: false, hijri: false };
  const latest = [...usable].sort((a, b) => b.iso.localeCompare(a.iso))[0];
  return { expiry: latest.iso, labeled: false, hijri: latest.hijri };
}

export function guessDocType(t) {
  t = t || '';
  if (/تأمين|insurance|policy/i.test(t) && /سيارة|مركبة|vehicle|motor|car/i.test(t)) return 'تأمين سيارة';
  if (/استمارة|رخصة سير|vehicle registration|registration card/i.test(t)) return 'استمارة سيارة';
  if (/كرت العائلة|سجل الأسرة|family card|family record/i.test(t)) return 'كرت عائلة';
  if (/جواز|passport/i.test(t)) return 'جواز سفر';
  if (/رخصة قيادة|driving licen[cs]e|driver licen[cs]e/i.test(t)) return 'رخصة قيادة';
  if (/هوية|بطاقة الأحوال|national id|identity card|resident id|إقامة|iqama/i.test(t)) return 'هوية';
  if (/تأمين|insurance/i.test(t)) return 'تأمين سيارة';
  return null;
}

export function extractDocument(text, ocrConfidence = null) {
  const t = normDigits(text || '');
  const type = guessDocType(t);
  const flatDigits = t.replace(/[^\d]/g, ' ');
  let number = '', numberKind = '';
  const candidates = [];
  // هوية سعودية تبدأ 1 / إقامة تبدأ 2 — عشر خانات
  for (const m of t.matchAll(/(?<!\d)([12]\d{9})(?!\d)/g))
    candidates.push({ v: m[1], score: m[1][0] === '1' ? 9 : 9, kind: m[1][0] === '1' ? 'هوية' : 'إقامة' });
  // جواز: حرف + 8 أرقام غالبًا
  for (const m of t.matchAll(/\b([A-Z]\d{8})\b/g))
    candidates.push({ v: m[1], score: type === 'جواز سفر' ? 10 : 6, kind: 'جواز' });
  // رقم هيكل مركبة VIN
  for (const m of t.toUpperCase().matchAll(/\b([A-HJ-NPR-Z0-9]{17})\b/g))
    candidates.push({ v: m[1], score: type === 'استمارة سيارة' ? 8 : 4, kind: 'هيكل' });
  // رقم وثيقة/بوليصة مصرّح به
  const labeled = t.match(/(?:رقم الوثيقة|رقم البوليصة|policy\s*(?:no|number)|رقم الاستمارة|رقم الرخصة|رقم الهوية|رقم الإقامة|رقم الجواز|document\s*(?:no|number)|id\s*(?:no|number))\s*[:：-]?\s*([A-Za-z0-9][A-Za-z0-9\-]{5,24})/i);
  if (labeled) candidates.push({ v: labeled[1].replace(/-$/, ''), score: 11, kind: 'مصرّح' });
  // لوحة: حروف عربية + أرقام
  const plate = t.match(/([\u0600-\u06FF]{1,3})\s*[-–]?\s*(\d{1,4})(?!\d)/);
  if (plate && type === 'استمارة سيارة')
    candidates.push({ v: `${plate[1]} ${plate[2]}`, score: 7, kind: 'لوحة' });
  if (!candidates.length) {
    const generic = (flatDigits.match(/\b\d{9,16}\b/g) || [])
      .filter(n => !/^20\d{6}/.test(n));
    if (generic.length) candidates.push({ v: generic[0], score: 3, kind: 'رقم' });
  }
  candidates.sort((a, b) => b.score - a.score);
  if (candidates.length && candidates[0].score >= 3) {
    number = candidates[0].v; numberKind = candidates[0].kind;
  }
  const lines = t.split(/\n+/).map(x => x.trim()).filter(Boolean);
  const owner = labeledValue(lines, /.*?(الاسم الكامل|الاسم|name)\s*[:：-]?\s*/i);
  const { expiry, labeled: expiryLabeled, hijri } = pickExpiry(t);
  const strong = [!!type, numberKind && numberKind !== 'رقم', expiryLabeled].filter(Boolean).length;
  const confidence = strong >= 2 ? 'عالية' : (number || expiry) ? 'متوسطة' : 'منخفضة';
  return { type, number, numberKind, owner, expiry, expiryLabeled, expiryHijri: hijri,
    confidence, ocrConfidence };
}

/* عنوان/جهة/تاريخ للشهادات والخزنة — بلا عناوين قمامة */
export function guessTitle(text) {
  const lines = (text || '').split(/\n+/).map(x => x.trim())
    .filter(x => x.length > 8 && x.length < 110 && !looksLikeCode(x) && !/^\d+$/.test(x));
  const key = lines.find(l => /certificate|شهادة|conference|مؤتمر|course|دورة|workshop|ورشة|symposium|ملتقى|diploma|fellowship|زمالة/i.test(l));
  return key || lines.sort((a, b) => b.length - a.length)[0] || '';
}
export function guessOrg(text) {
  const lines = (text || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  return lines.find(l => /university|جامعة|hospital|مستشفى|commission|هيئة|ministry|وزارة|society|جمعية|academy|أكاديمية|institute|معهد|center|مركز/i.test(l) && l.length < 110) || '';
}
export function guessDate(text) {
  const dates = extractDates(text || '');
  const plausible = dates.filter(d => d.iso >= '1990-01-01' && d.iso <= '2045-12-31');
  return plausible.length ? plausible[plausible.length - 1].iso : '';
}
