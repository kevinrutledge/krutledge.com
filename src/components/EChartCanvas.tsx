"use client";

import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";
import {
  CHART_SANS_FONT,
  DARK_PALETTE,
  LIGHT_PALETTE,
  type ChartPalette,
} from "@/lib/charts";

export type { ChartPalette };

function readPalette(): ChartPalette {
  if (typeof document === "undefined") {
    return LIGHT_PALETTE;
  }
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? DARK_PALETTE
    : LIGHT_PALETTE;
}

interface EChartCanvasProps {
  buildOption: (palette: ChartPalette) => echarts.EChartsCoreOption;
  height?: number;
  minWidth?: number;
  ariaLabel: string;
}

/**
 * Responsive SVG ECharts canvas that re-renders cleanly on container resize and theme toggles.
 * Pass `minWidth` for wide horizontal-label charts so narrow mobile screens scroll smoothly
 * instead of collapsing the plot area.
 */
export function EChartCanvas({
  buildOption,
  height = 320,
  minWidth,
  ariaLabel,
}: EChartCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [palette, setPalette] = useState<ChartPalette>(LIGHT_PALETTE);

  useEffect(() => {
    setPalette(readPalette());
    function handleThemeChange(): void {
      setPalette(readPalette());
    }
    window.addEventListener("theme-change", handleThemeChange);
    return () => window.removeEventListener("theme-change", handleThemeChange);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }

    const chart = echarts.init(node, undefined, { renderer: "svg" });
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(node);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) {
      return;
    }

    const applyOption = (): void => {
      const built = buildOption(palette);
      const existingTextStyle =
        typeof built.textStyle === "object" && built.textStyle !== null ? built.textStyle : {};
      const existingTooltip =
        typeof built.tooltip === "object" && built.tooltip !== null && !Array.isArray(built.tooltip)
          ? built.tooltip
          : null;
      chart.setOption(
        {
          ...built,
          ...(existingTooltip ? { tooltip: { confine: true, ...existingTooltip } } : {}),
          textStyle: {
            fontFamily: CHART_SANS_FONT,
            ...existingTextStyle,
          },
        },
        { notMerge: true },
      );
    };

    applyOption();

    let cancelled = false;
    if (
      typeof document !== "undefined" &&
      "fonts" in document &&
      document.fonts.status !== "loaded"
    ) {
      void document.fonts.ready.then(() => {
        if (!cancelled && chartRef.current === chart) {
          applyOption();
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [buildOption, palette]);

  if (minWidth) {
    return (
      <div className="w-full overflow-x-auto">
        <div
          ref={containerRef}
          role="img"
          aria-label={ariaLabel}
          style={{ height: `${height}px`, minWidth: `${minWidth}px` }}
          className="w-full"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      style={{ height: `${height}px` }}
      className="w-full"
    />
  );
}
