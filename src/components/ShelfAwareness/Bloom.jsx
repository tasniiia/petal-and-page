import { useFlowerArt } from '../../garden/FlowerDefs';
import { HEAD_BOX, PLANT_BOX } from '../../garden/flowerBoxes';

// Bounding box [x, y, w, h] of each flower's head drawing, so a head always fits its frame.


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
