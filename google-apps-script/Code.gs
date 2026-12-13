const OWNER_EMAIL = 'kemp.ricardo@gmail.com';

function doPost(e) {
  try {
    const data = (e && e.parameter) ? e.parameter : {};
    if (data.website) return ContentService.createTextOutput('OK');

    const customerEmail = String(data.email || '').trim();
    if (!customerEmail) throw new Error('E-mail do cliente não informado.');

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

    MailApp.sendEmail({to: OWNER_EMAIL, subject: subject, body: body, replyTo: customerEmail});
    MailApp.sendEmail({to: customerEmail, subject: 'Recebemos sua solicitação | ZEVRON', body:
      'Olá, ' + (data.Nome || 'cliente') + '!\n\nRecebemos sua solicitação de orçamento. A equipe da ZEVRON entrará em contato.\n\nZEVRON | Drone & Technology Solutions'});

    return ContentService.createTextOutput('OK');
  } catch (err) {
    return ContentService.createTextOutput('ERRO: ' + err.message);
  }
}
