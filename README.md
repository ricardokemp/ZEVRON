# ZEVRON | Drone & Technology Solutions

Site institucional estático publicado pelo GitHub Pages.

## Site
- Página principal: https://ricardokemp.github.io/ZEVRON/
- Repositório: https://github.com/ricardokemp/ZEVRON

## Estrutura
- `index.html`: página principal, apresentação da marca, serviços, segmentos de atuação, portfólio ilustrativo, contato e perguntas frequentes.
- `imagens/`: identidade visual, imagens do equipamento e imagens utilizadas nos cards.
- `privacidade.html`: aviso preliminar de privacidade.
- `robots.txt` e `sitemap.xml`: arquivos básicos para indexação.
- `documentos/`: materiais de apoio comercial, operacional e de implantação.

## Serviços e capacidade operacional

O equipamento informado para a operação inicial é o DJI Lito 1. O catálogo deve permanecer limitado a serviços compatíveis com a configuração real do equipamento e com as condições de cada missão, como fotografia e filmagem aérea, apresentação visual de imóveis, documentação visual externa de telhados e acompanhamento visual de obras.

Não anunciar topografia de precisão, termografia, laudos técnicos, pulverização agrícola ou inspeções técnicas conclusivas sem equipamento, metodologia, qualificação e autorizações específicas.

## Atendimento

O formulário consulta CEP pela API ViaCEP para preencher logradouro, bairro, cidade e UF. O visitante informa o número e o complemento, quando aplicável. As solicitações são recebidas por um Google Apps Script publicado como aplicativo da web. O script envia os dados para kemp.ricardo@gmail.com e uma confirmação para o e-mail informado pelo cliente. O formulário aguarda uma resposta explícita do Apps Script antes de informar que o pedido foi recebido; em caso de falha ou tempo limite, mantém os dados preenchidos para nova tentativa. O WhatsApp (11) 95862-3469 permanece como canal alternativo.

## Antes de divulgar comercialmente

1. Substituir imagens ilustrativas do portfólio por trabalhos próprios autorizados, quando houver.
2. Manter créditos e informações de licença das imagens de terceiros utilizadas no site.
3. Confirmar os equipamentos, acessórios e capacidades efetivamente disponíveis.
4. Verificar requisitos aplicáveis da ANAC, DECEA/SARPAS, ANATEL, regras locais e segurança antes de cada operação.
5. Definir dados fiscais e emissão de documentos com orientação contábil.
6. Atualizar a política de privacidade quando os dados do titular e os processos de atendimento estiverem definidos.
7. Validar a disponibilidade e a registrabilidade da marca ZEVRON no INPI antes de apresentá-la como marca registrada.

## Observação sobre o portfólio

Imagens de bancos ou exemplos devem ser identificadas como ilustrativas. Não apresentar imagens de terceiros como trabalhos executados pela ZEVRON. Obter autorização antes de publicar imagens de clientes, propriedades, pessoas ou instalações.


### Atualizar a implantação do Google Apps Script

Após alterar `google-apps-script/Code.gs`, publique a nova versão do aplicativo da web no Google Apps Script. Abra o projeto correspondente ao endpoint configurado em `index.html`, acesse **Implantar > Gerenciar implantações**, edite a implantação existente, selecione **Nova versão** e clique em **Implantar**. Mantenha o acesso compatível com o formulário público do site. A atualização do GitHub Pages não publica automaticamente o código do Google Apps Script.
