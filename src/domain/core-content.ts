import {
  assertUniquePackageIds,
  contentPackageSchema,
  deliverableContentPackages,
  type ContentPackage,
} from "./content-package";

/**
 * Mitgelieferte Inhaltspakete (F30-1, R23-1). Jede Datei in `content/pakete/`
 * wird hier einzeln eingetragen; ein Test prüft, dass keine fehlt. Ein neues
 * Paket: Datei anlegen, hier importieren, Prüfliste in `content/README.md`
 * erneuern.
 */
const SOURCES: readonly unknown[] = [];

export const CORE_CONTENT_PACKAGES: readonly ContentPackage[] = SOURCES.map(
  (source) => contentPackageSchema.parse(source),
);
assertUniquePackageIds(CORE_CONTENT_PACKAGES);

/** Geprüfte Pakete für die Oberfläche; Ungeprüftes bleibt verborgen. */
export function deliveredCorePackages(): ContentPackage[] {
  return deliverableContentPackages(CORE_CONTENT_PACKAGES);
}
