import { LEGIT_CATEGORY } from '../data/categories';

/**
 * Motore di selezione adattiva, separato dall'interfaccia e testabile.
 *
 * Regole:
 * - la sessione ha una dimensione fissa (10 di default);
 * - almeno il 30% dei messaggi e' legittimo;
 * - le categorie con piu' errori ricevono piu' peso;
 * - la categoria piu' debole viene inclusa con almeno 2 messaggi
 *   (quando ci sono abbastanza messaggi disponibili).
 */

const DEFAULT_SIZE = 10;
const DEFAULT_MIN_LEGIT_RATIO = 0.3;

export function getCategoryErrorRate(stat) {
  if (!stat || !stat.attempts) {
    return 0;
  }
  return Math.max(0, Math.min(1, stat.errors / stat.attempts));
}

function shuffle(items, rng) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function groupBy(items, key) {
  return items.reduce((groups, item) => {
    const value = item[key];
    if (!groups[value]) {
      groups[value] = [];
    }
    groups[value].push(item);
    return groups;
  }, {});
}

function pickDiverseByChannel(messages, count, rng) {
  const groups = groupBy(messages, 'canale');
  const channelOrder = shuffle(Object.keys(groups), rng);
  const queues = {};
  channelOrder.forEach((channel) => {
    queues[channel] = shuffle(groups[channel], rng);
  });

  const picked = [];
  let added = true;

  while (picked.length < count && added) {
    added = false;
    channelOrder.forEach((channel) => {
      if (picked.length < count && queues[channel].length > 0) {
        picked.push(queues[channel].shift());
        added = true;
      }
    });
  }

  return picked;
}

function categoryWeight(categoryId, categoryStats) {
  const stat = categoryStats[categoryId];
  const errorRate = getCategoryErrorRate(stat);
  const errors = stat?.errors ?? 0;
  const attempts = stat?.attempts ?? 0;

  let weight = 1 + errorRate * 8;
  if (errors > 0) {
    weight += Math.min(errors, 3) * 0.45;
  }
  if (attempts === 0) {
    weight *= 0.92;
  }

  return weight;
}

function pickWeightedScams(messages, count, categoryStats, rng) {
  const picked = [];
  const pool = [...messages];

  while (picked.length < count && pool.length > 0) {
    const groupSizes = pool.reduce((sizes, message) => {
      sizes[message.categoria] = (sizes[message.categoria] ?? 0) + 1;
      return sizes;
    }, {});

    const weights = pool.map((message) => {
      const weight = categoryWeight(message.categoria, categoryStats);
      return weight / Math.max(1, groupSizes[message.categoria]);
    });

    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let cursor = rng() * total;
    let selectedIndex = weights.length - 1;

    for (let index = 0; index < weights.length; index += 1) {
      cursor -= weights[index];
      if (cursor <= 0) {
        selectedIndex = index;
        break;
      }
    }

    picked.push(pool[selectedIndex]);
    pool.splice(selectedIndex, 1);
  }

  return picked;
}

export function selectSessionMessages(messages, categoryStats = {}, options = {}) {
  const size = options.size ?? DEFAULT_SIZE;
  const minLegitRatio = options.minLegitRatio ?? DEFAULT_MIN_LEGIT_RATIO;
  const rng = options.rng ?? Math.random;

  if (!Array.isArray(messages) || messages.length === 0) {
    return [];
  }

  const legitMessages = messages.filter((message) => !message.eTruffa);
  const scamMessages = messages.filter((message) => message.eTruffa);

  const legitStat = categoryStats[LEGIT_CATEGORY];
  const legitErrorRate = getCategoryErrorRate(legitStat);

  let legitTarget = Math.max(1, Math.ceil(size * minLegitRatio));
  if (legitErrorRate >= 0.35) {
    legitTarget += 1;
  }
  legitTarget = Math.min(legitTarget, legitMessages.length, size);

  let scamTarget = Math.min(size - legitTarget, scamMessages.length);
  legitTarget = Math.min(legitMessages.length, size - scamTarget);

  const legitPicked = pickDiverseByChannel(legitMessages, legitTarget, rng);

  const scamGroups = groupBy(scamMessages, 'categoria');
  const weakCategories = Object.entries(categoryStats)
    .filter(
      ([categoryId, stat]) =>
        categoryId !== LEGIT_CATEGORY && stat?.errors > 0 && stat?.attempts > 0
    )
    .map(([categoryId, stat]) => ({
      categoryId,
      errorRate: getCategoryErrorRate(stat),
      errors: stat.errors,
      attempts: stat.attempts,
    }))
    .sort(
      (first, second) =>
        second.errorRate - first.errorRate ||
        second.errors - first.errors ||
        second.attempts - first.attempts
    );

  const forcedIds = new Set();
  const forced = [];
  let remainingScams = scamTarget;

  weakCategories.slice(0, 4).forEach((weak, index) => {
    if (remainingScams <= 0) {
      return;
    }
    const available = (scamGroups[weak.categoryId] ?? []).filter(
      (message) => !forcedIds.has(message.id)
    );
    if (available.length === 0) {
      return;
    }
    const targetForCategory = Math.min(
      index === 0 ? 2 : 1,
      available.length,
      remainingScams
    );
    shuffle(available, rng)
      .slice(0, targetForCategory)
      .forEach((message) => {
        forced.push(message);
        forcedIds.add(message.id);
        remainingScams -= 1;
      });
  });

  const remainingPool = scamMessages.filter((message) => !forcedIds.has(message.id));
  const weighted = pickWeightedScams(remainingPool, remainingScams, categoryStats, rng);

  const pickedIds = new Set([...forced, ...weighted].map((message) => message.id));
  const fallback = scamMessages.filter((message) => !pickedIds.has(message.id));

  const scams = [...forced, ...weighted, ...fallback].slice(0, scamTarget);
  const selected = [...legitPicked, ...scams];

  const missing = Math.max(0, size - selected.length);
  if (missing > 0) {
    const selectedIds = new Set(selected.map((message) => message.id));
    const extra = shuffle(
      messages.filter((message) => !selectedIds.has(message.id)),
      rng
    ).slice(0, missing);
    selected.push(...extra);
  }

  return shuffle(selected, rng);
}
