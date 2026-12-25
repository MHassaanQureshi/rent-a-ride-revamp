const DATA_URI = /^data:image\/(?:png|jpeg|jpg|webp);base64,/;
const TRUSTED_HOSTS = /^(?:res\.cloudinary\.com|car-rental-website-five\.vercel\.app|[a-z0-9-]+\.public\.blob\.vercel-storage\.com)$/;

export const MAX_IMAGE_CHARS = 3_500_000;

/** A real PNG, JPEG or WEBP embedded as base64; checks the content, not just the label. */
export function isUploadedImage(value: string) {
  const prefix = DATA_URI.exec(value);
  if (!prefix) return false;
  const body = value.slice(prefix[0].length);
  if (!/^(?:iVBORw0KGgo|\/9j\/|UklGR)/.test(body)) return false;
  return /^[A-Za-z0-9+/]+={0,2}$/.test(body);
}

/** Vehicle photos may also be files on this site or on the configured image hosts. */
export function isAllowedVehicleImage(value: string) {
  if (/^\/(?!\/)[\w\-./]+$/.test(value) && !value.includes("..")) return true;
  if (value.startsWith("https://")) {
    try {
      const url = new URL(value);
      return !url.username && !url.port && TRUSTED_HOSTS.test(url.hostname);
    } catch {
      return false;
    }
  }
  return isUploadedImage(value);
}

export const totalChars = (images: Array<string | undefined>) =>
  images.reduce<number>((sum, image) => sum + (image?.length || 0), 0);
