// BM25 over a small set of facts, for English and Arabic, with a refusal threshold.
const SATURATION = 1.2;
const LENGTH_WEIGHT = 0.75;
const MIN_COVERAGE = 0.6;
const SUPPORTING_SHARE = 0.6;

// Question words and verbs that say nothing about the topic. Arabic ones are written already folded.
const STOPWORDS = new Set((
  'a against an and any are as at be been by can could did do does for from had has have he her him his how i in into is it its me my of on or '
  + 'she so tell than that the their them they this to us use used uses using was we were what when which who why will with would you your '
  + 'about ever good know knows kind many much some mahmoud give show like really most now built build made make makes handle handles deal '
  + 'reduce reduced improve improved system systems '
  + 'في من التي الذي على الى عن ما ماذا هل هو هي كم اين كيف متى لماذا ان او و مع هذا هذه له عنده لديه محمود يعرف استخدم يستخدم كان اي احد شي بنى يبني بني خفض يتعامل نظام انظمه النظام'
).split(/\s+/));

const foldArabic = text => text
  .replace(/[\u064B-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

function stem(word) {
  if (/[\u0600-\u06FF]/.test(word)) {
    const bare = word.replace(/^(وال|بال|كال|فال|لل|ال)(?=.{3})/, '');
    return bare.replace(/(?<=.{3})(ات|ون|ين|تها|ته|ها|ه|ي)$/, '');
  }
  return word.length > 3 ? word.replace(/(ations?|ences?|ings?|ers?|ies|iar|ed|es|s|e|y)$/, '') : word;
}

// Words that frame a question more than they decide its topic; they count for less when ranking.
const FRAMING_WEIGHT = 0.25;
const FRAMING = new Set((
  'where experience familiar work working worked year project skill server tool background company team role '
  + 'خبره سنه سنوات مشروع مشاريع مشاريعه شغل مهارات لغه لغات'
).split(' ').map(stem));

export function tokenize(text) {
  const separated = foldArabic(text.toLowerCase()).replace(/و(?=[a-z])/g, ' ');
  return (separated.match(/[a-z0-9]+(?:\.[a-z0-9]+)*\+*|[\u0621-\u064A]+/g) ?? [])
    .filter(word => !STOPWORDS.has(word))
    .map(stem)
    .filter(word => !STOPWORDS.has(word));
}

function countTokens(tokens) {
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
}

export class FactIndex {
  constructor(facts) {
    this.entries = facts.map(fact => {
      const tokens = tokenize([fact.source.en, fact.source.ar, fact.text.en, fact.text.ar, fact.keywords].join(' '));
      return { fact, counts: countTokens(tokens), length: tokens.length };
    });
    this.averageLength = this.entries.reduce((sum, { length }) => sum + length, 0) / this.entries.length;
  }

  rarity(token) {
    const holders = this.entries.filter(({ counts }) => counts.has(token)).length;
    return Math.log(1 + (this.entries.length - holders + 0.5) / (holders + 0.5));
  }

  weight(token) {
    return this.rarity(token) * (FRAMING.has(token) ? FRAMING_WEIGHT : 1);
  }

  score({ counts, length }, weights) {
    let total = 0;
    for (const [token, weight] of weights) {
      const seen = counts.get(token) ?? 0;
      const norm = SATURATION * (1 - LENGTH_WEIGHT + (LENGTH_WEIGHT * length) / this.averageLength);
      total += (weight * seen * (SATURATION + 1)) / (seen + norm);
    }
    return total;
  }

  // Refuses unless the best fact covers enough of what was asked, counting rare words for more.
  search(question) {
    const weights = new Map(tokenize(question).map(token => [token, this.weight(token)]));
    const ranked = this.entries
      .map(entry => ({ ...entry, score: this.score(entry, weights) }))
      .filter(({ score }) => score > 0)
      .sort((first, second) => second.score - first.score);
    if (!ranked.length) return { ranked, answers: [], coverage: 0 };

    const best = ranked[0];
    const asked = [...weights.values()].reduce((sum, weight) => sum + weight, 0);
    const covered = [...weights].reduce((sum, [token, weight]) => sum + (best.counts.has(token) ? weight : 0), 0);
    const coverage = covered / asked;
    const answers = coverage < MIN_COVERAGE ? [] : ranked.filter(({ score }) => score >= best.score * SUPPORTING_SHARE).slice(0, 2);
    return { ranked, answers, coverage };
  }
}
