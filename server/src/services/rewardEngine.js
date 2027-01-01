import crypto from 'node:crypto';
import { ALLOWED_DISCOUNTS, DEFAULT_PROBABILITIES, MAX_ALLOWED_DISCOUNT } from '../models/Settings.js';

/**
 * Cryptographically secure weighted random reward selection.
 * Business Rule: Maximum possible discount NEVER exceeds 10%.
 */
export function selectWeightedReward(configuredProbabilities) {
  const source =
    Array.isArray(configuredProbabilities) && configuredProbabilities.length === ALLOWED_DISCOUNTS.length
      ? configuredProbabilities
      : DEFAULT_PROBABILITIES;

  // Hard defensive filter + ceiling check
  const sanitized = source
    .map((item) => ({
      discount: Number(item.discount),
      label: item.label || `${item.discount}% OFF`,
      probability: Math.max(0, Number(item.probability) || 0),
    }))
    .filter((item) => ALLOWED_DISCOUNTS.includes(item.discount) && item.discount <= MAX_ALLOWED_DISCOUNT);

  const totalWeight = sanitized.reduce((acc, item) => acc + item.probability, 0);
  if (totalWeight <= 0) {
    return { discount: 0, label: '0% OFF', segmentIndex: 0 };
  }

  // Scale to integer precision (10,000 basis points) for crypto.randomInt
  const PRECISION = 10000;
  const roll = crypto.randomInt(0, PRECISION);
  const threshold = (roll / PRECISION) * totalWeight;

  let cumulative = 0;
  for (let i = 0; i < sanitized.length; i += 1) {
    cumulative += sanitized[i].probability;
    if (threshold < cumulative || i === sanitized.length - 1) {
      const chosen = sanitized[i];
      if (chosen.discount > MAX_ALLOWED_DISCOUNT) {
        throw new Error('Security violation: reward exceeded maximum allowed discount.');
      }
      return {
        discount: chosen.discount,
        label: chosen.label,
        segmentIndex: ALLOWED_DISCOUNTS.indexOf(chosen.discount),
      };
    }
  }

  return { discount: 0, label: '0% OFF', segmentIndex: 0 };
}
