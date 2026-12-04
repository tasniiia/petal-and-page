import { useFlowerArt } from '../../garden/FlowerDefs';

// Bounding box [x, y, w, h] of each flower's head drawing, so a head always fits its frame.
const HEAD_BOX = {"poppy":[-39,-39,77,77],"sunflower":[-37,-37,74,74],"daffodil":[-37,-38,77,72],"rose":[-36,-35,74,68],"cosmos":[-35,-32,67,65],"tulip":[-15,-39,31,44],"daisy":[-36,-34,71,69],"peony":[-42,-41,85,83],"dahlia":[-35,-35,70,70],"marigold":[-36,-36,71,72],"lily":[-38,-39,77,76],"ranunculus":[-38,-37,75,74],"zinnia":[-34,-35,68,70],"orchid":[-31,-30,62,61],"bluebell":[-8,-34,26,61],"cherry":[-33,-34,68,68]};

// Bounding box of each whole plant (measured from the art), so tall blooms like tulips and daffodils never get cut off.
const PLANT_BOX = {"poppy":[-50,-149,98,154],"sunflower":[-48,-148,94,153],"daffodil":[-52,-154,109,158],"rose":[-46,-145,94,150],"cosmos":[-44,-141,86,146],"tulip":[-50,-157,91,165],"daisy":[-47,-145,93,150],"peony":[-48,-146,97,151],"dahlia":[-41,-140,79,144],"marigold":[-43,-144,86,148],"lily":[-42,-143,84,147],"ranunculus":[-46,-144,90,149],"zinnia":[-40,-141,80,145],"orchid":[-39,-133,75,143],"bluebell":[-33,-150,71,155],"cherry":[-44,-145,88,150]};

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
