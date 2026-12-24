import { pick } from '../shared/preferences.js';

const LOOP_COUNT = 8;
const SLOW_TOTAL = 116;
const FIXED_TOTAL = 19;

const NAMES = {
  access: { en: 'Permission check', ar: 'فحص الصلاحيات' },
  plan: { en: 'Supervisor plans', ar: 'المشرف يخطط' },
  query: { en: 'Trading agent queries', ar: 'وكيل التداول يستعلم' },
  replan: { en: 'Supervisor plans again', ar: 'المشرف يخطط من جديد' },
  requery: { en: 'Trading agent, same query', ar: 'وكيل التداول، الاستعلام نفسه' },
  check: { en: 'SQL check', ar: 'فحص SQL' },
  answer: { en: 'Write the answer', ar: 'كتابة الإجابة' },
};
const HINTS = {
  access: { en: 'One second, once. Keep looking.', ar: 'ثانية واحدة، مرة واحدة. واصل البحث.' },
  plan: { en: 'Three seconds to choose an agent is fair, and it happens once. Keep looking.', ar: 'ثلاث ثوانٍ لاختيار وكيل زمن معقول، ويحدث مرة واحدة. واصل البحث.' },
  query: { en: 'This query does its job in six seconds. Look at what happens after it.', ar: 'هذا الاستعلام أدى عمله في ست ثوانٍ. انظر إلى ما بعده.' },
  check: { en: 'The safety check costs one second. Keep it, and keep looking.', ar: 'فحص الأمان يكلف ثانية واحدة. أبقِ عليه وواصل البحث.' },
  answer: { en: 'Writing the answer is slow, but it is real work. Keep looking.', ar: 'كتابة الإجابة بطيئة لكنها عمل حقيقي. واصل البحث.' },
};
const FOUND = {
  en: 'That is it. The agent hit a dead end and went back to the supervisor, which sent it the same query again, eight times. Now remove the loop.',
  ar: 'هذه هي المشكلة. وصل الوكيل إلى طريق مسدود وعاد إلى المشرف، فأرسله بالاستعلام نفسه ثماني مرات. الآن أزل الحلقة.',
};
const PROMPT = { en: 'Pick the step you would blame.', ar: 'اختر الخطوة التي تراها سبب البطء.' };
const RESOLVED = {
  en: 'Same question, same answer, 19 seconds. Each question also became 12.5x cheaper.',
  ar: 'السؤال نفسه والإجابة نفسها في 19 ثانية. وأصبح كل سؤال أرخص 12.5 مرة.',
};
const ACTIONS = {
  remove: { en: 'Remove the loop', ar: 'أزل الحلقة' },
  restore: { en: 'Bring the loop back', ar: 'أعد الحلقة' },
};

const step = (kind, seconds) => ({ kind, seconds, looping: kind === 'replan' || kind === 'requery' });
const LOOP = Array.from({ length: LOOP_COUNT }, (_, round) => [step('replan', round === 0 ? 5 : 4), step('requery', 8)]).flat();
const OPENING = [step('access', 1), step('plan', 3), step('query', 6)];
const SLOW_STEPS = [...OPENING, ...LOOP, step('check', 1), step('answer', 8)];

function placeRows(rows, isFixed) {
  let start = 0;
  rows.forEach((row, index) => {
    const { seconds, looping } = SLOW_STEPS[index];
    row.style.setProperty('--start', start / SLOW_TOTAL);
    row.style.setProperty('--length', seconds / SLOW_TOTAL);
    const removed = isFixed && looping;
    row.classList.toggle('removed', removed);
    row.disabled = removed;
    if (!removed) start += seconds;
  });
}

export function startTrace() {
  const list = document.getElementById('spans');
  const message = document.getElementById('trace-message');
  const total = document.getElementById('trace-total');
  const action = document.getElementById('trace-action');
  let rows = [];
  let isFixed = false;

  const show = () => {
    placeRows(rows, isFixed);
    total.textContent = pick({ en: `${isFixed ? FIXED_TOTAL : SLOW_TOTAL} s`, ar: `${isFixed ? FIXED_TOTAL : SLOW_TOTAL} ثانية` });
    total.classList.toggle('slow', !isFixed);
    action.textContent = pick(isFixed ? ACTIONS.restore : ACTIONS.remove);
  };
  const accuse = (row, { kind, looping }) => {
    rows.forEach((other, index) => other.classList.toggle('blamed', looping ? SLOW_STEPS[index].looping : other === row));
    message.textContent = pick(looping ? FOUND : HINTS[kind]);
    if (looping) action.hidden = false;
  };
  const render = () => {
    rows = SLOW_STEPS.map(span => {
      const row = document.createElement('button');
      row.type = 'button';
      const name = document.createElement('span');
      name.textContent = pick(NAMES[span.kind]);
      const bar = document.createElement('i');
      const seconds = document.createElement('b');
      seconds.textContent = pick({ en: `${span.seconds} s`, ar: `${span.seconds} ث` });
      row.append(name, bar, seconds);
      row.addEventListener('click', () => accuse(row, span));
      return row;
    });
    list.replaceChildren(...rows);
    message.textContent = pick(isFixed ? RESOLVED : PROMPT);
    show();
  };

  action.addEventListener('click', () => {
    isFixed = !isFixed;
    rows.forEach(row => row.classList.remove('blamed'));
    message.textContent = pick(isFixed ? RESOLVED : PROMPT);
    show();
  });
  render();
  document.addEventListener('languagechange', render);
}
