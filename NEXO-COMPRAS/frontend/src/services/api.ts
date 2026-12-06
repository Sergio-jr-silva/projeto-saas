export function resolveApiBaseUrl(): string {
  // 1. Runtime override via window.__NEXO_CONFIG__ (from config.js)
  const runtimeConfig = (window as any)?.__NEXO_CONFIG__?.API_URL;
  if (runtimeConfig && typeof runtimeConfig === 'string' && runtimeConfig.trim().length > 0) {
    return runtimeConfig.trim().replace(/\/+$/, '');
  }

  // 2. LocalStorage override (permite alternar IP em tempo de execução no browser)
  const localOverride = localStorage.getItem('nexo_api_url');
  if (localOverride && localOverride.trim().length > 0) {
    return localOverride.trim().replace(/\/+$/, '');
  }

  // 3. Build-time environment variable VITE_API_URL
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }

  // 4. Detecção automática de domínio de produção (nexoscompras.com.br / Railway) e LAN
  if (typeof window !== 'undefined' && window.location) {
    const { protocol, hostname, origin } = window.location;
    if (hostname && hostname.includes('nexoscompras.com.br')) {
      return 'https://api.nexoscompras.com.br/api';
    }
    if (hostname && hostname.endsWith('.up.railway.app')) {
      return `${origin}/api`;
    }
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1' && protocol.startsWith('http')) {
      return `${protocol}//${hostname}:5000/api`;
    }
  }

  // 5. Fallback padrão local
  return 'http://localhost:5000/api';
}

export const RESERVED_ROUTES = new Set([
  'login', 'admin', 'planos', 'api', 'cadastro', 'recuperar-senha',
  'cotacao', 'portal-servico', 'dashboard', 'produtos', 'fornecedores',
  'cotacoes', 'servicos', 'pedidos', 'relatorios', 'configuracoes',
  'usuarios', 'filiais', 'assinatura',
  'historico', 'comparacao', 'economia', 'economias', 'indicadores', 'analise-fornecedores',
  'health', 'static', 'assets',
  'comece-agora', 'checkout', 'app', 'renovar', 'pagamentos'
]);

export function getActiveCompanySlugFromUrl(): string | null {
  if (typeof window === 'undefined' || !window.location) return null;
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  const first = parts[0].toLowerCase();
  if (RESERVED_ROUTES.has(first)) return null;
  return first;
}

class ApiService {
  public getBaseUrl(): string {
    return resolveApiBaseUrl();
  }
  private getToken(): string | null {
    return localStorage.getItem('nexo_token');
  }

  public setToken(token: string) {
    localStorage.setItem('nexo_token', token);
  }

  public clearToken() {
    localStorage.removeItem('nexo_token');
  }

    private isPublicRoute(pathname: string): boolean {
    const p = (pathname || '/').toLowerCase();
    if (p === '/' || p === '/planos' || p === '/cadastro' || p === '/comece-agora' || p === '/checkout' || p === '/checkout/retorno' || p === '/login' || p === '/recuperar-senha') return true;
    if (p.startsWith('/cotacao/')) return true;
    if (p.startsWith('/portal-servico/')) return true;
    // slugged login (/:slug/login)
    if (/^\/[^/]+\/login\/?$/.test(p)) return true;
    return false;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const activeSlug = getActiveCompanySlugFromUrl();
    if (activeSlug) {
      headers['X-Tenant-Slug'] = activeSlug;
    }

    const baseUrl = this.getBaseUrl();
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
      this.clearToken();
      const pathname = window.location.pathname;
      const onPublic = this.isPublicRoute(pathname);
      const isSessionProbe = endpoint.startsWith('/auth/me');
      // Em rotas publicas ou na sondagem de sessao (/auth/me) com token expirado: limpar token silenciosamente, sem redirect para /login.
      if (!onPublic && !isSessionProbe) {
        const loginPath = activeSlug ? `/${activeSlug}/login` : '/login';
        if (pathname !== loginPath && !pathname.endsWith('/login')) {
          window.location.href = loginPath;
        }
      }
      throw new Error('Sessao expirada. Faca login novamente.');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const codigo = String(data?.codigo || '').toUpperCase();
      let msg = data.erro || `Erro HTTP ${response.status}`;
      if (codigo === 'PLAN_LIMIT_REACHED') {
        msg = data.erro || 'Limite do plano atingido. Para continuar, faça upgrade do seu plano.';
      }
      const err: any = new Error(msg);
      err.status = response.status;
      err.codigo = data.codigo;
      err.data = data;

      const assinaturaStatus = String(data?.assinaturaStatus || '').toUpperCase();
      const isTrialBlocked = codigo === 'TRIAL_EXPIRED' || codigo === 'SUBSCRIPTION_BLOCKED' || assinaturaStatus === 'TRIAL_EXPIRED' || assinaturaStatus === 'SUSPENDED';
      if ((response.status === 402 || response.status === 403) && isTrialBlocked) {
        const slug = getActiveCompanySlugFromUrl();
        const renovarPath = slug ? `/${slug}/renovar` : '/app/renovar';
        if (!window.location.pathname.endsWith('/renovar')) {
          window.location.href = renovarPath;
        }
      }

      throw err;
    }

    return data as T;
  }

  public get<T>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  public post<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public put<T>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(endpoint: string) {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  public async postForm<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const baseUrl = this.getBaseUrl();
    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (response.status === 401) {
      this.clearToken();
      const pathname = window.location.pathname;
      const onPublic = this.isPublicRoute(pathname);
      if (!onPublic) {
        const activeSlug = getActiveCompanySlugFromUrl();
        const loginPath = activeSlug ? `/${activeSlug}/login` : '/login';
        if (pathname !== loginPath && !pathname.endsWith('/login')) {
          window.location.href = loginPath;
        }
      }
      throw new Error('Sessao expirada. Faca login novamente.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.erro || `Erro HTTP ${response.status}`);
    }
    return data as T;
  }

  public async openAuthenticatedDocument(endpoint: string): Promise<void> {
    const popup = window.open('', '_blank');
    if (popup) {
      popup.document.title = 'Carregando documento...';
      popup.document.body.innerHTML =
        '<div style="font-family:sans-serif;padding:40px;text-align:center;color:#475569">Carregando documento...</div>';
    }

    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const activeSlug = getActiveCompanySlugFromUrl();
    if (activeSlug) {
      headers['X-Tenant-Slug'] = activeSlug;
    }

    try {
      const response = await fetch(`${this.getBaseUrl()}${endpoint}`, {
        method: 'GET',
        headers,
      });

      if (response.status === 401) {
        if (popup) popup.close();
        this.clearToken();
        const pathname = window.location.pathname;
        const onPublic = this.isPublicRoute(pathname);
        if (!onPublic) {
          const loginPath = activeSlug ? `/${activeSlug}/login` : '/login';
          if (pathname !== loginPath && !pathname.endsWith('/login')) {
            window.location.href = loginPath;
          }
        }
        return;
      }

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        let msg = `Não foi possível carregar o documento (HTTP ${response.status}).`;
        try {
          const parsed = JSON.parse(text);
          if (parsed?.erro) msg = parsed.erro;
        } catch {}
        if (popup) {
          popup.document.title = 'Erro ao carregar documento';
          popup.document.body.innerHTML = `<div style="font-family:sans-serif;padding:40px;text-align:center;color:#b91c1c"><h3>Erro ao carregar documento</h3><p>${msg}</p></div>`;
        }
        return;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        const html = await response.text();
        if (popup) {
          popup.document.open();
          popup.document.write(html);
          popup.document.close();
        } else {
          const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
          const blobUrl = URL.createObjectURL(blob);
          window.location.href = blobUrl;
        }
        return;
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      if (popup) {
        popup.location.href = blobUrl;
      } else {
        window.location.href = blobUrl;
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err: any) {
      const msg = err?.message || 'Falha de conexão ao carregar o documento.';
      if (popup) {
        popup.document.title = 'Erro ao carregar documento';
        popup.document.body.innerHTML = `<div style="font-family:sans-serif;padding:40px;text-align:center;color:#b91c1c"><h3>Erro ao carregar documento</h3><p>${msg}</p></div>`;
      }
    }
  }
}

export const api = new ApiService();

