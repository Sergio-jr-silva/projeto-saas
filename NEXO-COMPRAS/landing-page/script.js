const menuButton = document.querySelector('.menu');
const navigation = document.querySelector('.top nav');
menuButton.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
}));
document.querySelector('#year').textContent = String(new Date().getFullYear());

const form = document.querySelector('#lead-form');
const status = document.querySelector('#form-status');
const submit = form.querySelector('[type="submit"]');
let submitting = false;

// Validação dos 6 campos comerciais
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;
  
  const campos = [
    'nome', 'empresa', 'segmento', 'cidade', 'whatsapp', 'dificuldade'
  ];
  let firstInvalid = null;
  
  for (const campo of campos) {
    const field = form.elements[campo];
    if (!field) continue;
    
    field.setCustomValidity('');
    let message = '';
    
    if (field.name === 'whatsapp') {
      const digits = field.value.replace(/\D/g, '');
      const ddd = Number(digits.slice(0, 2));
      if (![10, 11].includes(digits.length) || ddd < 11 || ddd > 99) {
        message = 'Informe um telefone com DDD válido (10 ou 11 dígitos).';
      }
    } else if (!field.value.trim()) {
      message = `Preencha o campo ${field.name || 'obrigatório'}.`;
    }
    
    field.setCustomValidity(message);
    if (message && !firstInvalid) firstInvalid = field;
  }
  
  // Verificar honeypot (anti-spam)
  const honeypot = form.elements.website;
  if (honeypot && honeypot.value) return;
  
  // Verificar consentimento LGPD
  const consentimento = form.elements.consentimento;
  if (consentimento && !consentimento.checked) {
    status.textContent = 'Marque o consentimento para solicitar contato.';
    firstInvalid = firstInvalid || consentimento;
    consentimento.focus();
    return;
  }
  
  if (firstInvalid) {
    status.textContent = firstInvalid.validationMessage;
    firstInvalid.reportValidity();
    firstInvalid.focus();
    return;
  }
  
  const endpoint = window.NEXO_LEAD_ENDPOINT;
  if (!endpoint) {
    status.textContent = 'O formulário está validado, mas o canal seguro de captação ainda não foi configurado. Nenhum dado foi enviado.';
    return;
  }
  
  submitting = true;
  submit.disabled = true;
  status.textContent = 'Enviando solicitação…';
  
  const formData = new FormData(form);
  const values = Object.fromEntries(formData.entries());
  values.consentimento = consentimento.checked;
  values.consentimentoLgpd = consentimento.checked;
  
  // Formatar whatsapp para remover caracteres não numéricos
  if (values.whatsapp) values.whatsapp = values.whatsapp.replace(/\D/g, '');
  
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
      credentials: 'omit'
    });
    if (!response.ok) throw new Error('O serviço não confirmou o recebimento.');
    status.textContent = 'Solicitação registrada. A equipe comercial entrará em contato pelo WhatsApp informado.';
    form.reset();
  } catch {
    status.textContent = 'Não foi possível registrar sua solicitação agora. Tente novamente mais tarde ou fale com a equipe comercial.';
  } finally {
    submitting = false;
    submit.disabled = false;
  }
});