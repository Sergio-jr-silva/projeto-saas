# Landing Page Nexo Compras (SaaS Autônomo)

Landing page comercial estática do Nexo Compras, preparada para o modelo SaaS autônomo.

## O que esta landing faz
- Apresenta o produto, benefícios e funcionalidades reais.
- Exibe planos carregados dinamicamente de `GET {API_URL}/api/planos/publicos` (com fallback informativo configurável).
- Direciona o CTA para cadastro/checkout no app (`/cadastro?plano=...`).
- Publica suporte oficial exclusivamente por e-mail: `suporte@nexoscompras.com.br`.
- Inclui Termos de Uso e Política de Privacidade com estrutura SaaS B2B/LGPD (com campos do controlador/DPO para preenchimento antes da publicação oficial).

## Arquivos
- `index.html` — página principal.
- `styles.css` — estilos responsivos (320px a 1920px).
- `script.js` — menu mobile, links de cadastro, carregamento de planos da API, ano do rodapé.
- `config.js` — configuração de `API_URL`, `APP_URL`, e-mail de suporte e fallback de planos.
- `privacy.html` — Política de Privacidade.
- `terms.html` — Termos de Uso.
- `assets/` — logos/imagens.

## Configuração
Edite `config.js`:

```js
window.NEXO_CONFIG = {
  API_URL: "https://api.nexoscompras.com.br", // base da API
  APP_URL: "https://app.nexoscompras.com.br",  // base do app (cadastro/login)
  SUPPORT_EMAIL: "suporte@nexoscompras.com.br",
  PLANS_FALLBACK: [ /* fallback informativo quando API indisponível */ ]
};
```

Se `API_URL`/`APP_URL` ficarem vazios, o script tenta detectar automaticamente pelo domínio.

## Observações
- Sem WhatsApp e sem fluxo de captação por formulário comercial.
- Sem menções a SINc, sincronizador local ou ERP Firebird.
- Os planos devem vir da API em produção; o fallback não deve ser tratado como preço definitivo.
- Antes da publicação oficial, preencher Razão Social/CNPJ/Endereço/DPO em `privacy.html` e `terms.html`.

## Publicação
Pode ser publicada como site estático (Nginx/Cloudflare/hosting estático). Garanta que `/cadastro` e `/login` apontem para o app (ou configure `APP_URL`).
