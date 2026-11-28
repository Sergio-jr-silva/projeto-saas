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

const phone = document.querySelector('[name="whatsapp"]');
phone.addEventListener('input', () => {
  const digits = phone.value.replace(/\D/g, '').slice(0, 11);
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  phone.value = !digits ? '' : digits.length <= 2 ? `(${ddd}` : digits.length <= 10
    ? `(${ddd}) ${rest.slice(0, 4)}${rest.length > 4 ? `-${rest.slice(4)}` : ''}`
    : `(${ddd}) ${rest.slice(0, 5)}${rest.length > 5 ? `-${rest.slice(5)}` : ''}`;
});

const form = document.querySelector('#lead-form');
const status = document.querySelector('#form-status');
const submit = form.querySelector('[type="submit"]');
let submitting = false;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting) return;
  const fields = [...form.querySelectorAll('[required]')];
  let firstInvalid = null;
  for (const field of fields) {
    field.setCustomValidity('');
    let message = '';
    if (field.type === 'checkbox' && !field.checked) message = 'Marque o consentimento para solicitar contato.';
    else if (!field.value.trim()) message = 'Preencha este campo.';
    else if (field.name === 'whatsapp') {
      const digits = field.value.replace(/\D/g, '');
      const ddd = Number(digits.slice(0, 2));
      if (![10, 11].includes(digits.length) || ddd < 11 || ddd > 99) message = 'Informe um telefone com DDD válido (10 ou 11 dígitos).';
    }
    field.setCustomValidity(message);
    if (message && !firstInvalid) firstInvalid = field;
  }
  if (firstInvalid) {
    status.textContent = firstInvalid.validationMessage;
    firstInvalid.reportValidity();
    firstInvalid.focus();
    return;
  }
  if (form.elements.website.value) return;
  const endpoint = window.NEXO_LEAD_ENDPOINT;
  if (!endpoint) {
    status.textContent = 'O formulário está validado, mas o canal seguro de captação ainda não foi configurado. Nenhum dado foi enviado.';
    return;
  }
  submitting = true;
  submit.disabled = true;
  status.textContent = 'Enviando solicitação…';
  const values = Object.fromEntries(new FormData(form).entries());
  values.consentimento = form.elements.consentimento.checked;
  values.whatsapp = form.elements.whatsapp.value.replace(/\D/g, '');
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
