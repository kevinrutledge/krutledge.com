"use client";

import type { InteractiveWidgetKind } from "@/contracts/showcase";
import { ApothecaryExplorer } from "./ApothecaryExplorer";
import { ChocoboPanel } from "./ChocoboPanel";
import { ClassifierExplorer } from "./ClassifierExplorer";
import { FleetExplorer } from "./FleetExplorer";
import { PatchEvalExplorer } from "./PatchEvalExplorer";
import { PrfcPanel } from "./PrfcPanel";
import { SystemsScalingPanel } from "./SystemsScalingPanel";
import { TagmemeAnalyzer } from "./TagmemeAnalyzer";

interface InteractiveWidgetProps {
  widget: InteractiveWidgetKind;
  mode?: "full" | "deck" | "article";
}

export function InteractiveWidget({ widget, mode = "full" }: InteractiveWidgetProps) {
  switch (widget) {
    case "fleet":
      return <FleetExplorer mode={mode} />;
    case "classifier":
      return <ClassifierExplorer mode={mode} />;
    case "tagmeme":
      return <TagmemeAnalyzer mode={mode} />;
    case "patch-eval":
      return <PatchEvalExplorer mode={mode} />;
    case "apothecary":
      return <ApothecaryExplorer mode={mode} />;
    case "chocobo":
      return <ChocoboPanel mode={mode} />;
    case "prfc":
      return <PrfcPanel mode={mode} />;
    case "systems-scaling":
      return <SystemsScalingPanel mode={mode} />;
  }
}
