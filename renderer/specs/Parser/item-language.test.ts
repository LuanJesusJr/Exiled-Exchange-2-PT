/**
 * Items copied from the game in Portuguese, while the app is in English
 * (and the other way around).
 */
import fs from "fs";
import path from "path";
import { beforeAll, describe, expect, it } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import {
  ACTIVE_LANGUAGE,
  CLIENT_STRINGS,
  init,
  withLanguage,
} from "@/assets/data";
import type {
  BaseType,
  Stat,
  StatMatcher,
  StatOrGroup,
  TranslationDict,
} from "@/assets/data";
import { parseClipboard, ParsedItem } from "@/parser";
import { createPresets } from "@/web/price-check/filters/create-presets";
import { createTradeRequest } from "@/web/price-check/trade/pathofexile-trade";
import * as fixtures from "./items";

const readNdjson = <T>(lang: string, file: string) =>
  fs
    .readFileSync(
      path.resolve(__dirname, `../../public/data/${lang}/${file}.ndjson`),
      "utf8",
    )
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as T);

const readStats = (lang: string) =>
  readNdjson<StatOrGroup>(lang, "stats").flatMap((s) =>
    "stats" in s ? s.stats : [s],
  );

const statKey = (s: Stat) => s.ref + JSON.stringify(s.trade.ids);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Builds the text that game client would produce in Portuguese */
function createTranslator(en: TranslationDict, pt: TranslationDict) {
  const ptStats = new Map(readStats("pt").map((s) => [statKey(s), s]));
  const stats = readStats("en").flatMap((stat) => {
    const target = ptStats.get(statKey(stat))!;
    return stat.matchers.map((m, idx) => {
      const text = m.advanced ?? m.string;
      const isSame = (t: StatMatcher) =>
        t.value === m.value && t.negate === m.negate;
      const to =
        target.matchers.find((t, i) => i === idx && isSame(t)) ??
        target.matchers.find(isSame) ??
        target.matchers[0];
      return {
        re: new RegExp(
          "^" +
            escapeRe(text).replaceAll(
              "#",
              "([+-]?\\d+(?:\\.\\d+)?(?:\\([^)]*\\))?)",
            ) +
            "$",
        ),
        to: to.advanced ?? to.string,
        lines: text.split("\n").length,
        holes: text.split("#").length,
      };
    });
  });
  stats.sort((a, b) => b.lines - a.lines || a.holes - b.holes);

  const names = new Map(
    readNdjson<BaseType>("pt", "items")
      // variants can be named differently, first one is the most common
      .reverse()
      .map((i) => [i.refName, i.name]),
  );
  const strings = Object.keys(en)
    .map((k) => k as keyof TranslationDict)
    .filter((k) => typeof en[k] === "string" && typeof pt[k] === "string")
    .map((k) => [en[k] as string, pt[k] as string])
    .sort((a, b) => b[0].length - a[0].length);
  const tags = Object.keys(en)
    .filter((k) => k.endsWith("_TAG"))
    .map((k) => k as keyof TranslationDict);

  function modInfoLine(line: string) {
    const [head, ...rest] = line.slice(2, -2).split(" — ");
    const m = en.MODIFIER_LINE.exec(head)!.groups!;
    let type = m.type;
    for (const k of [
      "FRACTURED_MODIFIER",
      "DESECRATED_MODIFIER",
      "CRAFTED_MODIFIER",
      "PREFIX_MODIFIER",
      "SUFFIX_MODIFIER",
      "IMPLICIT_MODIFIER",
      "CORRUPTED_MODIFIER",
      "ENCHANT_MODIFIER",
      "VAAL_UNIQUE_MODIFIER",
      "UNIQUE_MODIFIER",
    ] as const) {
      type = type.replace(en[k], pt[k]);
    }
    let out = type;
    if (m.name) out += ` "${m.name}"`;
    if (m.tier) out += ` (Nível: ${m.tier})`;
    if (m.rank) out += ` (Ranque: ${m.rank})`;
    for (const part of rest) {
      const incr = en.MODIFIER_INCREASED.exec(part);
      out +=
        " — " +
        (incr
          ? `${incr[1]}% Aumentada`
          : part
              .split(", ")
              .map((tag) => {
                const key = tags.find((k) => en[k] === tag);
                return key ? (pt[key] as string) : tag;
              })
              .join(", "));
    }
    return `{ ${out} }`;
  }

  return (text: string) => {
    const lines = text.split("\n");
    const out: string[] = [];
    outer: for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("{")) {
        out.push(modInfoLine(line));
        continue;
      }
      if (line.startsWith(en.REQUIRES)) {
        out.push(
          line
            .replace(en.REQUIRES, pt.REQUIRES)
            .replace("Level", "Nível")
            .replace(/\bStr(ength)?\b/, "For")
            .replace(/\bDex(terity)?\b/, "Des")
            .replace(/\bInt(elligence)?\b/, "Int"),
        );
        continue;
      }
      const unidentified = en.UNIDENTIFIED.exec(line);
      if (unidentified) {
        const tier = unidentified.groups!.tier;
        out.push("Sem Identificação" + (tier ? ` (Nível ${tier})` : ""));
        continue;
      }
      if (names.has(line)) {
        out.push(names.get(line)!);
        continue;
      }
      for (const { re, to, lines: count } of stats) {
        const chunk = lines.slice(i, i + count);
        const suffix =
          /( \((?:rune|enchant|implicit|desecrated|crafted|fractured)\)| — Unscalable Value)$/.exec(
            chunk[0] ?? "",
          )?.[0] ?? "";
        const match = re.exec(
          chunk
            .map((l) =>
              (suffix ? l.replace(suffix, "") : l).replace("(...)", ""),
            )
            .join("\n"),
        );
        if (!match) continue;
        let n = 0;
        const translated = to.replace(/#/g, () => match[++n]);
        const ptSuffix = suffix.replace(
          en.UNSCALABLE_VALUE,
          pt.UNSCALABLE_VALUE,
        );
        out.push(...translated.split("\n").map((l) => l + ptSuffix));
        i += count - 1;
        continue outer;
      }
      const found = strings.find(([from]) =>
        from.endsWith(": ") ? line.startsWith(from) : line === from,
      );
      if (found) {
        let value = line.slice(found[0].length);
        if (found[0] === en.RARITY) {
          value = strings.find(([from]) => from === value)![1];
        }
        out.push(found[1] + value);
        continue;
      }
      out.push(line);
    }
    return out.join("\n");
  };
}

function summary(item: ParsedItem) {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const { rawText, name, baseType, infoVariants, unknownModifiers, ...rest } =
    JSON.parse(JSON.stringify(item)) as any;
  /* eslint-enable */
  return { ...rest, unknown: unknownModifiers.length };
}

function tradeRequest(item: ParsedItem) {
  const presets = createPresets(item, {
    league: "Standard",
    currency: null,
    listingType: "securable",
    collapseListings: "app",
    activateStockFilter: false,
    searchStatRange: 10,
    useEn: false,
    defaultAllSelected: true,
  });
  const { filters, stats } = presets.presets.find(
    (p) => p.id === presets.active,
  )!;
  return createTradeRequest(filters, stats, item);
}

const items = Object.entries(fixtures)
  .filter(([, value]) => typeof value === "object" && "rawText" in value)
  .map(([name, value]) => [name, (value as ParsedItem).rawText] as const);

const AMBIGUOUS_LEECH = new Set([
  "ItemAllTheModifierTypes",
  "BowThreeAugments",
]);

describe.each(["en", "pt"])("App in %s", (appLang) => {
  const itemLang = appLang === "en" ? "pt" : "en";
  let toPt: (text: string) => string;

  beforeAll(async () => {
    setupTests({ language: appLang as "en" | "pt" });
    await init(appLang);
    toPt = createTranslator(
      withLanguage("en", () => CLIENT_STRINGS),
      withLanguage("pt", () => CLIENT_STRINGS),
    );
  });

  it.each(items)(`parses ${itemLang} item: %s`, (name, enText) => {
    const ptText = toPt(enText);
    expect(ptText).not.toBe(enText);
    const [native, foreign] =
      appLang === "en" ? [enText, ptText] : [ptText, enText];

    const expected = parseClipboard(native);
    const actual = parseClipboard(foreign);
    expect(expected.isOk()).toBe(true);
    expect(actual.isOk()).toBe(true);
    expect(ACTIVE_LANGUAGE).toBe(appLang);

    if (AMBIGUOUS_LEECH.has(name)) {
      // Local and global leech have the same text in Portuguese,
      // in this case search is done by trade ids of both
      const ids = (item: ParsedItem) =>
        item.newMods.flatMap((m) =>
          m.stats.flatMap((s) => s.stat.trade.ids?.[m.info.type] ?? []),
        );
      const [en, pt] =
        appLang === "en" ? [expected, actual] : [actual, expected];
      expect(ids(pt._unsafeUnwrap())).toEqual(
        expect.arrayContaining(ids(en._unsafeUnwrap())),
      );
      return;
    }

    expect(summary(actual._unsafeUnwrap())).toEqual(
      summary(expected._unsafeUnwrap()),
    );
    expect(tradeRequest(actual._unsafeUnwrap())).toEqual(
      tradeRequest(expected._unsafeUnwrap()),
    );
  });

  it.each([
    [
      "Raridade: Moeda\nEssência de Chamas Superior",
      "Greater Essence of Flames",
    ],
    ["Raridade: Moeda\nEssência de Chamas", "Essence of Flames"],
    // "Luvas Sombrias" is a name of both Grim Gloves and Sombre Gloves
    ["Raridade: Único\nFabricante de Velas\nLuvas Sombrias", "Candlemaker"],
    ["Raridade: Normal\nArco Obliterador Superior", "Obliterator Bow"],
  ])("finds %s", (namePlate, refName) => {
    const item = parseClipboard(
      `Classe do Item: X\n${namePlate}\n--------\nNível do Item: 80\n`,
    )._unsafeUnwrap();
    expect(item.info.refName).toBe(refName);
    if (appLang === "en") expect(item.info.name).toBe(refName);
  });

  it.each([
    ["ㅤ+20(20-25)% de vida de monstro", 20, 20, 25],
    ["ㅤ-20(25-20)% de vida de monstro", -20, -25, -20],
  ])(
    "parses sign that is a part of translation: %s",
    (line, value, min, max) => {
      const item = parseClipboard(
        `Classe do Item: X\nRaridade: Raro\nX\nPedra-guia (Nível 14)\n--------\nNível do Item: 80\n--------\n{ Modificador de Prefixo "X" (Nível: 1) }\n${line}\n`,
      )._unsafeUnwrap();
      expect(item.unknownModifiers).toEqual([]);
      expect(item.newMods[0].stats[0].stat.ref).toBe("#% more Monster Life");
      expect(item.newMods[0].stats[0].roll).toMatchObject({ value, min, max });
    },
  );

  it("still reports languages that aren't supported", () => {
    const result = parseClipboard(
      "Gegenstandsklasse: Helme\nSeltenheit: Normal\nHelm\n--------\n",
    );
    expect(result._unsafeUnwrapErr()).toContain("item.wrong_language");
    expect(ACTIVE_LANGUAGE).toBe(appLang);
  });
});
