const DETAIL_FADE_ID = "stargaze-detail-fade";

export function crossfadeDetailSide(detail: HTMLElement, outgoingLayer: HTMLElement) {
  const style = getComputedStyle(detail);
  if (style.getPropertyValue("--crossfade-detail-side").trim() !== "1" || !detail.animate) return;

  const bounds = detail.getBoundingClientRect();
  const layerBounds = outgoingLayer.getBoundingClientRect();
  const outgoing = detail.cloneNode(true) as HTMLElement;
  Object.assign(outgoing.style, {
    top: `${bounds.top - layerBounds.top}px`,
    left: `${bounds.left - layerBounds.left}px`,
    width: `${bounds.width}px`,
    minHeight: "0",
    paddingBlock: style.paddingBlock,
    opacity: style.opacity,
  });

  const images = detail.querySelectorAll("img");
  outgoing.querySelectorAll("img").forEach((image, index) => {
    const frame = getComputedStyle(images[index]);
    image.style.opacity = frame.opacity;
    image.style.filter = frame.filter;
    image.style.transition = "none";
  });

  const outgoingOpacity = Number(style.opacity);
  outgoingLayer.replaceChildren(outgoing);
  void outgoing.animate([{ opacity: outgoingOpacity }, { opacity: 0 }], {
    duration: 220,
    easing: "ease-out",
    fill: "forwards",
  }).finished.then(() => outgoing.remove(), () => outgoing.remove());

  detail.getAnimations().find(({ id }) => id === DETAIL_FADE_ID)?.cancel();
  detail.animate([{ opacity: 0 }, { opacity: 1 }], {
    id: DETAIL_FADE_ID,
    duration: 340,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  });
}
