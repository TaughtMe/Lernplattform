/** Gegenstände gelten nur für den laufenden Lauf. */
export type ItemDefinition = {
  name: string;
  text: string;
  /** Tinte zu Beginn jeder Kampfrunde. */
  inkPerRound?: number;
  /** Schild zu Beginn jeder Kampfrunde. */
  shieldPerRound?: number;
  /** Mehr Schaden je Angriffskarte. */
  attackBonus?: number;
  /** Heilt sofort beim Aufheben. */
  heal?: number;
  /** Zusätzliche Tinte in der ersten Runde jedes Kampfs. */
  startInk?: number;
  /** Mehr Handkarten je Runde. */
  handBonus?: number;
};

export const ITEMS = {
  fass: {
    name: "Tintenfass",
    text: "Jede Runde 1 Tinte extra",
    inkPerRound: 1,
  },
  platte: {
    name: "Panzerplatte",
    text: "Jede Runde 2 Schild extra",
    shieldPerRound: 2,
  },
  feder: {
    name: "Spitze Feder",
    text: "Jede Angriffskarte macht 1 Schaden mehr",
    attackBonus: 1,
  },
  loesch: { name: "Löschblatt", text: "Heilt sofort 8 Leben", heal: 8 },
  patrone: {
    name: "Ersatzpatrone",
    text: "2 Tinte extra in der ersten Runde jedes Kampfs",
    startInk: 2,
  },
  mappe: {
    name: "Sammelmappe",
    text: "Jede Runde 1 Handkarte mehr",
    handBonus: 1,
  },
} as const satisfies Record<string, ItemDefinition>;

export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

export function item(id: ItemId): ItemDefinition {
  return ITEMS[id];
}

type NumericItemField = Exclude<keyof ItemDefinition, "name" | "text">;

export function itemSum(items: readonly ItemId[], field: NumericItemField) {
  return items.reduce((sum, id) => sum + (item(id)[field] ?? 0), 0);
}
