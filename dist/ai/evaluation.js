import { renderChoices } from '../shared/flow.js';
import { pick } from '../shared/preferences.js';

const rankOf = question => question.retrieved.findIndex(([article]) => question.expected.includes(article)) + 1;
const percent = share => `${Math.round(share * 100)}%`;
const PASS = 'pass';
const PARTIAL = 'partial';
const FAIL = 'fail';

function factsState(share) {
  if (share === 1) return PASS;
  return share === 0 ? FAIL : PARTIAL;
}

const CHECKS = [
  {
    label: { en: 'Found the article', ar: 'وجد المادة' }, score: '100%',
    summary: { en: 'Retrieval is solved on this set: the right article is always in the top five, and ranked first for 19 of 20.', ar: 'الاسترجاع محسوم في هذه المجموعة: المادة الصحيحة دائمًا ضمن أول خمس، والأولى في 19 من 20.' },
    applies: question => question.answerable,
    state: question => (rankOf(question) ? PASS : FAIL),
    verdict: question => ({ en: `The right article was ranked ${rankOf(question)} of 5.`, ar: `المادة الصحيحة في الترتيب ${rankOf(question)} من 5.` }),
  },
  {
    label: { en: 'Cited it', ar: 'استشهد بها' }, score: '60%',
    summary: { en: 'The weak point. The model has the right article in front of it, and still fails to cite it properly in 8 of 20 answers.', ar: 'نقطة الضعف. المادة الصحيحة أمام النموذج، ومع ذلك لا يستشهد بها كما يجب في 8 من 20 إجابة.' },
    applies: question => question.answerable,
    state: question => (question.cited ? PASS : FAIL),
    verdict: question => (question.cited
      ? { en: 'Passed the citation check.', ar: 'اجتاز فحص الاستشهاد.' }
      : { en: 'Failed the citation check.', ar: 'لم يجتز فحص الاستشهاد.' }),
  },
  {
    label: { en: 'Stated the facts', ar: 'ذكر الحقائق' }, score: '74%',
    summary: { en: 'Average share of the expected key facts that appear in the answer. It matches strings, so it misses paraphrases.', ar: 'متوسط ما ظهر في الإجابة من الحقائق المتوقعة. الفحص يطابق النصوص، فتفوته إعادة الصياغة.' },
    applies: question => question.answerable,
    state: question => factsState(question.facts),
    verdict: question => ({ en: `${percent(question.facts)} of the expected facts were found.`, ar: `ظهر ${percent(question.facts)} من الحقائق المتوقعة.` }),
  },
  {
    label: { en: 'Refused when it should', ar: 'امتنع حين يجب' }, score: '80%',
    summary: { en: 'Five questions have no answer in the Civil Code, such as the price of gold. The model refused four of them clearly.', ar: 'خمسة أسئلة لا إجابة لها في القانون المدني، مثل سعر الذهب. امتنع النموذج بوضوح عن أربعة منها.' },
    applies: question => !question.answerable,
    state: question => (question.refused ? PASS : FAIL),
    verdict: question => (question.refused
      ? { en: 'Refused, as it should.', ar: 'امتنع عن الإجابة كما يجب.' }
      : { en: 'Should have refused clearly, and did not.', ar: 'كان يجب أن يمتنع بوضوح ولم يفعل.' }),
  },
];
const STATE_NAMES = {
  [PASS]: { en: 'pass', ar: 'ناجح' },
  [PARTIAL]: { en: 'partly', ar: 'جزئي' },
  [FAIL]: { en: 'fail', ar: 'راسب' },
};
const LOAD_ERROR = {
  en: 'The results did not load. Reload the page, or read the full report on GitHub.',
  ar: 'لم تُحمّل النتائج. أعد تحميل الصفحة، أو اقرأ التقرير الكامل على GitHub.',
};

function element(tag, text, className = '') {
  const created = document.createElement(tag);
  created.textContent = text;
  created.className = className;
  created.dir = 'auto';
  return created;
}

function retrievedRow([article, score], expected) {
  const row = element('li', '', expected.includes(article) ? 'expected' : '');
  row.removeAttribute('dir');
  const bar = element('span', '', 'meter');
  bar.style.setProperty('--share', score);
  row.append(element('span', pick({ en: `Article ${article}`, ar: `المادة ${article}` })), bar, element('b', score.toFixed(2)));
  return row;
}

export async function startEvaluation() {
  const cells = document.getElementById('cells');
  const detail = document.getElementById('detail');
  const summary = document.getElementById('check-summary');
  const response = await fetch('evaluation.json');
  if (!response.ok) {
    summary.textContent = pick(LOAD_ERROR);
    return;
  }
  const questions = await response.json();
  let check = CHECKS[1];
  let selected = questions[1];

  const showDetail = () => {
    const retrieved = document.createElement('ol');
    retrieved.append(...selected.retrieved.map(result => retrievedRow(result, selected.expected)));
    const verdict = element('p', pick(check.verdict(selected)), `verdict ${check.state(selected)}`);
    const timing = element('small', pick({ en: `Answered in ${selected.seconds} s`, ar: `زمن الإجابة ${selected.seconds} ثانية` }));
    detail.replaceChildren(element('h3', selected.question), retrieved, element('blockquote', selected.answer), verdict, timing);
  };
  const showCells = () => {
    cells.replaceChildren(...questions.map((question, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.textContent = index + 1;
      cell.disabled = !check.applies(question);
      cell.setAttribute('aria-pressed', String(question === selected));
      if (!cell.disabled) {
        const state = check.state(question);
        cell.className = state;
        cell.setAttribute('aria-label', `${index + 1}: ${question.question} (${pick(STATE_NAMES[state])})`);
      }
      cell.addEventListener('click', () => {
        selected = question;
        for (const other of cells.children) other.setAttribute('aria-pressed', String(other === cell));
        showDetail();
      });
      return cell;
    }));
  };
  const showCheck = () => {
    document.getElementById('check-score').textContent = check.score;
    summary.textContent = pick(check.summary);
    if (!check.applies(selected)) selected = questions.find(question => check.applies(question) && check.state(question) === FAIL) ?? questions.find(check.applies);
    showCells();
    showDetail();
  };
  const render = () => {
    renderChoices(document.getElementById('checks'), CHECKS, { selected: check, onSelect: choice => { check = choice; showCheck(); } });
    showCheck();
  };

  render();
  document.addEventListener('languagechange', render);
}
