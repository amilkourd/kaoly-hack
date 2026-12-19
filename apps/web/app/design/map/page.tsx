"use client";
import { useState } from "react";
import { MapScreen } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_MAP } from "../_fixtures/fake-data";

/** Maquette de l'onglet Map : `MapScreen` nourri par des positions factices. Le fond est une vraie image Mapbox. */
export default function MapMock() {
  const [selected, setSelected] = useState<string | null>("c1");
  return (
    <DesignShell active="map" refs="R8, concept-console">
      <MapScreen
        jobs={FAKE_MAP.jobs}
        technicians={FAKE_MAP.technicians}
        routes={FAKE_MAP.routes}
        selectedId={selected}
        onSelect={setSelected}
        mapboxToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
      />
    </DesignShell>
  );
}
