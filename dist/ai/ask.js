import { pick } from '../shared/preferences.js';
import { FACTS } from './profile.js';
import { FactIndex, tokenize } from './search.js';

const SHOWN_RESULTS = 5;
const SUGGESTIONS = [
  { en: 'How does he evaluate RAG?', ar: 'كيف يقيّم أنظمة RAG؟' },
  { en: 'Does he know Kubernetes?', ar: 'هل يعرف Kubernetes؟' },
  { en: 'How does he stop prompt injection?', ar: 'كيف يحمي النظام من الهجمات؟' },
  { en: 'What is his favourite football team?', ar: 'ما فريقه المفضل؟' },
];
const REFUSAL = {
  en: 'The CV does not say. I would rather refuse than guess, so ask Mahmoud directly by email.',
  ar: 'السيرة الذاتية لا تذكر ذلك. الرفض أفضل من التخمين، فاسأل محمود مباشرة بالبريد.',
};

function element(tag, text, className = '') {
  const created = document.createElement(tag);
  created.textContent = text;
  created.className = className;
  return created;
}

// Splits on whitespace so each word can be compared with the question in its searchable form.
function withMatches(text, asked) {
  return text.split(/(\s+)/).map(word => {
    const matches = tokenize(word).some(token => asked.has(token));
    return matches ? element('mark', word) : word;
  });
}

function resultRow({ fact, score }, { best, asked, used }) {
  const row = element('li', '', used ? 'used' : '');
  const bar = element('span', '', 'meter');
  bar.style.setProperty('--share', score / best);
  const line = element('p', '');
  line.append(...withMatches(pick(fact.text), asked));
  row.append(element('b', score.toFixed(1)), bar, element('small', pick(fact.source)), line);
  return row;
}

export function startAsk() {
  const index = new FactIndex(FACTS);
  const form = document.getElementById('ask-form');
  const input = document.getElementById('question');
  const results = document.getElementById('results');
  const answer = document.getElementById('answer');
  const suggestions = document.getElementById('suggestions');

  const showAnswer = answers => {
    answer.classList.toggle('refused', !answers.length);
    if (!answers.length) {
      answer.replaceChildren(element('p', pick(REFUSAL)));
      return;
    }
    answer.replaceChildren(...answers.map(({ fact }) => {
      const paragraph = element('p', pick(fact.text));
      paragraph.append(' ', element('cite', pick(fact.source)));
      return paragraph;
    }));
  };
  const ask = question => {
    const { ranked, answers } = index.search(question);
    const asked = new Set(tokenize(question));
    const used = new Set(answers.map(({ fact }) => fact));
    results.replaceChildren(...ranked.slice(0, SHOWN_RESULTS).map(entry => resultRow(entry, { best: ranked[0].score, asked, used: used.has(entry.fact) })));
    results.classList.toggle('empty', !ranked.length);
    showAnswer(answers);
  };
  const render = () => {
    suggestions.replaceChildren(...SUGGESTIONS.map(suggestion => {
      const button = element('button', pick(suggestion));
      button.type = 'button';
      button.addEventListener('click', () => {
        input.value = pick(suggestion);
        ask(input.value);
      });
      return button;
    }));
    input.value = pick(SUGGESTIONS[0]);
    ask(input.value);
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    ask(input.value);
  });
  render();
  document.addEventListener('languagechange', render);
}
