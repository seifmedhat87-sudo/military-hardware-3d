import { categories, allItems, getCategory, getItem, principles, totalParts } from '../data/index.js';
import { Viewer } from './engine.js';
import { renderExplorer, destroyExplorer } from './explorer.js';
import { startPrinciple } from './principles.js';
import { playCinema } from './cinema.js';

const app = document.getElementById('app');
let heroViewer = null;
let principleStops = [];
const errors = [];
window.addEventListener('error', e => errors.push(String(e.message)));
window.addEventListener('unhandledrejection', e => errors.push(String(e.reason)));

/* ---------- icons ---------- */
const ICONS = {
  fighter: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 4c1.8 0 3 2.4 3 6v9l14 8v4l-14-4v7l5 4v3l-8-2.5L16 41v-3l5-4v-7l-14 4v-4l14-8V10c0-3.6 1.2-6 3-6z"/></svg>',
  drone: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 20c2 0 3 1.4 3 3.6v3.2c0 2.2-1 3.6-3 3.6s-3-1.4-3-3.6v-3.2c0-2.2 1-3.6 3-3.6z"/><path d="M4 22h10l4 2M44 22H34l-4 2M14 34l4-4M34 34l-4-4M24 30v10"/><circle cx="24" cy="40" r="2.4"/></svg>',
  missile: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 4c3 3 4.5 7 4.5 12v18l-4.5 6-4.5-6V16C19.5 11 21 7 24 4z"/><path d="M19.5 26 14 32v4l5.5-3M28.5 26 34 32v4l-5.5-3"/></svg>',
  shield: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M24 5 39 11v13c0 9-6.5 16-15 19-8.5-3-15-10-15-19V11z"/><path d="M24 15v10M24 29v2"/></svg>',
  tank: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="6" y="28" width="36" height="9" rx="3"/><path d="M12 28v-5h22l4 5"/><path d="M20 23v-4h8v4"/><path d="M30 19h14"/><circle cx="14" cy="33" r="2"/><circle cx="24" cy="33" r="2"/><circle cx="34" cy="33" r="2"/></svg>',
  ship: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 30h36l-5 9H11z"/><path d="M14 30V18h9v12M23 30V12h7l4 18"/><path d="M30 16h6"/></svg>',
  chip: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="14" y="14" width="20" height="20" rx="3"/><rect x="20" y="20" width="8" height="8" rx="1.5"/><path d="M24 6v8M24 34v8M6 24h8M34 24h8M15 6v8M33 6v8M15 34v8M33 34v8"/></svg>',
};
const icon = k => `<span class="c-ico">${ICONS[k] || ICONS.chip}</span>`;

/* ---------- home ---------- */
function viewHome() {
  app.innerHTML = `
  <section class="hero">
    <div class="hero-canvas" id="heroCanvas" aria-hidden="true"></div>
    <div class="wrap">
      <div class="hero-in">
        <span class="eyebrow">منصة استكشاف ثلاثية الأبعاد</span>
        <h1>افتح القطعة.<br/>افهم <em>الأجزاء</em>.<br/>شوف طريقة العمل.</h1>
        <p class="lead">سبعة أقسام من العتاد العسكري المنشور علنًا: مقاتلات، مسيّرات، صواريخ، دفاع جوي، مدرعات، بحري وأنظمة. لكل قطعة موديل ثلاثي الأبعاد يتفكك جزءًا بجزء، وكل جزء له وظيفة ومادة ونتيجة لو تعطّل.</p>
        <div class="hero-cta">
          <a class="btn primary" href="#/sections">ابدأ الاستكشاف
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
          </a>
          <a class="btn ghost" href="#/principles">المبادئ الفيزيائية</a>
        </div>
        <div class="hero-stats">
          <div class="stat"><b>${categories.length}</b><span>أقسام</span></div>
          <div class="stat"><b>${allItems.length}</b><span>قطعة كاملة</span></div>
          <div class="stat"><b>${totalParts}</b><span>جزء مشروح</span></div>
          <div class="stat"><b>${principles.length}</b><span>تجارب تفاعلية</span></div>
        </div>
      </div>
    </div>
    <button class="hero-replay" id="replayCinema">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 5v14l11-7z"/></svg>
      شاهد العرض السينمائي
    </button>
    <div class="scroll-hint"><span>مرّر</span><i></i></div>
  </section>

  <section class="block" id="sections">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow">الأقسام السبعة</span><h2 style="margin-top:12px">كل قسم فيه قطع حقيقية كاملة</h2></div>
        <p>اضغط على أي قسم لتشوف قطعه. كل قطعة تفتح على موديل ثلاثي الأبعاد + قائمة أجزاء + شرح طريقة العمل.</p>
      </div>
      <div class="cards">
        ${categories.map(c => `
          <a class="card" href="#/section/${c.id}">
            ${icon(c.icon)}
            <h3>${c.name}</h3>
            <p>${c.tag}</p>
            <div class="c-foot"><span class="c-count">${c.items.length} قطع</span>
              <span class="c-arrow"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>
            </div>
          </a>`).join('')}
        <a class="card" href="#/principles" style="border-color:rgba(47,123,255,.32)">
          <span class="c-ico"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="24" cy="24" r="7"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/></svg></span>
          <h3>المبادئ</h3>
          <p>الدفع، الرفع، الرادار، الحرارة، التوقيع — خمس تجارب تفاعلية تشرح الفكرة قبل القطعة.</p>
          <div class="c-foot"><span class="c-count">${principles.length} تجارب</span>
            <span class="c-arrow"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>
          </div>
        </a>
      </div>
    </div>
  </section>

  <section class="block" style="padding-top:0">
    <div class="wrap">
      <div class="section-head">
        <div><span class="eyebrow">طريقة الاستخدام</span><h2 style="margin-top:12px">ثلاث حركات فقط</h2></div>
      </div>
      <div class="cards">
        <div class="card"><h3>١. افتح القطعة</h3><p>اختر أي قطعة من أي قسم. الموديل يظهر في المنتصف ويدور تلقائيًا.</p></div>
        <div class="card"><h3>٢. فكّكها</h3><p>اسحب مؤشر «تفكيك» لتفصل الأجزاء عن بعضها، واضغط على أي جزء لتعرف وظيفته ومادته.</p></div>
        <div class="card"><h3>٣. شغّلها</h3><p>شغّل المحاكاة من تبويب المحاكاة، وأظهر أو أخفِ طبقات الوقود والكهرباء والبيانات.</p></div>
      </div>
    </div>
  </section>`;

  const hc = document.getElementById('heroCanvas');
  const item = getItem('f22');
  heroViewer = new Viewer(hc, { spinSim: true });
  heroViewer.setModel(item.parts, { rotY: -0.7 });
  heroViewer.setAuto(true);
  heroViewer.orbit.autoSpeed = 0.16;
  heroViewer.orbit.tRadius *= 1.35;
  heroViewer.grid.material.opacity = 0.18;

  document.getElementById('replayCinema').addEventListener('click', () => {
    const stop = playCinema(() => { stop(); });
  });
  if (!sessionStorage.getItem('cinemaSeen')) {
    sessionStorage.setItem('cinemaSeen', '1');
    setTimeout(() => { const stop = playCinema(() => { stop(); }); }, 420);
  }
}

/* ---------- sections list ---------- */
function viewSections() {
  app.innerHTML = `
  <div class="wrap">
    <div class="sec-hero">
      <span class="eyebrow">الأقسام</span>
      <h1>سبعة أقسام · ${allItems.length} قطعة كاملة</h1>
      <p>كل قطعة هنا مفتوحة بالكامل: موديل ثلاثي الأبعاد قابل للتفكيك، وقائمة أجزاء لكل جزء وظيفة ومادة ونتيجة تعطّله، وشرح لطريقة العمل خطوة بخطوة.</p>
    </div>
    <div class="item-grid">
      ${categories.map(c => `
        <a class="item-card" href="#/section/${c.id}">
          <div class="thumb" style="display:grid;place-items:center;color:var(--electric-2)">${ICONS[c.icon].replace('<svg ', '<svg width="86" height="86" ')}</div>
          <div class="body">
            <h3>${c.name}</h3>
            <div class="sub"><i>${c.items.length} قطع</i><i>·</i><i>${c.tag}</i></div>
            <p class="tagline">${c.intro}</p>
          </div>
        </a>`).join('')}
    </div>
  </div>`;
}

/* ---------- one section ---------- */
function viewSection(id) {
  const c = getCategory(id);
  if (!c) { location.hash = '#/sections'; return; }
  app.innerHTML = `
  <div class="wrap">
    <div class="sec-hero">
      <a href="#/sections" style="font-size:12px;color:var(--dim)">← كل الأقسام</a>
      <h1>${c.name}</h1>
      <p>${c.intro}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <span class="badge blue">${c.items.length} قطع كاملة</span>
        <span class="badge">${c.items.reduce((n, i) => n + i.parts.length, 0)} جزء مشروح</span>
        <a class="badge" href="#/compare/${c.id}">مقارنة القسم →</a>
      </div>
    </div>
    <div class="item-grid">
      ${c.items.map(it => `
        <a class="item-card" href="#/item/${it.id}">
          <div class="thumb" style="display:grid;place-items:center;color:var(--electric-2)">${ICONS[c.icon].replace('<svg ', '<svg width="72" height="72" ')}</div>
          <div class="body">
            <h3>${it.name}</h3>
            <div class="sub"><i>${it.origin}</i><i>·</i><i>${it.role}</i></div>
            <p class="tagline">${it.tagline}</p>
            <div style="display:flex;gap:6px;margin-top:11px;flex-wrap:wrap">
              <span class="badge">${it.parts.length} جزء</span>
              <span class="badge blue">افتح القطعة →</span>
            </div>
          </div>
        </a>`).join('')}
    </div>
  </div>`;
}

/* ---------- principles ---------- */
function viewPrinciples() {
  app.innerHTML = `
  <div class="wrap">
    <div class="sec-hero">
      <span class="eyebrow">المبادئ</span>
      <h1>خمس أفكار تشرح كل قطعة</h1>
      <p>قبل أي مقاتلة أو صاروخ، فيه خمس أفكار فيزيائية تحكم كل شيء: كيف يُصنع الدفع، وكيف يرتفع الجناح، وكيف يرى الرادار، وكيف تشعّ الحرارة، وكيف يرتد التوقيع. جرّب المؤشرات وشوف الأثر مباشرة.</p>
    </div>
    <div class="prin-grid">
      ${principles.map(p => `
        <article class="prin">
          <div class="prin-head"><h3>${p.title}</h3><p>${p.desc}</p></div>
          <div class="prin-canvas" id="cv-${p.id}"></div>
          <div class="prin-ctrl">
            <div class="slider-row">
              <label for="sl-${p.id}">${p.slider.label}</label>
              <input type="range" id="sl-${p.id}" min="${p.slider.min}" max="${p.slider.max}" value="${p.slider.value}" step="${p.slider.step || 1}" />
              <output id="out-${p.id}">${p.slider.value} ${p.slider.unit}</output>
            </div>
            <div class="prin-readout" id="ro-${p.id}"></div>
          </div>
        </article>`).join('')}
    </div>
  </div>`;

  principles.forEach(p => {
    const cv = document.getElementById('cv-' + p.id);
    const sl = document.getElementById('sl-' + p.id);
    const out = document.getElementById('out-' + p.id);
    const ro = document.getElementById('ro-' + p.id);
    const val = () => Number(sl.value);
    const readout = () => {
      const v = val();
      if (p.id === 'thrust') ro.textContent = 'الدفع النسبي ≈ ' + Math.round((v / 600) * 100) + '% · كل زيادة في سرعة العادم تعني دفعًا أكبر واستهلاكًا أعلى';
      if (p.id === 'lift') ro.textContent = v > 17 ? 'انهيار التدفق: الرفع يسقط والسحب يرتفع' : 'الرفع ≈ ' + Math.round(Math.min(100, Math.sin(v * Math.PI / 180) * 190)) + '% من أقصى رفع · السحب يرتفع مع الزاوية';
      if (p.id === 'radar') ro.textContent = 'مدى الكشف النسبي ≈ ' + Math.round(Math.pow(v, 0.25) * 100) / 100 + '× (الجذر الرابع للمقطع الراداري)';
      if (p.id === 'heat') ro.textContent = 'شدة التوقيع الحراري ≈ ' + Math.round(((v - 300) / 700) * 100) + '% · كل 100°م إضافية توسّع مسافة الكشف الحراري';
      if (p.id === 'signature') ro.textContent = v < 12 ? 'سطح شبه عمودي: الموجة ترتد إلى الرادار' : (v > 45 ? 'ميل كبير: الموجة تشتّت بعيدًا' : 'ميل متوسط: انعكاس جزئي');
      sl.style.setProperty('--p', ((v - p.slider.min) / (p.slider.max - p.slider.min) * 100) + '%');
    };
    sl.addEventListener('input', () => { out.textContent = val() + ' ' + p.slider.unit; readout(); });
    readout();
    principleStops.push(startPrinciple(cv, p.id, val));
    ro.insertAdjacentHTML('afterend', `<div class="note" style="margin-top:2px">${p.insight}</div>`);
  });
}

/* ---------- compare ---------- */
function viewCompare(catId) {
  const c = getCategory(catId) || categories[0];
  app.innerHTML = `
  <div class="wrap">
    <div class="sec-hero">
      <span class="eyebrow">المقارنة</span>
      <h1>مقارنة داخل القسم</h1>
      <p>الأشرطة تقييم نسبي داخل القسم نفسه (من 0 إلى 10) لتبيان الفروق في التصميم، وليست قياسًا مطلقًا. الأرقام المنشورة في الجدول استرشادية.</p>
    </div>
    <div class="cmp-controls">
      <label for="cmpCat" style="font-size:12.5px;color:var(--muted)">القسم</label>
      <select class="cmp-sel" id="cmpCat">
        ${categories.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${x.name}</option>`).join('')}
      </select>
      <span class="badge">${c.items.length} قطع</span>
    </div>
    <div class="pane" style="overflow:auto">
      <table class="cmp-table">
        <thead><tr><th>القطعة</th>${c.cmpKeys.map(k => `<th>${k[1]}</th>`).join('')}<th>أبرز مواصفة</th></tr></thead>
        <tbody>
          ${c.items.map(it => `
            <tr>
              <td><a href="#/item/${it.id}" style="color:#fff">${it.name}</a><div style="font-size:11px;color:var(--dim)">${it.origin}</div></td>
              ${c.cmpKeys.map(k => {
                const v = it.cmp[k[0]] ?? 0;
                return `<td><div class="bar"><i style="width:${v * 10}%"></i></div><div class="cmp-val">${v}/10</div></td>`;
              }).join('')}
              <td class="cmp-val">${it.specs[0][0]}: ${it.specs[0][1]}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;
  document.getElementById('cmpCat').addEventListener('change', e => { location.hash = '#/compare/' + e.target.value; });
}

/* ---------- about ---------- */
function viewAbout() {
  app.innerHTML = `
  <div class="wrap">
    <div class="sec-hero">
      <span class="eyebrow">عن المنصة</span>
      <h1>ما هذه المنصة، وما ليست</h1>
    </div>
    <div class="prose">
      <p>هذه منصة استكشاف وفهم، على طريقة المتاحف العسكرية الرقمية: تفتح القطعة، ترى أجزاءها، وتفهم لماذا صُممت بهذا الشكل. الهدف تعليمي بصري، وليس أي شيء آخر.</p>
      <h3>المنهجية</h3>
      <ul>
        <li><b>معلومة منشورة فقط:</b> كل ما هنا مبني على وصف عام منشور للأنظمة: الدور، والمكوّنات الرئيسية، والمبادئ الفيزيائية.</li>
        <li><b>لا تفاصيل تصنيع:</b> لا توجد مواد إنشاء، ولا نسب خلط، ولا خطوات تصنيع، ولا أرقام أداء دقيقة تُستخدم هندسيًا.</li>
        <li><b>الأرقام استرشادية:</b> الأطوال والأوزان والمديات تختلف بحسب النسخة والتحديث ونسخة التسليح، وتُعرض للتقريب فقط.</li>
        <li><b>المقارنة نسبية:</b> أشرطة المقارنة تقييم داخلي بين قطع القسم نفسه لتوضيح الفروق التصميمية، وليست قياسًا مطلقًا.</li>
      </ul>
      <h3>عن النماذج ثلاثية الأبعاد</h3>
      <p>كل الموديلات <b>إجرائية (Procedural)</b>: مبنية في المتصفح من أشكال هندسية أولية، وكل مكوّن فيها <code>Mesh</code> منفصل باسم واضح ومرتبط ببطاقة الجزء. هي نماذج توضيحية مؤقتة، وليست مسحًا هندسيًا دقيقًا للقطعة الحقيقية. الأبعاد النسبية محافظة على الشكل العام لا على القياس الحقيقي.</p>
      <h3>الطبقات والمحاكاة</h3>
      <p>الطبقات (وقود، هيدروليك، كهرباء، تبريد، بيانات) تُظهر أين توجد الأنظمة داخل القطعة. المحاكاة تُظهر حركة الأجزاء لتبيان الوظيفة: دوران ضاغط، مسح رادار، نبض استشعار، انقضاض صاروخ. كلاهما توضيحي وليس محاكاة فيزيائية.</p>
      <h3>التقنية</h3>
      <p>موقع ثابت بالكامل (Static): HTML وCSS وJavaScript وThree.js، بلا خادم ولا قاعدة بيانات. يعمل على GitHub Pages مباشرة، وكل الحسابات تجري في متصفحك.</p>
      <h3>نطاق الاستخدام</h3>
      <p>المحتوى للفهم والتعليم والتقييم العام. لا يُستخدم لبناء أو تشغيل أي شيء، ولا يُقدّم أي تفاصيل تشغيلية.</p>
    </div>
  </div>`;
}

/* ---------- router ---------- */
function cleanup() {
  if (heroViewer) { heroViewer.dispose(); heroViewer = null; }
  destroyExplorer();
  principleStops.forEach(f => f()); principleStops = [];
}

function route() {
  cleanup();
  const hash = location.hash.replace(/^#\/?/, '');
  const [seg, arg] = hash.split('/');
  const nav = document.querySelectorAll('[data-nav]');
  nav.forEach(a => a.classList.toggle('active', a.dataset.nav === (seg === 'item' || seg === 'section' ? 'sections' : (seg || 'home'))));
  document.getElementById('nav').classList.remove('open');
  document.getElementById('navToggle').setAttribute('aria-expanded', 'false');

  if (!seg || seg === 'home') viewHome();
  else if (seg === 'sections') viewSections();
  else if (seg === 'section') viewSection(arg);
  else if (seg === 'item') renderExplorer(app, arg);
  else if (seg === 'principles') viewPrinciples();
  else if (seg === 'compare') viewCompare(arg);
  else if (seg === 'about') viewAbout();
  else viewHome();
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  app.classList.remove('fade-in'); void app.offsetWidth; app.classList.add('fade-in');
}

document.getElementById('navToggle').addEventListener('click', e => {
  const nav = document.getElementById('nav');
  const open = nav.classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', String(open));
});

window.addEventListener('hashchange', route);
route();

/* ---------- self test (only with ?selftest=1) ---------- */
if (new URLSearchParams(location.search).get('selftest') === '1') {
  setTimeout(async () => {
    const box = document.createElement('pre');
    box.id = 'selftest';
    box.style.cssText = 'position:fixed;inset:auto 0 0 0;max-height:40vh;overflow:auto;background:#000;color:#0f0;font:11px monospace;z-index:9999;padding:8px;margin:0';
    document.body.appendChild(box);
    const out = [];
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:400px;height:300px';
    document.body.appendChild(host);
    let v;
    try {
      v = new Viewer(host);
      for (const it of allItems) {
        try {
          const n = v.setModel(it.parts, { rotY: -0.5 });
          const ids = v.parts.map(p => p.name);
          const dup = ids.length !== new Set(ids).size;
          const nan = v.parts.some(p => !isFinite(p.position.x) || !isFinite(p.position.y) || !isFinite(p.position.z));
          const badGeo = v.parts.some(p => !p.geometry || !p.geometry.attributes.position || p.geometry.attributes.position.count < 3);
          v.setExplode(1); v.setExplode(0);
          v.renderer.render(v.scene, v.camera);
          out.push(`${it.id}: meshes=${n} dup=${dup} nan=${nan} badGeo=${badGeo} ok=${!dup && !nan && !badGeo}`);
        } catch (err) {
          out.push(`${it.id}: ERROR ${err && err.message}`);
        }
      }
      v.dispose();
    } catch (e) {
      out.push('VIEWER ERROR: ' + (e && e.message));
    }
    out.push('windowErrors=' + JSON.stringify(errors));
    box.textContent = out.join('\n');
    document.title = 'selftest:' + out.filter(l => l.includes('ok=false') || l.includes('ERROR')).length;
  }, 400);
}
