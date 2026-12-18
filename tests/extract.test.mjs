import test from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeCode, parsePlaceUrl, resolvePlaceInput, extractBank,
  extractDocument, hijriToGregorian, ibanValid } from '../src/extract.js';

const SHORT = 'https://maps.app.goo.gl/J5WykZcT3GoDd9zeA?g_st=ic';
// الرابط المحلول الحقيقي كما أعادته خدمة فك الاختصار لهذا الرابط تحديدًا
const RESOLVED = 'https://consent.google.com/ml?continue=https://maps.google.com/maps?q%3D%25D9%2585%25D8%25B7%25D8%25B9%25D9%2585%2B%25D8%25B2%25D9%2585%25D8%25A7%25D9%2586%2B%25D8%25B3%25D8%25AA%25D9%258A%2B%257C%2BZaman%2BStee,%2Bkhuzaimah%2Blbn,%2Bthabit%2Bal%2Bansari,%2BAl%2BHadiqah,%2BMadinah%2B42314%26ftid%3D0x15bdc1855a1732f3:0x35baf0fff994912a%26entry%3Dgps';

function mockFetch(url) {
  const u = String(url);
  const json = body => Promise.resolve({ ok: true, url: u, json: async () => body, text: async () => JSON.stringify(body) });
  if (u.startsWith('https://unshorten.me/'))
    return json({ success: true, requested_url: SHORT, resolved_url: RESOLVED });
  if (u.includes('nominatim') && decodeURIComponent(u).includes('Al Hadiqah'))
    return json([{ name: 'الحديقة', display_name: 'الحديقة, المدينة المنورة, السعودية', lat: '24.41', lon: '39.60',
      type: 'administrative', class: 'boundary',
      address: { neighbourhood: 'الحديقة', city: 'المدينة المنورة', country: 'السعودية' } }]);
  if (u.includes('nominatim') && /q=Madinah/.test(u))
    return json([{ name: 'المدينة المنورة', display_name: 'المدينة المنورة, السعودية', lat: '24.47', lon: '39.61',
      type: 'city', class: 'place', address: { city: 'المدينة المنورة', country: 'السعودية' } }]);
  if (u.includes('nominatim')) return json([]);
  return Promise.reject(new Error('blocked ' + u));
}

test('كود الرابط المختصر ليس اسم مكان', () => {
  assert.equal(looksLikeCode('J5WykZcT3GoDd9zeA'), true);
  const p = parsePlaceUrl(SHORT);
  assert.equal(p.name, '');
});

test('رابط سجاد المختصر يُحل إلى مطعم زمان ستي بالمدينة', async () => {
  const r = await resolvePlaceInput(SHORT, mockFetch);
  assert.ok(r.place, JSON.stringify(r));
  assert.match(r.place.name, /مطعم زمان ستي/);
  assert.match(r.place.name, /Zaman Stee/);
  assert.equal(r.place.city, 'المدينة المنورة');
  assert.equal(r.place.country, 'السعودية');
  assert.equal(r.place.area, 'الحديقة');
  assert.equal(r.place.category, 'مطعم');
  assert.equal(r.place.maps, SHORT);
  assert.notEqual(r.place.name, 'J5WykZcT3GoDd9zeA');
});

test('رابط لا يُقرأ: يطلب الاسم فقط ويحتفظ بالرابط', async () => {
  const fail = () => Promise.reject(new Error('offline'));
  const r = await resolvePlaceInput(SHORT, fail);
  assert.equal(r.needsName, true);
  assert.equal(r.maps, SHORT);
  assert.match(r.message, /اسم المكان/);
});

test('رابط خرائط كامل بعنوان يُفكك مباشرة', () => {
  const p = parsePlaceUrl('https://www.google.com/maps/place/%D9%85%D8%B7%D8%B9%D9%85+%D8%B2%D9%85%D8%A7%D9%86+%D8%B3%D8%AA%D9%8A/@24.41,39.60,17z');
  assert.match(p.name, /مطعم زمان ستي/);
  assert.equal(p.lat, 24.41);
});

test('آيبان صحيح يتعرف على البنك والمالك', () => {
  // آيبان تجريبي معروف البنية (راجحي 80) مع تحقق حسابي
  const base = 'SA0380000000608010167519';
  assert.equal(ibanValid(base), true);
  const info = extractBank(`مصرف الراجحي\nاسم صاحب الحساب: سجاد محمد الكاظم\nIBAN ${base}`);
  assert.equal(info.valid, true);
  assert.match(info.bank, /الراجحي/);
  assert.match(info.owner, /سجاد/);
  assert.equal(info.confidence, 'عالية');
});

test('وثيقة: هوية وانتهاء هجري مصرّح به يفوز على الإصدار', () => {
  const doc = extractDocument(
    'بطاقة الهوية الوطنية\nالاسم: سجاد محمد الكاظم\nرقم الهوية: 1234567890\nتاريخ الإصدار: 1440/01/01\nتاريخ الانتهاء: 1450/06/15');
  assert.equal(doc.type, 'هوية');
  assert.equal(doc.number, '1234567890');
  assert.match(doc.owner, /سجاد/);
  assert.equal(doc.expiry, hijriToGregorian(1450, 6, 15));
  assert.equal(doc.expiryLabeled, true);
  assert.equal(doc.expiryHijri, true);
});

test('وثيقة بلا بيانات واضحة لا تُعبأ بقمامة', () => {
  const doc = extractDocument('صفحة بيضاء 12345 xyz');
  assert.equal(doc.number, '');
  assert.equal(doc.owner, '');
  assert.equal(doc.expiry, '');
  assert.equal(doc.confidence, 'منخفضة');
});
