"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { SxProps, Theme } from "@mui/material/styles";

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, select, label, [role="button"], .MuiIconButton-root, .MuiCheckbox-root, .MuiSwitch-root';

const DRAG_THRESHOLD = 4;
const MOMENTUM_FRICTION = 0.92;
const MIN_MOMENTUM = 0.35;
const MOMENTUM_MULTIPLIER = 18;

type DragAxis = "x" | "y";
type VerticalScrollTarget =
  | { kind: "element"; el: HTMLElement }
  | { kind: "window" };

type VelocitySample = {
  x: number;
  y: number;
  t: number;
};

type UseDragScrollOptions = {
  /** Keep vertical drag inside the element only — avoids page jump on wide tables. */
  containVertical?: boolean;
};

function canScrollAxis(el: HTMLElement, axis: "x" | "y") {
  if (axis === "x") return el.scrollWidth > el.clientWidth + 1;
  return el.scrollHeight > el.clientHeight + 1;
}

function hasScrollableOverflow(el: HTMLElement) {
  const style = getComputedStyle(el);
  return (
    style.overflow === "auto" ||
    style.overflow === "scroll" ||
    style.overflowX === "auto" ||
    style.overflowX === "scroll" ||
    style.overflowY === "auto" ||
    style.overflowY === "scroll"
  );
}

function resolveVerticalScrollTarget(el: HTMLElement, containVertical: boolean): VerticalScrollTarget | null {
  if (containVertical) {
    return canScrollAxis(el, "y") ? { kind: "element", el } : null;
  }

  let node: HTMLElement | null = el;

  while (node) {
    if (hasScrollableOverflow(node) && canScrollAxis(node, "y")) {
      return { kind: "element", el: node };
    }
    node = node.parentElement;
  }

  const root = document.scrollingElement;
  if (root instanceof HTMLElement && canScrollAxis(root, "y")) {
    return { kind: "element", el: root };
  }

  if (document.documentElement.scrollHeight > window.innerHeight + 1) {
    return { kind: "window" };
  }

  return null;
}

function readVerticalScroll(target: VerticalScrollTarget) {
  return target.kind === "element" ? target.el.scrollTop : window.scrollY;
}

function writeVerticalScroll(target: VerticalScrollTarget, value: number) {
  if (target.kind === "element") {
    target.el.scrollTop = value;
    return;
  }
  window.scrollTo({ top: value, behavior: "auto" });
}

function canDragScroll(el: HTMLElement, containVertical: boolean) {
  if (canScrollAxis(el, "x")) return true;
  return resolveVerticalScrollTarget(el, containVertical) != null;
}

function lockAxis(dx: number, dy: number): DragAxis | null {
  if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return null;
  return Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
}

export function useDragScroll<T extends HTMLElement = HTMLDivElement>(options: UseDragScrollOptions = {}) {
  const { containVertical = false } = options;
  const ref = useRef<T>(null);
  const momentumFrameRef = useRef<number | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const [scrollable, setScrollable] = useState(false);

  const stopMomentum = useCallback(() => {
    if (momentumFrameRef.current != null) {
      cancelAnimationFrame(momentumFrameRef.current);
      momentumFrameRef.current = null;
    }
  }, []);

  const updateScrollable = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setScrollable(canDragScroll(el, containVertical));
  }, [containVertical]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    updateScrollable();

    const observer = new ResizeObserver(updateScrollable);
    observer.observe(el);

    return () => {
      observer.disconnect();
      stopMomentum();
      cleanupDragRef.current?.();
    };
  }, [containVertical, stopMomentum, updateScrollable]);

  const applyMomentum = useCallback(
    (
      velocityX: number,
      velocityY: number,
      axis: DragAxis,
      verticalTarget: VerticalScrollTarget | null,
    ) => {
      const el = ref.current;
      if (!el) return;

      stopMomentum();

      let vx = axis === "x" ? velocityX * MOMENTUM_MULTIPLIER : 0;
      let vy = axis === "y" ? velocityY * MOMENTUM_MULTIPLIER : 0;
      let scrollLeft = el.scrollLeft;
      let scrollTop = verticalTarget ? readVerticalScroll(verticalTarget) : 0;

      const step = () => {
        if (Math.abs(vx) < MIN_MOMENTUM && Math.abs(vy) < MIN_MOMENTUM) {
          momentumFrameRef.current = null;
          return;
        }

        if (axis === "x" && canScrollAxis(el, "x")) {
          scrollLeft -= vx;
          el.scrollLeft = scrollLeft;
        }

        if (axis === "y" && verticalTarget) {
          scrollTop -= vy;
          writeVerticalScroll(verticalTarget, scrollTop);
        }

        vx *= MOMENTUM_FRICTION;
        vy *= MOMENTUM_FRICTION;
        momentumFrameRef.current = requestAnimationFrame(step);
      };

      momentumFrameRef.current = requestAnimationFrame(step);
    },
    [stopMomentum],
  );

  const onMouseDown = useCallback(
    (event: ReactMouseEvent) => {
      const el = ref.current;
      if (!el || event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR)) return;

      stopMomentum();
      cleanupDragRef.current?.();
      if (!canDragScroll(el, containVertical)) return;

      const verticalTarget = resolveVerticalScrollTarget(el, containVertical);
      const startX = event.pageX;
      const startY = event.pageY;
      const startScrollLeft = el.scrollLeft;
      const startScrollTop = verticalTarget ? readVerticalScroll(verticalTarget) : 0;

      let moved = false;
      let axis: DragAxis | null = null;
      let pointerX = startX;
      let pointerY = startY;
      let frame: number | null = null;
      const samples: VelocitySample[] = [{ x: startX, y: startY, t: performance.now() }];

      const applyScroll = () => {
        frame = null;

        const dx = pointerX - startX;
        const dy = pointerY - startY;

        if (axis == null) {
          axis = lockAxis(dx, dy);
          if (axis == null) return;

          moved = true;
          el.style.cursor = "grabbing";
          document.body.style.userSelect = "none";
        }

        if (axis === "x" && canScrollAxis(el, "x")) {
          el.scrollLeft = startScrollLeft - dx;
          return;
        }

        if (axis === "y" && verticalTarget) {
          writeVerticalScroll(verticalTarget, startScrollTop - dy);
        }
      };

      const onMouseMove = (e: MouseEvent) => {
        pointerX = e.pageX;
        pointerY = e.pageY;
        samples.push({ x: e.pageX, y: e.pageY, t: performance.now() });
        if (samples.length > 8) samples.shift();

        if (moved || Math.abs(e.pageX - startX) >= DRAG_THRESHOLD || Math.abs(e.pageY - startY) >= DRAG_THRESHOLD) {
          e.preventDefault();
        }

        if (frame == null) {
          frame = requestAnimationFrame(applyScroll);
        }
      };

      const cleanup = () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        if (frame != null) cancelAnimationFrame(frame);
        el.style.cursor = "";
        document.body.style.userSelect = "";
        cleanupDragRef.current = null;
      };

      const onMouseUp = () => {
        if (frame != null) {
          cancelAnimationFrame(frame);
          frame = null;
        }
        applyScroll();

        if (moved && axis != null) {
          if (samples.length >= 2) {
            const last = samples[samples.length - 1];
            const first = samples[Math.max(0, samples.length - 4)];
            const dt = last.t - first.t;
            if (dt > 0) {
              applyMomentum((last.x - first.x) / dt, (last.y - first.y) / dt, axis, verticalTarget);
            }
          }

          const preventClick = (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
          };
          document.addEventListener("click", preventClick, true);
          window.setTimeout(() => document.removeEventListener("click", preventClick, true), 0);
        }

        cleanup();
      };

      document.addEventListener("mousemove", onMouseMove, { passive: false });
      document.addEventListener("mouseup", onMouseUp);
      cleanupDragRef.current = cleanup;
    },
    [applyMomentum, containVertical, stopMomentum],
  );

  const dragScrollSx: SxProps<Theme> = scrollable
    ? {
        cursor: "grab",
        WebkitOverflowScrolling: "touch",
        overscrollBehavior: containVertical ? "contain" : "auto",
        scrollBehavior: "auto",
        scrollbarWidth: "none",
        msOverflowStyle: "none",
        "&::-webkit-scrollbar": { display: "none" },
        [`& ${INTERACTIVE_SELECTOR}`]: {
          cursor: "pointer",
        },
      }
    : {};

  return { ref, onMouseDown, dragScrollSx, scrollable };
}
