declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
    __NEXO_CONFIG__?: Record<string, string>;
  }
}

const UTM_STORAGE_KEY = 'nexo_utm_params';
const BLOCKED_KEYS = new Set(['email', 'cnpj', 'cpf', 'telefone', 'phone', 'senha', 'password', 'token', 'nome', 'name']);

export type FunnelEventName =
  | 'landing_page_view'
  | 'plan_interest_click'
  | 'plan_select_click'
  | 'signup_started'
  | 'signup_completed'
  | 'checkout_started'
  | 'payment_confirmed'
  | 'subscription_activated';

export function captureUtmParams(search?: string): Record<string, string> {
  const params = new URLSearchParams(search ?? (typeof window !== 'undefined' ? window.location.search : ''));
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'];
  const collected: Record<string, string> = {};

  for (const k of keys) {
    const val = params.get(k)?.trim();
    if (val) collected[k] = val.slice(0, 120);
  }

  try {
    if (Object.keys(collected).length > 0) {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(collected));
      return collected;
    }
    const stored = sessionStorage.getItem(UTM_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return collected;
  }
}

function sanitizeParams(params: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (BLOCKED_KEYS.has(k.toLowerCase())) continue;
    if (v !== undefined && v !== null && v !== '') safe[k] = v;
  }
  return safe;
}

export function trackEvent(event: FunnelEventName, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const utms = captureUtmParams();
  const payload = sanitizeParams({ ...utms, ...params });

  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...payload });
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, payload);
    }
  } catch {
    // Nunca interrompe fluxo do usuario por falha de analytics
  }
}
