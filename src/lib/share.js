// Send an image out of the app. Phones get the native share sheet (Instagram, Messages, Photos...).
// Anywhere that can't share files, or when the browser refuses because the image took a moment to
// make, the app shows its own share sheet instead (see ShareSheet in StoryCut).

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

export const SHARE_TEXT = 'My year in books, made with Petal & Page';
export const siteUrl = () => (typeof location !== 'undefined' ? location.origin : '');

/** Returns 'shared', 'cancelled', 'unsupported' (no file sharing here) or 'blocked' (the browser said no this time). */
export async function shareImage(dataUrl, filename, title = 'My reading year') {
  const file = toFile(dataUrl, filename);
  try {
    if (!canShareFiles() || !navigator.canShare({ files: [file] })) return 'unsupported';
    await navigator.share({ files: [file], title, text: `${SHARE_TEXT}: ${siteUrl()}` }); // the picture can't hold a link, so it goes in the message
    return 'shared';
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
    return 'blocked';
  }
}

export function downloadImage(dataUrl, filename) {
  const a = document.createElement('a');
  a.download = filename;
  a.href = dataUrl;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Puts the picture on the clipboard, so it can be pasted into a chat or a post. Returns true if it worked. */
export async function copyImage(dataUrl) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return false;
    const blob = await (await fetch(dataUrl)).blob();
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
    return true;
  } catch {
    return false;
  }
}

/** Links to apps that can take text and a link (they can't take the picture from a web page). */
export function appLinks() {
  const u = encodeURIComponent(siteUrl());
  const t = encodeURIComponent(SHARE_TEXT);
  return [
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}` },
    { id: 'messages', label: 'Messages', href: `sms:?&body=${t}%20${u}` },
    { id: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { id: 'email', label: 'Email', href: `mailto:?subject=${encodeURIComponent('My year in books')}&body=${t}%20${u}` },
  ];
}
