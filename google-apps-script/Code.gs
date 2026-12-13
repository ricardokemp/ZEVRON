const OWNER_EMAIL = 'kemp.ricardo@gmail.com';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function doPost(e) {
  const data = (e && e.parameter) ? e.parameter : {};
  if (data.website) {
    Logger.log('Solicitação bloqueada pelo campo anti-spam.');
    return ContentService.createTextOutput('OK');
  }

  const customerEmail = String(data.email || '').trim();
  if (!customerEmail) {
    throw new Error('E-mail do cliente não informado.');
  }

  const customerName = String(data.Nome || 'cliente').trim();
  const subject = 'Nova solicitação de orçamento | ZEVRON';
  const fields = [
    ['Nome', data.Nome], ['Empresa', data.Empresa], ['E-mail', customerEmail],
    ['Telefone', data.Telefone], ['Serviço', data['Serviço']], ['CEP', data.CEP],
    ['Número', data['Número']], ['Rua', data.Rua], ['Bairro', data.Bairro],
    ['Complemento', data.Complemento], ['Cidade', data.Cidade], ['UF', data.UF],
    ['Prazo', data.Prazo], ['Descrição', data['Descrição']]
  ];
  const body = 'Nova solicitação recebida pelo site da ZEVRON:\n\n' +
    fields.filter(item => item[1]).map(item => item[0] + ': ' + item[1]).join('\n');

  Logger.log('Iniciando envio da solicitação para o endereço administrativo.');
  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: subject,
    body: body,
    replyTo: customerEmail
  });
  Logger.log('E-mail administrativo enviado ao serviço de e-mail.');

  const customerSubject = 'Recebemos sua solicitação | ZEVRON';
  const plainBody =
    'Olá, ' + customerName + '!\n\n' +
    'Recebemos sua solicitação de orçamento. Nossa equipe analisará as informações e entrará em contato.\n\n' +
    'Obrigado por considerar a ZEVRON.\n' +
    'ZEVRON | Drone & Technology Solutions';

  const htmlBody = `
    <div style="margin:0;padding:32px 12px;background:#f3f6fa;font-family:Arial,Helvetica,sans-serif;color:#172033;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5eaf1;">
        <div style="padding:30px 32px;background:#101b2d;text-align:left;">
          <div style="font-size:13px;letter-spacing:3px;font-weight:700;color:#8ed8ff;">ZEVRON</div>
          <div style="margin-top:9px;font-size:13px;color:#c7d3e2;">DRONE &amp; TECHNOLOGY SOLUTIONS</div>
        </div>
        <div style="padding:34px 32px 28px;">
          <div style="display:inline-block;padding:7px 12px;border-radius:20px;background:#e9f8f1;color:#16794b;font-size:12px;font-weight:700;">SOLICITAÇÃO RECEBIDA</div>
          <h1 style="margin:20px 0 12px;font-size:26px;line-height:1.25;color:#142238;">Obrigado, ${escapeHtml(customerName)}!</h1>
          <p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#526176;">Recebemos sua solicitação de orçamento. Nossa equipe vai analisar as informações e entrar em contato em breve.</p>
          <div style="margin:24px 0;padding:18px 20px;background:#f5f8fc;border-left:4px solid #36a9e8;border-radius:8px;">
            <div style="font-size:14px;font-weight:700;color:#172b45;">O que acontece agora?</div>
            <p style="margin:8px 0 0;font-size:14px;line-height:1.6;color:#526176;">Nossa equipe avaliará os detalhes enviados para preparar o melhor atendimento para sua necessidade.</p>
          </div>
          <p style="margin:22px 0 0;font-size:14px;line-height:1.7;color:#526176;">Se precisar complementar alguma informação, basta responder a este e-mail.</p>
          <p style="margin:26px 0 0;font-size:14px;color:#172b45;font-weight:700;">Obrigado por escolher a ZEVRON.</p>
        </div>
        <div style="padding:20px 32px;background:#f5f7fa;border-top:1px solid #e8edf3;">
          <div style="font-size:12px;color:#718096;line-height:1.6;">ZEVRON | Drone &amp; Technology Solutions<br>Este é um e-mail automático de confirmação de recebimento.</div>
        </div>
      </div>
    </div>`;

  Logger.log('Iniciando envio da confirmação ao cliente: ' + customerEmail);
  MailApp.sendEmail({
    to: customerEmail,
    subject: customerSubject,
    body: plainBody,
    htmlBody: htmlBody,
    name: 'ZEVRON | Drone & Technology Solutions'
  });
  Logger.log('Confirmação enviada ao serviço de e-mail.');

  return ContentService.createTextOutput('OK');
}
