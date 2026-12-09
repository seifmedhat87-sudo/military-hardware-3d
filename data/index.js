import { fighters } from './fighters.js';
import { drones } from './drones.js';
import { missiles } from './missiles.js';
import { airdefense } from './airdefense.js';
import { armor } from './armor.js';
import { naval } from './naval.js';
import { systems } from './systems.js';
import { S } from './sources.js';
import { deepFighters } from './deep-fighters.js';

for (const it of fighters.items) {
  const d = deepFighters[it.id];
  if (d) { it.parts = it.parts.concat(d.parts); it.subsystems = d.subsystems; it.flows = d.flows; }
}
for (const c of [fighters, drones, missiles, airdefense, armor, naval, systems]) {
  for (const it of c.items) {
    it.sources = S[it.id] || [];
    it.specs = it.specs.map(sp => (sp.length > 2 ? sp : [sp[0], sp[1], 0]));
    it.subsystems = it.subsystems || [];
    it.flows = it.flows || [];
  }
}
export const categories = [fighters, drones, missiles, airdefense, armor, naval, systems];

export const allItems = categories.flatMap(c => c.items.map(it => ({ ...it, cat: c.id, catName: c.name })));

export function getItem(id) { return allItems.find(i => i.id === id); }
export function getCategory(id) { return categories.find(c => c.id === id); }
export const totalParts = allItems.reduce((n, i) => n + i.parts.length, 0);

export const principles = [
  {
    id: 'thrust', title: 'الدفع', en: 'Thrust',
    desc: 'المحرك لا "يدفع" الطائرة بقدميه: يرمي كتلة هواء للخلف بسرعة عالية، فيرد الهواء بدفعة للأمام بنفس المقدار. الدفع = كتلة الهواء × التغيّر في سرعته.',
    slider: { label: 'سرعة العادم', min: 300, max: 900, value: 600, unit: 'م/ث' },
    insight: 'زيادة سرعة العادم ترفع الدفع، لكنها ترفع الحرارة والوقود أيضًا. لهذا المحركات الحديثة تسحب كتلة أكبر بسرعة أقل بدل كتلة صغيرة بسرعة هائلة.',
  },
  {
    id: 'lift', title: 'الرفع', en: 'Lift',
    desc: 'الجناح يحرف الهواء للأسفل، فيرد الهواء برفع للأعلى. زاوية الهجوم تزيد الرفع حتى نقطة حرجة، بعدها ينفصل الهواء ويهبط الرفع فجأة: الانهيار (Stall).',
    slider: { label: 'زاوية الهجوم', min: -2, max: 24, value: 6, unit: '°' },
    insight: 'أقصى رفع ليس عند أقصى زاوية. بعد نحو 15–18° ينفصل التدفق ويسقط الرفع بينما يرتفع السحب بشدة.',
  },
  {
    id: 'radar', title: 'الرادار', en: 'Radar',
    desc: 'الرادار يرسل نبضة ويرصد الصدى. المدى لا يتناسب خطيًا مع حجم الهدف: مدى الكشف يتناسب تقريبًا مع الجذر الرابع للمقطع الراداري، فتصغير البصمة 16 مرة يقلل المدى إلى النصف.',
    slider: { label: 'المقطع الراداري', min: 0.01, max: 10, value: 1, unit: 'م²' },
    insight: 'لهذا التخفي يعني "تقريب المسافة" لا الاختفاء: تقليل البصمة 100 مرة يقلل مدى كشف الرادار نحو 3 أضعاف فقط، لكنه يمنحك من يرى أولًا.',
  },
  {
    id: 'heat', title: 'الحرارة', en: 'Infrared',
    desc: 'كل جسم ساخن يشعّ أشعة تحت حمراء. محرك نفاث يعمل يترك توقيعًا حراريًا واضحًا، وحساس حراري يستطيع رؤيته من مسافة أكبر بكثير عندما ترتفع حرارة العادم.',
    slider: { label: 'حرارة العادم', min: 300, max: 1000, value: 650, unit: '°م' },
    insight: 'خلط العادم بهواء بارد يقلل التوقيع الحراري، ولهذا تُصمم الفوهات المسطحة ومجاري التبريد.',
  },
  {
    id: 'signature', title: 'التوقيع', en: 'Signature',
    desc: 'الموجة الرادارية ترتد عن السطح. سطح عمودي يعيدها إلى الرادار، وسطح مائل يشتتها في اتجاه آخر. التخفي في جوهره هندسة: أين تذهب الموجة بعد الاصطدام؟',
    slider: { label: 'زاوية ميل السطح', min: 0, max: 70, value: 30, unit: '°' },
    insight: 'الحواف المتوازية والزوايا المائلة توجّه الانعكاس بعيدًا عن الرادار. لكن أي فتحة أو باب غير مسنّن يعيد الانعكاس القوي.',
  },
];
