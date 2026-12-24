import { Flow, renderChoices, whenFirstSeen } from '../shared/flow.js';

const WIRES = [
  ['queue', 'read'], ['read', 'validate'], ['validate', 'decide'], ['decide', 'reviewer'], ['validate', 'dead'],
];
const RECEIVED = { node: 'queue', log: { en: 'claim 2041 received', ar: 'وصلت المطالبة 2041' } };
const READ = { wire: ['queue', 'read'], log: { en: 'handwritten prescription read: 2 medicines', ar: 'قُرئت وصفة بخط اليد: دواءان' } };
const VALIDATED = { wire: ['read', 'validate'], log: { en: 'medicines fit the diagnosis', ar: 'الأدوية تناسب التشخيص' } };
const CRASHED = { wire: ['read', 'validate'], tone: 'bad', log: { en: 'worker crashed, claim goes back to the queue', ar: 'تعطل العامل، والمطالبة تعود إلى الطابور' } };
const DECIDED = { wire: ['validate', 'decide'], log: { en: 'rules passed: approve', ar: 'اجتازت القواعد: موافقة' } };
const REVIEWABLE = { wire: ['decide', 'reviewer'], tone: 'good', log: { en: 'decision open to the reviewer', ar: 'القرار متاح للمراجع' } };
const FINISH = [READ, VALIDATED, DECIDED, REVIEWABLE];
const retry = attempt => ({ node: 'queue', log: { en: `retry ${attempt}`, ar: `إعادة المحاولة ${attempt}` } });

const SCENARIOS = [
  {
    label: { en: 'Send a claim', ar: 'أرسل مطالبة' },
    steps: [RECEIVED, ...FINISH],
    outcome: { en: 'Approved. A human reviewer can still override the decision.', ar: 'تمت الموافقة. وما زال المراجع البشري يستطيع تغيير القرار.' },
  },
  {
    label: { en: 'Crash the worker halfway', ar: 'عطّل العامل في المنتصف' },
    hostile: true,
    steps: [RECEIVED, READ, CRASHED, retry(1), ...FINISH],
    outcome: { en: 'The claim went back to the queue and finished on the first retry.', ar: 'عادت المطالبة إلى الطابور واكتملت في أول إعادة محاولة.' },
  },
  {
    label: { en: 'Send the same claim twice', ar: 'أرسل المطالبة نفسها مرتين' },
    steps: [RECEIVED, ...FINISH, { node: 'queue', log: { en: 'claim 2041 again: already processed, skipped', ar: 'المطالبة 2041 من جديد: عولجت من قبل، تم تخطيها' } }],
    outcome: { en: 'Processed once. The duplicate was recognised and skipped.', ar: 'عولجت مرة واحدة. تعرّف النظام على النسخة المكررة وتخطاها.' },
  },
  {
    label: { en: 'Make every retry fail', ar: 'أفشل كل المحاولات' },
    hostile: true,
    steps: [RECEIVED, READ, CRASHED, retry(1), READ, CRASHED, retry(2), READ, CRASHED, { wire: ['validate', 'dead'], tone: 'bad', log: { en: 'out of retries, moved to the dead-letter queue', ar: 'انتهت المحاولات، نُقلت إلى طابور الرسائل المتعثرة' } }],
    outcome: { en: 'Not decided, and not lost. The claim is held for someone to inspect.', ar: 'لم يصدر قرار، ولم تضع المطالبة. هي محفوظة ليفحصها شخص.' },
  },
];

export function startHakeem() {
  const demo = document.getElementById('hakeem');
  const flow = new Flow(demo, WIRES);
  let scenario = SCENARIOS[0];

  const send = () => flow.run(scenario);
  const render = () => renderChoices(document.getElementById('claims'), SCENARIOS, {
    selected: scenario,
    onSelect: choice => { scenario = choice; send(); },
  });

  render();
  whenFirstSeen(demo, () => {
    send();
    document.addEventListener('languagechange', send);
  });
  document.addEventListener('languagechange', () => { render(); flow.route(); });
}
