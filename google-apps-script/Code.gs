const OWNER_EMAIL = 'kemp.ricardo@gmail.com';
const WHATSAPP_URL = 'https://wa.me/5511958623469';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function responsePage(requestId, status) {
  const safeRequestId = String(requestId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  const payload = JSON.stringify({
    source: 'zevron-form',
    requestId: safeRequestId,
    status: status === 'success' ? 'success' : 'error'
  }).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput(
    '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.parent.postMessage(' + payload + ', "*");' +
    '<\/script></body></html>'
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  const data = (e && e.parameter) ? e.parameter : {};
  const requestId = data.requestId || '';
  try {
  if (data.website) {
    Logger.log('Solicitação bloqueada pelo campo anti-spam.');
    return responsePage(requestId, 'success');
  }

  const customerEmail = String(data.email || '').trim();
  if (!customerEmail) {
    throw new Error('E-mail do cliente não informado.');
  }

  const customerName = String(data.Nome || 'cliente').trim();
  const safeName = escapeHtml(customerName);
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

  // Monta uma resposta personalizada com os campos disponíveis no formulário.
  const customerCompany = String(data.Empresa || '').trim();
  const customerService = String(data['Serviço'] || '').trim();
  const projectDescription = String(data['Descrição'] || '').trim();
  const customerCity = String(data.Cidade || '').trim();
  const customerState = String(data.UF || '').trim();
  const customerLocation = [customerCity, customerState].filter(Boolean).join('/');
  const customerDeadline = String(data.Prazo || '').trim();

  const replySubject = 'Sobre sua solicitação' + (customerService ? ' de ' + customerService : '') + ' | ZEVRON';
  const replyLines = [
    'Olá, ' + customerName,
    '',
    'Obrigado por entrar em contato com a ZEVRON.',
    '',
    'Recebi sua solicitação' +
      (customerCompany ? ' em nome da ' + customerCompany : '') +
      (customerService ? (customerCompany ? ' e verifiquei' : ' e verifiquei') + ' seu interesse em nosso serviço de ' + customerService : '') +
      '.',
  ];
  if (projectDescription) {
    replyLines.push('', 'Pelo que descreveu, seu projeto envolve:', '', projectDescription);
  }
  if (customerLocation || customerDeadline) {
    let contextLine = 'Identifiquei também que';
    if (customerLocation) contextLine += ' o atendimento seria em ' + customerLocation;
    if (customerLocation && customerDeadline) contextLine += ', com previsão de execução em ' + customerDeadline;
    else if (customerDeadline) contextLine += ' a previsão de execução é ' + customerDeadline;
    replyLines.push('', contextLine + '.');
  }
  replyLines.push(
    '',
    'Gostaria de conversar um pouco mais sobre esses pontos para compreender melhor sua necessidade e avaliar como podemos contribuir com o projeto.',
    '',
    'Fico à disposição para alinharmos os próximos passos.',
    '',
    'Atenciosamente,',
    '',
    'Ricardo Kemp',
    'ZEVRON | Drone & Technology Solutions'
  );
  const replyBody = replyLines.join('\\n');
  const gmailReplyUrl = 'https://mail.google.com/mail/?view=cm&fs=1' +
    '&to=' + encodeURIComponent(customerEmail) +
    '&su=' + encodeURIComponent(replySubject) +
    '&body=' + encodeURIComponent(replyBody);

  const adminRows = fields.filter(item => item[1]).map(item =>
    '<tr>' +
      '<td style="width:155px;padding:12px 14px;border-bottom:1px solid #e5edf3;background:#f4f7fa;color:#607487;font-size:12px;font-weight:700;">' + escapeHtml(item[0]) + '</td>' +
      '<td style="padding:12px 14px;border-bottom:1px solid #e5edf3;color:#172b3d;font-size:13px;line-height:1.6;">' + escapeHtml(item[1]) + '</td>' +
    '</tr>'
  ).join('');

  const adminHtml = `
    <div style="margin:0;padding:28px 12px;background:#f2f6f9;font-family:Arial,Helvetica,sans-serif;color:#102235;">
      <div style="max-width:680px;margin:0 auto;background:#ffffff;border:1px solid #dce5ed;border-radius:5px;overflow:hidden;">
        <div style="height:4px;background:#078fe8;"></div>
        <div style="padding:27px 32px;background:#061525;">
          <div style="font-size:30px;font-weight:800;letter-spacing:3px;color:#ffffff;">ZEV<span style="color:#43c8f5;">RON</span></div>
          <div style="margin-top:8px;font-size:10px;font-weight:700;letter-spacing:2px;color:#a9c3d8;">DRONE &amp; TECHNOLOGY SOLUTIONS</div>
        </div>
        <div style="padding:30px 32px;">
          <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#078fe8;">NOVO CONTATO PELO SITE</div>
          <h1 style="margin:12px 0 8px;font-size:25px;line-height:1.2;color:#061525;">Nova solicitação de orçamento</h1>
          <p style="margin:0 0 23px;font-size:13px;line-height:1.7;color:#607487;">Uma pessoa preencheu o formulário de contato da ZEVRON. Confira os dados abaixo.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid #e5edf3;">
            ${adminRows}
          </table>
          <div style="margin-top:24px;">
            <a href="${escapeHtml(gmailReplyUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 18px;background:#078fe8;color:#ffffff;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:.5px;border-radius:3px;">RESPONDER AO CLIENTE</a>
          </div>
        </div>
        <div style="padding:19px 32px;background:#061525;color:#a9c3d8;font-size:10px;line-height:1.7;">ZEVRON | Drone &amp; Technology Solutions<br>Guarulhos, São Paulo, Brasil</div>
      </div>
    </div>`;

  Logger.log('Iniciando envio da solicitação para o endereço administrativo.');
  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: subject,
    body: body,
    htmlBody: adminHtml,
    replyTo: customerEmail,
    name: 'ZEVRON | Nova solicitação'
  });
  Logger.log('E-mail administrativo enviado ao serviço de e-mail.');

  const customerSubject = 'Recebemos sua solicitação | ZEVRON';
  const plainBody =
    'Olá, ' + customerName + '!\n\n' +
    'Recebemos sua solicitação de orçamento. Nossa equipe analisará as informações e entrará em contato em breve.\n\n' +
    'Tecnologia aérea. Precisão em cada missão.\n' +
    'ZEVRON | Drone & Technology Solutions\n' +
    'Guarulhos, São Paulo | WhatsApp: (11) 95862-3469';

  const htmlBody = `
  <div style="margin:0;padding:28px 12px;background-color:#f2f6f9;font-family:'DM Sans',Arial,Helvetica,sans-serif;color:#102235;">
    <div style="max-width:620px;margin:0 auto;overflow:hidden;background:#ffffff;border:1px solid #dce5ed;border-radius:5px;">
      <div style="height:4px;background:linear-gradient(90deg,#078fe8,#43c8f5);font-size:0;line-height:0;">&nbsp;</div>
      <div style="padding:30px 34px 28px;background:#061525;">
        <div style="font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:34px;line-height:1;font-weight:800;letter-spacing:3px;color:#ffffff;">ZEV<span style="color:#43c8f5;">RON</span></div>
        <div style="margin-top:9px;font-size:10px;font-weight:700;letter-spacing:2px;color:#a9c3d8;">DRONE &amp; TECHNOLOGY SOLUTIONS</div>
        <div style="margin-top:23px;width:38px;height:2px;background:#078fe8;font-size:0;">&nbsp;</div>
        <div style="margin-top:13px;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#43c8f5;">Tecnologia aérea. Precisão em cada missão.</div>
      </div>
      <div style="padding:36px 34px 34px;">
        <div style="display:inline-block;padding:7px 11px;background:#e8f6fd;border-left:3px solid #078fe8;color:#0878c8;font-size:10px;font-weight:700;letter-spacing:1.3px;">SOLICITAÇÃO RECEBIDA</div>
        <h1 style="margin:22px 0 14px;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:34px;line-height:1.05;font-weight:700;text-transform:uppercase;color:#061525;">Obrigado, ${safeName}.</h1>
        <p style="margin:0;font-size:15px;line-height:1.8;color:#526779;">Sua solicitação chegou à equipe da ZEVRON. Agradecemos por compartilhar seu projeto conosco.</p>
        <div style="margin:26px 0;padding:21px 22px;background:#f2f6f9;border-left:3px solid #43c8f5;">
          <div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#078fe8;">Próximos passos</div>
          <p style="margin:10px 0 0;font-size:13px;line-height:1.75;color:#526779;">Nossa equipe vai analisar as informações enviadas e entrará em contato para conversar sobre sua necessidade, o escopo do serviço e os próximos detalhes.</p>
        </div>
        <p style="margin:0 0 24px;font-size:13px;line-height:1.75;color:#526779;">Se quiser acrescentar alguma informação, basta responder a este e-mail. Será um prazer atender você.</p>
        <a href="${WHATSAPP_URL}" style="display:inline-block;padding:14px 20px;background:#078fe8;color:#ffffff;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;border-radius:3px;">Fale com a ZEVRON pelo WhatsApp</a>
        <p style="margin:27px 0 0;font-size:13px;font-weight:700;color:#102235;">Obrigado pela confiança.</p>
      </div>
      <div style="padding:22px 34px;background:#061525;">
        <div style="font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:19px;font-weight:800;letter-spacing:2px;color:#ffffff;">ZEV<span style="color:#43c8f5;">RON</span></div>
        <div style="margin-top:7px;font-size:10px;line-height:1.8;letter-spacing:.5px;color:#a9c3d8;">DRONE &amp; TECHNOLOGY SOLUTIONS<br>Guarulhos, São Paulo, Brasil<br>WhatsApp: (11) 95862-3469</div>
        <div style="margin-top:15px;padding-top:13px;border-top:1px solid #ffffff25;font-size:9px;line-height:1.6;color:#8197aa;">Esta é uma mensagem automática para confirmar o recebimento da sua solicitação.</div>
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

  return responsePage(requestId, 'success');
  } catch (error) {
    Logger.log('Falha ao processar solicitação: ' + (error && error.message ? error.message : error));
    return responsePage(requestId, 'error');
  }
}
