import { describe, expect, it } from "vitest";
import { ALL_PROJECTS } from "@/lib/projects";
import {
  SLIDE_BEATS,
  buildPresentationSearch,
  buildSpeakerNotesForSlide,
  matrixCellBadge,
  parsePresentationSearch,
  resolvePresentationKeyAction,
  resolveSwipeSlideIndex,
} from "@/lib/slide-deck";

describe("presentation keyboard and URL helpers", () => {
  it("ignores modifier combos like Cmd+P and Ctrl+P so browser print still works", () => {
    expect(
      resolvePresentationKeyAction({
        key: "p",
        metaKey: true,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        presenting: false,
        targetTagName: "BODY",
        isContentEditable: false,
        slideCount: 6,
        currentSlide: 0,
      }),
    ).toEqual({ type: "none" });

    expect(
      resolvePresentationKeyAction({
        key: "P",
        metaKey: false,
        ctrlKey: true,
        altKey: false,
        shiftKey: false,
        presenting: true,
        targetTagName: "BODY",
        isContentEditable: false,
        slideCount: 6,
        currentSlide: 2,
      }),
    ).toEqual({ type: "none" });
  });

  it("does not hijack Space when a button or link has focus", () => {
    for (const tag of ["BUTTON", "A", "INPUT", "TEXTAREA", "SELECT"]) {
      expect(
        resolvePresentationKeyAction({
          key: " ",
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          shiftKey: false,
          presenting: true,
          targetTagName: tag,
          isContentEditable: false,
          slideCount: 6,
          currentSlide: 1,
        }),
      ).toEqual({ type: "none" });
    }
  });

  it("supports clicker keys, direct 1-6 beat jumps, Home/End, and Escape", () => {
    const base = {
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      presenting: true,
      targetTagName: "BODY",
      isContentEditable: false,
      slideCount: 6,
      currentSlide: 2,
    };

    expect(resolvePresentationKeyAction({ ...base, key: "PageDown" })).toEqual({
      type: "goto",
      slideIndex: 3,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "PageUp" })).toEqual({
      type: "goto",
      slideIndex: 1,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "5" })).toEqual({
      type: "goto",
      slideIndex: 4,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "Home" })).toEqual({
      type: "goto",
      slideIndex: 0,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "End" })).toEqual({
      type: "goto",
      slideIndex: 5,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "Escape" })).toEqual({
      type: "close",
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "n" })).toEqual({
      type: "toggleNotes",
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "N" })).toEqual({
      type: "toggleNotes",
      preventDefault: true,
    });
    expect(
      resolvePresentationKeyAction({ ...base, presenting: false, key: "n" }),
    ).toEqual({ type: "none" });
  });

  it("parses and builds canonical ?present=1&slide=N search params", () => {
    expect(parsePresentationSearch("?present=1&slide=4", 6)).toEqual({
      presenting: true,
      slideIndex: 3,
    });
    expect(parsePresentationSearch("?present=1&slide=99", 6)).toEqual({
      presenting: true,
      slideIndex: 5,
    });
    expect(parsePresentationSearch("", 6)).toEqual({
      presenting: false,
      slideIndex: 0,
    });

    expect(buildPresentationSearch("", true, 2)).toBe("?present=1&slide=3");
    expect(buildPresentationSearch("?present=1&slide=3", false, 2)).toBe("");
  });

  it("allows Escape to close presentation mode even when a slider or checkbox has focus", () => {
    for (const tag of ["INPUT", "SELECT", "TEXTAREA"]) {
      expect(
        resolvePresentationKeyAction({
          key: "Escape",
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          shiftKey: false,
          presenting: true,
          targetTagName: tag,
          isContentEditable: false,
          slideCount: 6,
          currentSlide: 3,
        }),
      ).toEqual({ type: "close", preventDefault: true });
    }
  });

  it("handles Shift+Space, Backspace, arrows, p toggle, Alt/contentEditable guards, and query preservation", () => {
    const base = {
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      presenting: true,
      targetTagName: "BODY",
      isContentEditable: false,
      slideCount: 6,
      currentSlide: 2,
    };

    expect(resolvePresentationKeyAction({ ...base, key: " " })).toEqual({
      type: "goto",
      slideIndex: 3,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: " ", shiftKey: true })).toEqual({
      type: "goto",
      slideIndex: 1,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "Backspace", currentSlide: 0 })).toEqual({
      type: "goto",
      slideIndex: 0,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "ArrowRight", currentSlide: 5 })).toEqual({
      type: "goto",
      slideIndex: 5,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "ArrowLeft" })).toEqual({
      type: "goto",
      slideIndex: 1,
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "p", presenting: false })).toEqual({
      type: "toggle",
      preventDefault: true,
    });
    expect(resolvePresentationKeyAction({ ...base, key: "P", altKey: true })).toEqual({
      type: "none",
    });
    expect(resolvePresentationKeyAction({ ...base, key: "ArrowRight", isContentEditable: true })).toEqual({
      type: "none",
    });
    expect(resolvePresentationKeyAction({ ...base, key: "Escape", presenting: false })).toEqual({
      type: "none",
    });
    expect(resolvePresentationKeyAction({ ...base, key: "0" })).toEqual({ type: "none" });
    expect(resolvePresentationKeyAction({ ...base, key: "9" })).toEqual({ type: "none" });
    expect(resolvePresentationKeyAction({ ...base, key: "Home", slideCount: 0 })).toEqual({
      type: "goto",
      slideIndex: 0,
      preventDefault: true,
    });

    expect(parsePresentationSearch("?present=1", 6)).toEqual({ presenting: true, slideIndex: 0 });
    expect(parsePresentationSearch("?present=1&slide=0", 6)).toEqual({ presenting: true, slideIndex: 0 });
    expect(parsePresentationSearch("?present=1&slide=abc", 6)).toEqual({ presenting: true, slideIndex: 0 });
    expect(parsePresentationSearch("?present=0&slide=3", 6)).toEqual({ presenting: false, slideIndex: 2 });
    expect(buildPresentationSearch("?utm=hn", true, 2)).toBe("?utm=hn&present=1&slide=3");
    expect(buildPresentationSearch("?utm=hn&present=1&slide=3", false, 2)).toBe("?utm=hn");
  });

  it("resolves touch swipes, matrix badges, and speaker notes across all 6 slides", () => {
    expect(resolveSwipeSlideIndex(-80, 10, 2, 6)).toBe(3);
    expect(resolveSwipeSlideIndex(80, 10, 2, 6)).toBe(1);
    expect(resolveSwipeSlideIndex(-30, 0, 2, 6)).toBeNull();
    expect(resolveSwipeSlideIndex(-80, 70, 2, 6)).toBeNull();
    expect(resolveSwipeSlideIndex(-80, 0, 5, 6)).toBeNull();
    expect(resolveSwipeSlideIndex(80, 0, 0, 6)).toBeNull();

    expect(matrixCellBadge("pass").glyph).toBe("✓");
    expect(matrixCellBadge("fail").glyph).toBe("✕");
    expect(matrixCellBadge("warn").glyph).toBe("~");

    const project = ALL_PROJECTS[0]!;
    for (let i = 0; i < SLIDE_BEATS.length; i += 1) {
      const notes = buildSpeakerNotesForSlide(project, i);
      expect(notes.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("orders slide beats visual-first (Intuition -> Evidence -> Architecture -> Trade-Offs -> Audit -> Takeaways)", () => {
    expect(SLIDE_BEATS.map((beat) => beat.id)).toEqual([
      "problem",
      "evidence",
      "architecture",
      "tradeoffs",
      "audit",
      "summary",
    ]);
  });
});
