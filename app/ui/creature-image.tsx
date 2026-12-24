"use client";

import { useSyncExternalStore } from "react";

type Draw = typeof import("../../src/domain/companion/avatar-svg").avatarSvg;

/**
 * Zeichnungen und Add-ons sind groß und werden einmal nachgeladen; bis dahin
 * hält ein leeres Bild den Platz frei.
 */
const EMPTY =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";
/** So kleine Bilder stehen still: Bewegung lenkt dort ab und kostet Strom. */
const STILL_BELOW = 60;

let draw: Draw | null = null;
let loading = false;
const listeners = new Set<() => void>();
const drawn = new Map<string, string>();

function load() {
  if (loading) return;
  loading = true;
  import("../../src/domain/companion/avatar-svg").then(
    (module) => {
      draw = module.avatarSvg;
      for (const listener of listeners) listener();
    },
    () => {
      // Offline ohne Zwischenspeicher: beim nächsten Bild noch einmal.
      loading = false;
    },
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => {
    listeners.delete(listener);
  };
}

function source(art: Draw, avatar: string | null, still: boolean) {
  const key = `${still}:${avatar}`;
  let src = drawn.get(key);
  if (!src) {
    src = `data:image/svg+xml,${encodeURIComponent(art(avatar, { still }))}`;
    // Beim Gestalten entstehen viele Bilder; alte dürfen weg.
    if (drawn.size > 200) drawn.clear();
    drawn.set(key, src);
  }
  return src;
}

/**
 * Bild eines Tintenwesens. `avatar` ist das eigene Wesen (`useOwnCompanion`),
 * ein Haus oder der Name im Raum (`src/domain/companion/avatar.ts`).
 */
export function CreatureImage({
  avatar,
  size,
  label,
  fluid = false,
  still = size < STILL_BELOW,
  className = "",
}: {
  avatar: string | null;
  size: number;
  /** Alternativtext; leer lassen, wenn das Bild nur schmückt. */
  label?: string | undefined;
  /** Größe kommt aus CSS (`className`) statt aus `size`. */
  fluid?: boolean;
  still?: boolean;
  className?: string | undefined;
}) {
  const art = useSyncExternalStore(
    subscribe,
    () => draw,
    () => null,
  );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- im Browser gezeichnetes SVG, kein Bild für next/image
    <img
      src={art ? source(art, avatar, still) : EMPTY}
      width={size}
      height={size}
      style={fluid ? undefined : { width: size, height: size }}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      className={`ui-creature ${className}`}
    />
  );
}
