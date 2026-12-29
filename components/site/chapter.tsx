"use client";

import { useState } from "react";
import { Orbit, X } from "lucide-react";
import { SpatialStage } from "./spatial-stage";

export function ChapterArt() {
  const [open, setOpen] = useState(false);
  return (
    <div className="chapter-diagram">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? <X size={17} /> : <Orbit size={17} />}
        {open ? "Close motion view" : "Motion view"}
      </button>
      {open && <SpatialStage />}
    </div>
  );
}
