import { renderChoices, whenFirstSeen } from '../shared/flow.js';
import { pick } from '../shared/preferences.js';
import { addWire, routeWire } from '../shared/wires.js';

const field = (key, en, ar, shown, extracted) => ({ key, label: { en, ar }, shown, extracted });

const DOCUMENTS = [
  {
    label: { en: 'Audited financials', ar: 'القوائم المالية المدققة' }, type: 'audited_financials',
    subtitle: { en: 'Sample Trading Co., year ended 31 December', ar: 'شركة تجارية افتراضية، السنة المنتهية في 31 ديسمبر' },
    fields: [
      field('revenue', 'Revenue', 'الإيرادات', '48,200,000', 48200000),
      field('net_profit', 'Net profit', 'صافي الربح', '6,150,000', 6150000),
      field('total_liabilities', 'Total liabilities', 'إجمالي الالتزامات', '19,400,000', 19400000),
      field('total_equity', 'Total equity', 'إجمالي حقوق الملكية', '27,900,000', 27900000),
    ],
  },
  {
    label: { en: 'Bank statement', ar: 'كشف الحساب' }, type: 'bank_statement',
    subtitle: { en: 'Current account, January to June', ar: 'حساب جارٍ، يناير إلى يونيو' },
    fields: [
      field('total_credits', 'Total credits', 'إجمالي الإيداعات', '22,840,000', 22840000),
      field('total_debits', 'Total debits', 'إجمالي السحوبات', '21,310,000', 21310000),
      field('lowest_balance', 'Lowest balance', 'أدنى رصيد', '184,500', 184500),
      field('returned_cheques', 'Returned cheques', 'شيكات مرتجعة', '2', 2),
    ],
  },
  {
    label: { en: 'Credit report', ar: 'التقرير الائتماني' }, type: 'credit_report',
    subtitle: { en: 'Commercial credit file', ar: 'ملف ائتماني تجاري' },
    fields: [
      field('active_facilities', 'Active facilities', 'تسهيلات قائمة', '5', 5),
      field('total_exposure', 'Total exposure', 'إجمالي المديونية', '12,600,000', 12600000),
      field('past_due_amount', 'Past due', 'مبالغ متأخرة', '0', 0),
      field('defaults', 'Defaults', 'حالات تعثر', '0', 0),
    ],
  },
  {
    label: { en: 'Shareholders', ar: 'المساهمون' }, type: 'shareholders',
    subtitle: { en: 'Extract from the articles of association', ar: 'مستخرج من عقد التأسيس' },
    fields: [
      field('shareholder_count', 'Shareholders', 'عدد المساهمين', '3', 3),
      field('largest_share_percent', 'Largest share', 'أكبر حصة', '55%', 55),
      field('paid_up_capital', 'Paid-up capital', 'رأس المال المدفوع', '10,000,000', 10000000),
      field('founded_year', 'Founded', 'سنة التأسيس', '2011', 2011),
    ],
  },
];

function element(tag, text, className = '') {
  const created = document.createElement(tag);
  created.textContent = text;
  created.className = className;
  return created;
}

function sheetRow({ label, shown }) {
  const row = document.createElement('button');
  row.type = 'button';
  row.append(element('span', pick(label)), element('b', shown));
  return row;
}

function jsonLine({ key, extracted }, index, fields) {
  const line = element('div', '', 'field');
  line.style.setProperty('--row', index);
  line.append(element('span', `"${key}": `), element('i', String(extracted)), index < fields.length - 1 ? ',' : '');
  return line;
}

export function startReader() {
  const stage = document.querySelector('.reader-stage');
  const sheet = document.getElementById('sheet');
  const json = document.getElementById('json');
  const wire = addWire(stage.querySelector('.wires'));
  wire.classList.add('live');
  let current = DOCUMENTS[0];
  let linked = [];

  const connect = pair => {
    linked.forEach(part => part.classList.remove('on'));
    pair.forEach(part => part.classList.add('on'));
    linked = pair;
    routeWire(wire, ...pair);
  };

  const showDocument = () => {
    const rows = current.fields.map(sheetRow);
    const lines = current.fields.map(jsonLine);
    sheet.replaceChildren(element('h3', pick(current.label)), element('p', pick(current.subtitle)), ...rows);
    json.replaceChildren(element('div', '{'), element('div', `  "analysis": "${current.type}",`, 'field'), ...lines, element('div', '}'));
    json.children[1].style.setProperty('--row', -1);
    rows.forEach((row, index) => {
      const pair = [row, lines[index]];
      for (const part of pair) part.addEventListener('pointerenter', () => connect(pair));
      row.addEventListener('focus', () => connect(pair));
      row.addEventListener('click', () => connect(pair));
    });
    connect([rows[0], lines[0]]);
  };

  const scan = () => {
    stage.classList.remove('scanning');
    void stage.offsetWidth; // forces a reflow so the scan animation restarts
    stage.classList.add('scanning');
  };
  const render = () => {
    renderChoices(document.getElementById('documents'), DOCUMENTS, {
      selected: current,
      onSelect: choice => { current = choice; showDocument(); scan(); },
    });
    showDocument();
  };

  render();
  whenFirstSeen(stage, scan);
  new ResizeObserver(() => routeWire(wire, ...linked)).observe(stage);
  document.addEventListener('languagechange', render);
}
