# Landing page comercial do Nexo Compras

Projeto HTML, CSS e JavaScript estático, separado da aplicação operacional. Inclui a identidade vetorial aprovada em `assets/logo-comercial.svg`, 12 seções de conteúdo e layout responsivo.

## Executar localmente

Na pasta `NEXO-COMPRAS/landing-page`, rode `python -m http.server 8080` e acesse `http://localhost:8080`.

## Captação de demonstrações

O formulário valida os sete campos, mascara/valida o WhatsApp, exige consentimento, protege o botão contra duplicação e usa um campo honeypot. O endpoint não foi configurado (`config.js` contém string vazia), então os dados não saem do navegador e o formulário informa que não houve envio. Para ativar, configure `window.NEXO_LEAD_ENDPOINT` com um serviço aprovado que grave consentimento e timestamp, valide servidor a servidor, aplique limite contra spam, configure CORS para o domínio, política de retenção e controles de acesso.

Antes de coletar leads, confirme a razão social/controlador, contato para direitos LGPD, prazo de retenção e procedimento de exclusão e atualize `privacy.html`. Esse dado e o endpoint de captação não constavam dos materiais disponíveis, por isso não foram inventados.

O Instagram documentado é `@nexocompras`; a página usa o link comercial de WhatsApp fornecido pelo usuário. Confirme a titularidade do número antes de publicar.

## Publicação proposta

Pode ser hospedada como site estático independente em um subdomínio comercial. Nenhum DNS foi alterado e o site não foi publicado. Antes da publicação, configurar o endpoint e o aviso de privacidade; validar em 320–480 px, 768–1024 px e desktop.

Os painéis são mockups visuais com dados de exemplo, sem métricas, clientes ou resultados de negócio apresentados como reais.
