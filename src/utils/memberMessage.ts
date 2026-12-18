export function siteAddress(origin: string, baseUrl: string): string {
  return `${origin}${baseUrl}`;
}

export function whatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
