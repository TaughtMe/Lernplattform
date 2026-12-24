import {
  assertUniquePackageIds,
  contentPackageSchema,
  deliverableContentPackages,
  type ContentPackage,
} from "./content-package";
import enZahlenZeit from "../../content/pakete/en-grundlagen-zahlen-zeit.json";
import enSchule from "../../content/pakete/en-grundlagen-schule.json";
import enFamilieFreunde from "../../content/pakete/en-grundlagen-familie-freunde.json";
import enEssen from "../../content/pakete/en-grundlagen-essen.json";
import enMeinTag from "../../content/pakete/en-grundlagen-mein-tag.json";
import enFreizeit from "../../content/pakete/en-grundlagen-freizeit.json";
import enKleidungFarben from "../../content/pakete/en-grundlagen-kleidung-farben.json";
import enTiere from "../../content/pakete/en-grundlagen-tiere.json";
import enZuhause from "../../content/pakete/en-grundlagen-zuhause.json";
import enKoerperGefuehle from "../../content/pakete/en-grundlagen-koerper-gefuehle.json";
import deSatzDasDass from "../../content/pakete/de-satz-das-dass.json";
import deSatzGrossNomen from "../../content/pakete/de-satz-gross-nomen.json";
import deSatzGrossNominalisierung from "../../content/pakete/de-satz-gross-nominalisierung.json";
import deSatzKommaAufzaehlung from "../../content/pakete/de-satz-komma-aufzaehlung.json";
import deSatzKommaNebensatz from "../../content/pakete/de-satz-komma-nebensatz.json";
import deKernAuslaut from "../../content/pakete/de-kern-auslaut.json";
import deKernLangesI from "../../content/pakete/de-kern-langes-i.json";
import deKernDoppelkonsonant from "../../content/pakete/de-kern-doppelkonsonant.json";
import deKernCk from "../../content/pakete/de-kern-ck.json";
import deKernTz from "../../content/pakete/de-kern-tz.json";
import deKernSLaut from "../../content/pakete/de-kern-s-laut.json";
import deKernDehnungsH from "../../content/pakete/de-kern-dehnungs-h.json";
import deKernUmlaut from "../../content/pakete/de-kern-umlaut.json";
import deKernIgLich from "../../content/pakete/de-kern-ig-lich.json";
import deKernDoppelvokal from "../../content/pakete/de-kern-doppelvokal.json";

/**
 * Mitgelieferte Inhaltspakete (F30-1, R23-1). Jede Datei in `content/pakete/`
 * wird hier einzeln eingetragen; ein Test prüft, dass keine fehlt. Ein neues
 * Paket: Datei anlegen, hier importieren, Prüfliste in `content/README.md`
 * erneuern.
 */
const SOURCES: readonly unknown[] = [
  // R23-2: Englisch „Grundlagen“, 10 Themen mit je 25 Wortpaaren (Entwurf).
  enZahlenZeit,
  enSchule,
  enFamilieFreunde,
  enEssen,
  enMeinTag,
  enFreizeit,
  enKleidungFarben,
  enTiere,
  enZuhause,
  enKoerperGefuehle,
  // Entscheidung 91: Satzformate, erstes Paket das/dass (Entwurf).
  deSatzDasDass,
  // Großschreibung im Satz (Entwurf).
  deSatzGrossNomen,
  deSatzGrossNominalisierung,
  // Komma (Stufe F), Vorschau im Bereich `kommas` (Entwurf, Prüfung offen).
  deSatzKommaAufzaehlung,
  deSatzKommaNebensatz,
  // R20-2/R20-3: erstes Kernwortpaket, Auslaut (Entwurf, Prüfzeit messen).
  deKernAuslaut,
  // R20-3, zweites Paket: ie oder i (geprüft 18.12.).
  deKernLangesI,
  // R20-3, drittes Paket: Doppelkonsonant (geprüft 18.12.).
  deKernDoppelkonsonant,
  // R20-3, viertes Paket: ck (geprüft 19.12.).
  deKernCk,
  // R20-3, fünftes Paket: tz (geprüft 21.12.).
  deKernTz,
  // R20-3, Pakete 6 bis 9: s-Laut, Dehnungs-h, ä/äu, -ig/-lich (geprüft 21.12.).
  deKernSLaut,
  deKernDehnungsH,
  deKernUmlaut,
  deKernIgLich,
  // R20-3: zehntes Paket aa/ee/oo (geprüft 22.12.).
  deKernDoppelvokal,
];

export const CORE_CONTENT_PACKAGES: readonly ContentPackage[] = SOURCES.map(
  (source) => contentPackageSchema.parse(source),
);
assertUniquePackageIds(CORE_CONTENT_PACKAGES);

/** Geprüfte Pakete für die Oberfläche; Ungeprüftes bleibt verborgen. */
export function deliveredCorePackages(): ContentPackage[] {
  return deliverableContentPackages(CORE_CONTENT_PACKAGES);
}
