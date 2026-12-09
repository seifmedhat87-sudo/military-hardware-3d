import { Viewer } from './engine.js';
import { getItem } from '../data/index.js';

/* عرض افتتاحي سينمائي: المقاتلة تخرج من الضلمة، الكاميرا تلف حواليها، ثم تدخل جوّاها */
const STAGES = [
  { t: 0,    name: 'الضلمة' },
  { t: 2.2,  name: 'ظهور' },
  { t: 5.2,  name: 'دوران' },
  { t: 9.2,  name: 'اقتراب' },
  { t: 12.4, name: 'الداخل' },
  { t: 16.4, name: 'الختام' },
];
const DURATION = 20;

const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (time, a, b) => clamp01((time - a) / (b - a));

export function playCinema(onDone) {
  const item = getItem('f22');
  const overlay = document.createElement('div');
  overlay.className = 'cinema';
  overlay.innerHTML = `
    <div class="cinema-stage" id="cinemaStage"></div>
    <div class="cinema-vignette"></div>
    <div class="cinema-top">
      <span class="cinema-rec"><i></i>عرض الافتتاح</span>
      <button class="cinema-skip" id="cinemaSkip">تخطّي العرض ✕</button>
    </div>
    <div class="cinema-labels" id="cinemaLabels">
      <span data-at="3.4">هيكل F-22 رابتور</span>
      <span data-at="6.2">رادار AESA — يمسح دون أن يتحرك</span>
      <span data-at="9.4">محركان بدفع موجّه</span>
      <span data-at="12.8">مقطع عرضي: نرى الداخل</span>
      <span data-at="15.2">31 جزءًا · كل جزء له وظيفة</span>
    </div>
    <div class="cinema-title" id="cinemaTitle">
      <b>منصة العتاد</b>
      <span>افتح القطعة. افهم الأجزاء. شوف طريقة العمل.</span>
      <div class="cinema-cta">
        <button class="btn primary" id="cinemaEnter">ادخل المنصة</button>
        <button class="btn ghost" id="cinemaReplay">أعد العرض</button>
      </div>
    </div>
    <div class="cinema-bar"><i id="cinemaProg"></i></div>`;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  const stage = overlay.querySelector('#cinemaStage');
  const v = new Viewer(stage);
  v.setModel(item.parts, { rotY: -0.9 });
  v.setAuto(false);
  v.grid.visible = true;
  v.grid.material.opacity = 0;
  v.renderer.toneMappingExposure = 0.05;
  const cam = v.camera;
  const asp = stage.clientWidth / Math.max(1, stage.clientHeight);
  const wide = asp < 1 ? Math.min(2.6, 1.15 / asp) : 1;
  const base = { r: v.orbit.tRadius * wide, phi: v.orbit.tPhi, theta: v.orbit.tTheta };
  v.orbit.tRadius = base.r * 2.1;
  v.orbit.tPhi = 1.35;
  v.orbit.apply(true);

  const prog = overlay.querySelector('#cinemaProg');
  const labels = [...overlay.querySelectorAll('.cinema-labels span')];
  const title = overlay.querySelector('#cinemaTitle');
  let raf = 0, start = performance.now(), done = false;

  function finish(skipped) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    overlay.classList.add('out');
    document.body.style.overflow = '';
    setTimeout(() => { v.dispose(); overlay.remove(); }, 620);
    if (onDone) onDone(skipped);
  }

  overlay.querySelector('#cinemaSkip').addEventListener('click', () => finish(true));
  overlay.querySelector('#cinemaEnter').addEventListener('click', () => finish(false));
  overlay.querySelector('#cinemaReplay').addEventListener('click', () => { finish(true); setTimeout(() => playCinema(onDone), 700); });
  const onKey = e => { if (e.key === 'Escape') finish(true); };
  window.addEventListener('keydown', onKey);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const time = (now - start) / 1000;
    const p = clamp01(time / DURATION);

    // 0-2.2 ضلمة → ظهور
    const appear = ease(seg(time, 0.4, 3.2));
    v.renderer.toneMappingExposure = lerp(0.05, 1.08, appear);
    v.grid.material.opacity = lerp(0, 0.45, ease(seg(time, 3.0, 7.0)));

    // 2.2-9.2 دوران حول الطائرة
    const orbitIn = ease(seg(time, 2.2, 9.2));
    v.orbit.tRadius = lerp(base.r * 2.1, base.r * 1.05, ease(seg(time, 1.4, 7.4)));
    v.orbit.tPhi = lerp(1.35, base.phi, ease(seg(time, 1.4, 6.0)));
    v.orbit.tTheta = base.theta + orbitIn * Math.PI * 1.15;
    v.orbit.apply(false);

    // 9.2-12.4 اقتراب من المقدمة
    const close = ease(seg(time, 9.2, 12.4));
    if (close > 0) {
      v.orbit.tRadius = lerp(base.r * 1.05, base.r * 0.5, close);
      v.orbit.tTheta = base.theta + Math.PI * 1.15 - close * 0.9;
      v.orbit.tPhi = lerp(base.phi, 1.25, close);
    }

    // 12.4-16.4 مقطع عرضي يكشف الداخل
    const inside = ease(seg(time, 12.4, 15.6));
    v.setSection(inside * 0.62);
    v.orbit.tRadius = lerp(base.r * 0.5, base.r * 0.46, seg(time, 12.4, 16.4));

    // 16.4-20 ختام: رجوع وتخفيف
    const out = ease(seg(time, 16.4, 19.6));
    v.orbit.tRadius = lerp(v.orbit.tRadius, base.r * 1.15, out * 0.5);
    v.orbit.tTheta += 0.0016;
    v.setSection(inside * 0.62 * (1 - out * 0.9));

    labels.forEach(el => {
      const at = Number(el.dataset.at);
      el.classList.toggle('on', time >= at && time < at + 3.1);
    });
    title.classList.toggle('on', time > 17.4);
    prog.style.width = (p * 100).toFixed(2) + '%';
    if (time > DURATION + 0.4) finish(false);
  }
  raf = requestAnimationFrame(frame);

  const cleanupKey = () => window.removeEventListener('keydown', onKey);
  const origFinish = finish;
  return () => { cleanupKey(); origFinish(true); };
}
