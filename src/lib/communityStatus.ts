import type { Community } from '@/types/api';

export function isVerifiedCommunity(pack: Pick<Community, 'is_verified' | 'is_approved' | 'status'>) {
  return pack.is_verified === true || pack.is_approved === true || pack.status === 'approved';
}

export function isPendingCommunity(pack: Pick<Community, 'is_verified' | 'is_approved' | 'status'>) {
  return !isVerifiedCommunity(pack);
}

export function isPackJoined(pack: Pick<Community, 'joined' | 'is_joined'>) {
  return pack.joined === true || pack.is_joined === true;
}

export const DEFAULT_PACK_RULES = [
  'Be kind and respectful to all pet parents and pets in the pack.',
  'Keep posts relevant to pack topics, meetups, and pet care.',
  'No commercial spam or unauthorized product sales without mod approval.',
  'Always practice safe, supervised play during offline meetups! 🐾',
];

export const MAX_EXTRA_PACK_RULES = 10;
export const MAX_PACK_RULE_LENGTH = 200;

function ruleKey(rule: string) {
  return rule.trim().toLowerCase();
}

export function extraPackRules(rules?: string[] | null): string[] {
  const defaults = new Set(DEFAULT_PACK_RULES.map(ruleKey));
  const seen = new Set<string>();
  const extra: string[] = [];
  for (const raw of rules || []) {
    const rule = String(raw || '').trim().slice(0, MAX_PACK_RULE_LENGTH);
    if (!rule) continue;
    const key = ruleKey(rule);
    if (defaults.has(key) || seen.has(key)) continue;
    seen.add(key);
    extra.push(rule);
    if (extra.length >= MAX_EXTRA_PACK_RULES) break;
  }
  return extra;
}

export function packDisplayRules(rules?: string[] | null): string[] {
  return [...DEFAULT_PACK_RULES, ...extraPackRules(rules)];
}
