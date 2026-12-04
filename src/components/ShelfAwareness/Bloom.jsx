import { useFlowerArt } from '../../garden/FlowerDefs';

// Bounding box [x, y, w, h] of each flower's head drawing, so a head always fits its frame.
const HEAD_BOX = {"poppy":[-39,-39,77,77],"sunflower":[-37,-37,74,74],"daffodil":[-37,-38,77,72],"rose":[-39,-35,77,78],"cosmos":[-35,-32,67,65],"tulip":[-17,-51,34,57],"daisy":[-36,-34,71,69],"peony":[-44,-40,86,85],"dahlia":[-35,-35,70,70],"marigold":[-36,-36,71,72],"lily":[-38,-39,77,76],"ranunculus":[-38,-37,75,74],"zinnia":[-36,-34,72,67],"orchid":[-31,-30,62,61],"lavender":[-10,-66,21,66],"cherry":[-33,-34,68,68]};

// Bounding box of each whole plant (measured from the art), so tall blooms like tulips and daffodils never get cut off.
const PLANT_BOX = {"poppy":[-45,-145,89,149],"sunflower":[-43,-143,85,148],"daffodil":[-47,-149,98,152],"rose":[-45,-141,89,145],"cosmos":[-40,-137,78,142],"tulip":[-49,-167,89,175],"daisy":[-43,-141,84,146],"peony":[-45,-141,88,146],"dahlia":[-37,-136,72,140],"marigold":[-39,-139,77,144],"lily":[-38,-139,76,143],"ranunculus":[-42,-140,81,144],"zinnia":[-38,-136,76,140],"orchid":[-38,-130,73,139],"lavender":[-19,-186,42,189],"cherry":[-40,-141,80,145]};

function plantView(id) {
  const [x, y, w, h] = PLANT_BOX[id] || [-50, -150, 100, 160];
  return `${x} ${y} ${w} ${h}`;
}

function headView(id) {
  const [x, y, w, h] = HEAD_BOX[id] || [-34, -34, 68, 68];
  const side = Math.max(w, h) + 6;
  return `${x + w / 2 - side / 2} ${y + h / 2 - side / 2} ${side} ${side}`;
}

/**
 * A flower drawn straight into the page (not through <use>), so it survives
 * "Save this card" image export. `head` shows only the bloom, the default
 * shows the whole plant.
 */
export default function Bloom({ id, size = 64, head = false, fill = false, className = '', style }) {
  const mod = useFlowerArt();
  const art = mod?.ART?.[id];
  if (!art) return <span className={className} style={{ display: 'inline-block', width: head ? size : size * 0.8, height: size, ...style }} />;
  return (
    <svg
      viewBox={head ? headView(id) : plantView(id)}
      width={fill ? undefined : head ? size : size * (PLANT_BOX[id] ? PLANT_BOX[id][2] / PLANT_BOX[id][3] : 0.8)}
      height={fill ? undefined : size}
      className={className}
      style={fill ? { height: '100%', width: 'auto', maxWidth: '100%', ...style } : style}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: head ? art.h : art.c }}
    />
  );
}
