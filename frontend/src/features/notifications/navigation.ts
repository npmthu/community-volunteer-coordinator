export const NOTIFICATIONS_ROUTE = '/notifications';

export function resolveNotificationTarget(targetUrl?: string | null): string {
  if (!targetUrl) return NOTIFICATIONS_ROUTE;
  if (targetUrl.startsWith('/')) return targetUrl;
  return `/${targetUrl}`;
}

export function navigateToUrl(url: string, navigate?: (to: string) => void): void {
  if (navigate) {
    navigate(url);
    return;
  }
  window.location.assign(url);
}
