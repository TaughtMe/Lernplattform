"use client";

import { ANIMALS } from "../../src/domain/learner-profile";
import { CreatureImage } from "./creature-image";

/** Auswahl des anonymen Namens für Räume; das Bild dazu gehört zum Namen. */
export function RoomNamePicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (name: string) => void;
}) {
  return (
    <div className="ui-picker" role="group" aria-label="Raumname auswählen">
      {ANIMALS.map(({ name }) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === value}
          onClick={() => onChange(name)}
        >
          <CreatureImage avatar={name} size={44} fluid still />
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
}
