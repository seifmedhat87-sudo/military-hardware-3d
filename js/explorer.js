import { Viewer, LAYER_COLORS, LAYER_NAMES } from './engine.js';
import { getItem, getCategory, categories } from '../data/index.js';

let viewer = null;
let playTimer = null;

function subMap(item) {
  const m = {};
  for (const s of (item.subsystems || [])) for (const pid of s.parts) { (m[pid] = m[pid] || []).push(s.id); }
  return m;
}
function subName(item, id) { const s = (item.subsystems || []).find(x => x.id === id); return s ? s.name : ''; }

function layerChips(parts) {
  const used = new Set();
  for (const p of parts) for (const l of (p.lay || [])) used.add(l);
  const order = ['fuel', 'hyd', 'elec', 'cool', 'data', 'heat'];
  return order.filter(l => used.has(l)).map(l =>
    `<button class="chip on" data-layer="${l}" aria-pressed="true"><span class="layer-dot" style="background:${LAYER_COLORS[l]}"></span>${LAYER_NAMES[l]}</button>`
  ).join('');
}

function partsTab(item) {
  const sm = subMap(item);
  return `<div class="info-title">الأجزاء · ${item.parts.length}</div>` + item.parts.map((p, i) => `
    <article class="part" data-part="${p.id}" tabindex="0">
      <h4><span class="num">${String(i + 1).padStart(2, '0')}</span>${p.name}</h4>
      ${(sm[p.id] || []).length ? `<div class="subtags">${sm[p.id].map(s => `<span class="subtag">${subName(item, s)}</span>`).join('')}</div>` : ''}
      <dl>
        <dt>الوظيفة</dt><dd>${p.fn}</dd>
        <dt>المادة</dt><dd>${p.mat}</dd>
      </dl>
      <dl class="fail"><dt>لو باظ</dt><dd>${p.fail}</dd></dl>
    </article>`).join('');
}

function stepsTab(item) {
  const flows = item.flows || [];
  if (!flows.length) {
    return `<div class="info-title">طريقة العمل</div>` + item.steps.map(([t, d], i) =>
      `<div class="step" data-i="${i + 1}"><h4>${t}</h4><p>${d}</p></div>`).join('');
  }
  return `<div class="info-title">مسارات التشغيل · ${flows.length}</div>` + flows.map((f, fi) => `
    <section class="flow" data-flow="${fi}">
      <header><h4>${f.name}</h4>
        <button class="flow-play" data-flow="${fi}">▶ تشغيل خطوة بخطوة</button></header>
      <p class="flow-desc">${f.desc || ''}</p>
      <div class="flow-steps">
        ${f.steps.map((st, si) => `<div class="step" data-i="${si + 1}" data-parts="${(st.parts || []).join(',')}"><h4>${st.t}</h4><p>${st.d}</p></div>`).join('')}
      </div>
    </section>`).join('');
}

function systemsTab(item) {
  const subs = item.subsystems || [];
  if (!subs.length) return `<div class="note">لم تُصنّف أنظمة هذه القطعة بعد.</div>`;
  return `<div class="info-title">الأنظمة الفرعية · ${subs.length}</div>
    <p class="note" style="margin-bottom:12px">اضغط على أي نظام لعزل أجزائه وإبرازها. اضغط مرة أخرى للعودة.</p>
    ${subs.map(s => `
      <article class="subsys" data-sub="${s.id}" tabindex="0">
        <h4>${s.name}<span>${s.parts.length} جزء</span></h4>
        <p>${s.desc}</p>
      </article>`).join('')}`;
}

function specsTab(item) {
  const srcs = item.sources || [];
  return `<div class="info-title">مواصفات منشورة</div>
    <div class="spec-grid">${item.specs.map(([k, v, si]) => `<div class="spec"><span>${k}${si !== undefined && srcs[si] ? ` <a class="srclink" href="${srcs[si].url}" target="_blank" rel="noopener" title="${srcs[si].label}">[${si + 1}]</a>` : ''}</span><b>${v}</b></div>`).join('')}</div>
    ${srcs.length ? `<div class="info-title" style="margin-top:16px">المصادر</div>
      <ol class="srclist">${srcs.map((s, i) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`).join('')}</ol>` : ''}
    <div class="info-title" style="margin-top:16px">لماذا يهم</div>
    <p style="font-size:12.5px;color:var(--muted);line-height:1.8">${item.tagline}</p>`;
}

function simTab(item) {
  return `<div class="info-title">المحاكاة</div>
    <div class="sim-card">
      <h4>${item.sim.name}</h4>
      <p>${item.sim.desc}</p>
      <button class="sim-btn" id="simToggle">تشغيل المحاكاة</button>
      <div class="sim-log" id="simLog"></div>
    </div>
    <div class="note">المحاكاة توضيحية: تُظهر حركة الأجزاء (دوران، نبض استشعار، تدفق) لتبيان الوظيفة، وليست محاكاة فيزيائية دقيقة.</div>`;
}

export function destroyExplorer() {
  if (playTimer) { clearInterval(playTimer); playTimer = null; }
  if (viewer) { viewer.dispose(); viewer = null; }
}

export function renderExplorer(mount, itemId) {
  const item = getItem(itemId);
  if (!item) { location.hash = '#/sections'; return; }
  destroyExplorer();
  const cat = getCategory(item.cat);

  const railItems = categories.map(c => `
    <div class="rail-head-cat">${c.name}</div>
    ${c.items.map(it => `<a class="rail-item ${it.id === item.id ? 'active' : ''}" href="#/item/${it.id}"><span class="dot"></span><span>${it.name}</span></a>`).join('')}
  `).join('');

  mount.innerHTML = `
  <div class="wrap explorer">
    <aside class="pane rail">
      <div class="rail-head"><b>القطع</b><a href="#/section/${cat.id}">القسم</a></div>
      <div class="rail-list">${railItems}</div>
    </aside>

    <section class="pane stage">
      <div class="stage-top">
        <div>
          <div class="st-title">${item.name}</div>
          <div class="st-sub">${item.en} · ${item.origin} · أول استخدام ${item.first}</div>
        </div>
        <span class="spacer"></span>
        <select class="cmp-sel" id="itemSelect" aria-label="اختيار القطعة">
          ${categories.map(c => `<optgroup label="${c.name}">${c.items.map(it => `<option value="${it.id}" ${it.id === item.id ? 'selected' : ''}>${it.name}</option>`).join('')}</optgroup>`).join('')}
        </select>
      </div>
      <div class="canvas-wrap" id="stageCanvas">
        <div class="stage-tools">
          <button class="tool-btn on" id="btnReset" title="إعادة ضبط الكاميرا" aria-label="إعادة ضبط الكاميرا">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>
          </button>
          <button class="tool-btn on" id="btnSpin" title="دوران تلقائي" aria-label="دوران تلقائي">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5"/></svg>
          </button>
        </div>
        <div class="hint-badge">اسحب للتدوير · عجلة للتقريب</div>
      </div>
      <div class="stage-bottom">
        <div class="slider-row">
          <label for="explode">تفكيك</label>
          <input type="range" id="explode" min="0" max="100" value="0" />
          <output id="explodeVal">0%</output>
        </div>
        <div class="slider-row">
          <label for="section">مقطع عرضي</label>
          <input type="range" id="section" min="0" max="100" value="0" />
          <output id="sectionVal">0%</output>
        </div>
        <div class="layer-row" id="layerRow">${layerChips(item.parts)}</div>
      </div>
    </section>

    <aside class="pane info">
      <div class="tabs" role="tablist">
        <button class="tab active" data-tab="parts" role="tab">الأجزاء</button>
        <button class="tab" data-tab="how" role="tab">كيف يعمل</button>
        <button class="tab" data-tab="systems" role="tab">الأنظمة</button>
        <button class="tab" data-tab="specs" role="tab">المواصفات</button>
        <button class="tab" data-tab="sim" role="tab">المحاكاة</button>
      </div>
      <div class="tab-body" id="tabBody">${partsTab(item)}</div>
    </aside>
  </div>`;

  const smap = subMap(item);
  for (const p of item.parts) p.sub = smap[p.id] || [];
  const canvasWrap = mount.querySelector('#stageCanvas');
  viewer = new Viewer(canvasWrap);
  viewer.setModel(item.parts, { rotY: -0.55 });
  viewer.setAuto(true);

  const tabs = { parts: partsTab, how: stepsTab, systems: systemsTab, specs: specsTab, sim: simTab };
  const tabBody = mount.querySelector('#tabBody');
  mount.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
    mount.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    tabBody.innerHTML = tabs[t.dataset.tab](item);
    tabBody.scrollTop = 0;
    const k = t.dataset.tab;
    if (k === 'sim') wireSim(item);
    if (k === 'parts') wireParts();
    if (k === 'systems') wireSystems(item);
    if (k === 'how') wireFlows(item);
  }));

  function selectPart(id) {
    tabBody.querySelectorAll('.part').forEach(x => x.classList.toggle('sel', x.dataset.part === id));
    viewer.select(id);
  }

  function wireParts() {
    tabBody.querySelectorAll('.part').forEach(el => {
      el.addEventListener('click', () => selectPart(el.dataset.part));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
    });
  }
  wireParts();

  function wireSystems(it) {
    let active = null;
    tabBody.querySelectorAll('.subsys').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.sub;
        active = (active === id) ? null : id;
        tabBody.querySelectorAll('.subsys').forEach(x => x.classList.toggle('on', x.dataset.sub === active));
        viewer.setSubsystem(active);
      });
    });
  }

  function wireFlows(it) {
    tabBody.querySelectorAll('.flow-play').forEach(btn => {
      btn.addEventListener('click', () => {
        const flow = it.flows[Number(btn.dataset.flow)];
        const sec = btn.closest('.flow');
        const steps = [...sec.querySelectorAll('.step')];
        if (playTimer) { clearInterval(playTimer); playTimer = null; }
        let i = 0;
        btn.textContent = '⏸ إيقاف';
        const stop = () => { clearInterval(playTimer); playTimer = null; btn.textContent = '▶ تشغيل خطوة بخطوة'; steps.forEach(s => s.classList.remove('on')); viewer.highlight([]); };
        const tick = () => {
          if (i >= steps.length) { stop(); return; }
          steps.forEach(s => s.classList.remove('on'));
          const st = steps[i];
          st.classList.add('on');
          st.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          viewer.highlight((st.dataset.parts || '').split(',').filter(Boolean));
          i++;
        };
        btn.onclick = () => { stop(); btn.onclick = null; };
        tick();
        playTimer = setInterval(tick, 2600);
      });
    });
    tabBody.querySelectorAll('.step').forEach(s => s.addEventListener('click', () => {
      viewer.highlight((s.dataset.parts || '').split(',').filter(Boolean));
    }));
  }

  function wireSim(it) {
    const btn = tabBody.querySelector('#simToggle');
    const log = tabBody.querySelector('#simLog');
    if (!btn) return;
    let on = false;
    btn.addEventListener('click', () => {
      on = !on;
      btn.textContent = on ? 'إيقاف المحاكاة' : 'تشغيل المحاكاة';
      btn.classList.toggle('off', !on);
      viewer.setSim(on ? it.sim : null);
      log.textContent = on ? '▶ ' + it.sim.name + ' ...' : '';
    });
  }

  const ex = mount.querySelector('#explode');
  const exVal = mount.querySelector('#explodeVal');
  ex.addEventListener('input', () => {
    const v = ex.value / 100;
    viewer.setExplode(v);
    exVal.textContent = ex.value + '%';
    ex.style.setProperty('--p', ex.value + '%');
  });
  ex.style.setProperty('--p', '0%');

  const sec = mount.querySelector('#section');
  const secVal = mount.querySelector('#sectionVal');
  sec.addEventListener('input', () => {
    viewer.setSection(sec.value / 100);
    secVal.textContent = sec.value + '%';
    sec.style.setProperty('--p', sec.value + '%');
  });
  sec.style.setProperty('--p', '0%');

  mount.querySelectorAll('[data-layer]').forEach(btn => {
    btn.addEventListener('click', () => {
      const on = !btn.classList.contains('on');
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
      viewer.setLayer(btn.dataset.layer, on);
    });
  });

  mount.querySelector('#btnReset').addEventListener('click', () => viewer.resetView());
  const spinBtn = mount.querySelector('#btnSpin');
  spinBtn.addEventListener('click', () => {
    const on = !spinBtn.classList.contains('on');
    spinBtn.classList.toggle('on', on);
    viewer.setAuto(on);
  });

  mount.querySelector('#itemSelect').addEventListener('change', e => { location.hash = '#/item/' + e.target.value; });
}
