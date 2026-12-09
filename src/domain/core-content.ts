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
];

export const CORE_CONTENT_PACKAGES: readonly ContentPackage[] = SOURCES.map(
  (source) => contentPackageSchema.parse(source),
);
assertUniquePackageIds(CORE_CONTENT_PACKAGES);

/** Geprüfte Pakete für die Oberfläche; Ungeprüftes bleibt verborgen. */
export function deliveredCorePackages(): ContentPackage[] {
  return deliverableContentPackages(CORE_CONTENT_PACKAGES);
}
