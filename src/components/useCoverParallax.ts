import { useCallback, useEffect, useRef } from "react";

type Axis = { position: number; velocity: number; target: number };

type CoverMotion = {
  x: Axis;
  y: Axis;
  frame?: number;
  time?: number;
};

const RESPONSE = 24;

function rest(): CoverMotion {
  return { x: { position: 0, velocity: 0, target: 0 }, y: { position: 0, velocity: 0, target: 0 } };
}

function advance(axis: Axis, seconds: number, decay: number): boolean {
  // Retain velocity when the pointer changes direction, including on leaving the blurb.
  const displacement = axis.position - axis.target;
  const correction = axis.velocity + RESPONSE * displacement;
  axis.position = axis.target + (displacement + correction * seconds) * decay;
  axis.velocity = (axis.velocity - RESPONSE * correction * seconds) * decay;

  if (Math.abs(axis.position - axis.target) > 0.001 || Math.abs(axis.velocity) > 0.015) return true;

  axis.position = axis.target;
  axis.velocity = 0;
  return false;
}

export function useCoverParallax(bookId: string) {
  const artworkRef = useRef<HTMLDivElement>(null);
  const motion = useRef<CoverMotion>(rest());
  const media = useRef<MediaQueryList>(null);

  const aim = useCallback((x: number, y: number) => {
    const artwork = artworkRef.current;
    const state = motion.current;
    if (!artwork || !media.current?.matches || (state.x.target === x && state.y.target === y)) return;

    state.x.target = x;
    state.y.target = y;
    if (state.frame !== undefined) return;

    const draw = (time: number) => {
      const seconds = state.time === undefined ? 1 / 60 : Math.min((time - state.time) / 1000, 0.04);
      const decay = Math.exp(-RESPONSE * seconds);
      const movingX = advance(state.x, seconds, decay);
      const movingY = advance(state.y, seconds, decay);
      artwork.style.setProperty("--cover-look-x", state.x.position.toFixed(4));
      artwork.style.setProperty("--cover-look-y", state.y.position.toFixed(4));

      if (movingX || movingY) {
        state.time = time;
        state.frame = requestAnimationFrame(draw);
      } else {
        state.time = undefined;
        state.frame = undefined;
      }
    };

    state.frame = requestAnimationFrame(draw);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    media.current = preference;
    const artwork = artworkRef.current;

    function reset() {
      if (motion.current.frame !== undefined) cancelAnimationFrame(motion.current.frame);
      motion.current = rest();
      artwork?.style.removeProperty("--cover-look-x");
      artwork?.style.removeProperty("--cover-look-y");
    }

    preference.addEventListener("change", reset);
    return () => {
      preference.removeEventListener("change", reset);
      reset();
    };
  }, []);

  useEffect(() => aim(0, 0), [aim, bookId]);

  return { artworkRef, aim };
}
