# ZEVRON FLIGHT

Plataforma web gratuita de apoio ao planejamento e à segurança operacional de pilotos de drones.

## Estado atual

Versão inicial do dashboard responsivo. Os dados meteorológicos e de clima espacial exibidos são **simulados** e servem somente para demonstrar a interface. Não utilizar para decidir ou autorizar operações reais.

## Estrutura

    zevron-flight/
    ├── index.html
    ├── manifest.webmanifest
    ├── sw.js
    ├── README.md
    └── assets/
        ├── css/styles.css
        ├── js/app.js
        └── icons/icon.svg

## Executar localmente

Como a aplicação utiliza Service Worker e geolocalização, execute-a por um servidor HTTP local. Por exemplo, com Python instalado:

    python -m http.server 8080

Abra http://localhost:8080/zevron-flight/ quando o servidor for iniciado na raiz do repositório, ou sirva diretamente a pasta zevron-flight.

## Funcionalidades implementadas

- Layout responsivo para desktop, tablet e celular.
- Tema claro/escuro com preferência salva localmente.
- Relógio e data localizados em português.
- Solicitação de localização pelo navegador.
- Navegação visual entre módulos.
- Seleção demonstrativa de equipamento.
- Manifesto PWA e cache básico do shell para acesso offline.

## Próximas etapas

1. Validar a interface em diferentes tamanhos de tela.
2. Integrar meteorologia real por coordenadas e previsão horária.
3. Implementar mapa com camadas geográficas e atribuição das fontes.
4. Criar cadastro e perfis técnicos de drones.
5. Implementar API e persistência, avaliando Turso e limites gratuitos.
6. Integrar dados aeronáuticos oficiais e regras de segurança.

## Princípios do projeto

- Gratuito para o operador.
- Sem assinatura, publicidade obrigatória ou recursos premium.
- Preferência por tecnologias abertas e serviços dentro de franquias gratuitas.
- Fontes, licenças, limites e horários de atualização devem ser documentados.
- Dados simulados nunca devem ser confundidos com dados operacionais reais.
