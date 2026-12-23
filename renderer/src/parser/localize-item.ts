import {
  CATALYST_TO_TAG,
  ITEM_BY_REF,
  STAT_BY_REF_V2,
  withLanguage,
} from "@/assets/data";
import type { BaseType, Stat, StatMatcher } from "@/assets/data";
import type { ParsedModifier } from "./advanced-mod-desc";
import type { EditorItem, ParsedItem } from "./ParsedItem";
import type { ParsedStat } from "./stat-translations";
import { buildEditorItems } from "./augment-builder";
import { ItemCategory } from "./meta";
import { sumStatsByModType } from "./modifiers";

/**
 * Converts all translated texts of an item that was parsed in `fromLang`
 * to the current language of the app. Refs, trade ids and rolls are the same
 * in every language, so the resulting trade search is not affected.
 */
export function localizeItem(item: ParsedItem, fromLang: string) {
  const tags = translatedTags(fromLang);
  const localizeMod = (mod: ParsedModifier): ParsedModifier => ({
    info: {
      ...mod.info,
      tags: mod.info.tags.map((tag) => tags.get(tag) ?? tag),
    },
    stats: mod.stats.map(localizeStat),
  });

  item.info = localizeBase(item.info);
  item.newMods = item.newMods.map(localizeMod);
  item.statsByType = sumStatsByModType(item.newMods);
  item.logbookAreaMods = item.logbookAreaMods?.map((mods) =>
    mods.map(localizeMod),
  );
  if (item.augmentSockets) {
    item.augmentSockets.augments = item.augmentSockets.augments.map(
      (augment) =>
        augment &&
        localizeAugment(augment, item.category ?? ItemCategory.Unknown),
    );
  }
}

function localizeBase(base: BaseType): BaseType {
  const variantKey = (b: BaseType) => JSON.stringify([b.unique, b.disc]);
  const variants = ITEM_BY_REF(base.namespace, base.refName);
  return (
    variants?.find((b) => variantKey(b) === variantKey(base)) ??
    variants?.at(0) ??
    base
  );
}

function localizeAugment(
  augment: EditorItem,
  category: ItemCategory,
): EditorItem {
  return (
    buildEditorItems(
      [localizeBase(augment.baseItem)],
      category,
      augment.existing,
    ).at(0) ?? augment
  );
}

function localizeStat(parsed: ParsedStat): ParsedStat {
  const found = STAT_BY_REF_V2(parsed.stat.ref);
  if (!found) return parsed;

  const candidates = ("stats" in found ? found.stats : [found]).filter(
    (stat) => stat.ref === parsed.stat.ref,
  );
  const target =
    candidates.find((stat) => sharesTradeId(stat, parsed.stat)) ??
    candidates.at(0);
  if (!target) return parsed;

  return {
    ...parsed,
    // trade ids could have been merged from multiple stats, so keep them
    stat: { ...parsed.stat, matchers: target.matchers },
    translation: localizeMatcher(parsed.translation, parsed.stat, target),
    fromAddedAugment:
      parsed.fromAddedAugment && localizeBase(parsed.fromAddedAugment),
  };
}

function sharesTradeId(a: Stat, b: Stat): boolean {
  // some stats aren't searchable on trade, and don't have ids at all
  return Object.entries(a.trade.ids ?? {}).some(([type, ids]) =>
    ids.some((id) => b.trade.ids?.[type]?.includes(id)),
  );
}

function localizeMatcher(
  matcher: StatMatcher,
  source: Stat,
  target: Stat,
): StatMatcher {
  const sameKind = (value?: number) => (m: StatMatcher) =>
    m.value === value && Boolean(m.negate) === Boolean(matcher.negate);

  // languages may have different number of wordings (plural forms, etc.)
  const candidates = target.matchers.filter(sameKind(matcher.value));
  if (candidates.length) {
    const idx = source.matchers
      .filter(sameKind(matcher.value))
      .findIndex((m) => m.string === matcher.string);
    return candidates[idx] ?? candidates[0];
  }
  return target.matchers.find(sameKind(undefined)) ?? target.matchers[0];
}

function translatedTags(fromLang: string): Map<string, string> {
  const source = withLanguage(fromLang, () => CATALYST_TO_TAG);
  return new Map(
    Object.entries(source).flatMap(([catalyst, tags]) =>
      tags.map((tag, i): [string, string] => [
        tag,
        CATALYST_TO_TAG[catalyst][i],
      ]),
    ),
  );
}
