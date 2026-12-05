// Send an image out of the app. Phones get the native share sheet (Instagram, Messages, Photos...);
// anywhere that can't share files falls back to a normal download.

function toFile(dataUrl, filename) {
  const [head, b64] = dataUrl.split(',');
  const type = /data:([^;]+)/.exec(head)?.[1] || 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type });
}

export function canShareFiles() {
  try {
    return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
  } catch {
    return false;
  }
}

/** Returns 'shared', 'saved' or 'cancelled'. Throws only if the image itself could not be made. */
export async function shareImage(dataUrl, filename, title = 'My reading year') {
  const file = toFile(dataUrl, filename);
  if (canShareFiles() && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text: 'Made with Petal & Page' });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
      /* the share sheet failed: fall through to a download */
    }
  }
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
  return 'saved';
}
