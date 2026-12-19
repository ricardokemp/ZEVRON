# ZEVRON FLIGHT

Plataforma web responsiva de apoio ao planejamento e à segurança operacional de pilotos de drones.

## Estado atual

O dashboard consulta dados meteorológicos da API Open-Meteo por coordenadas geográficas. A localização inicial é aproximada, em Guarulhos, SP. O operador pode solicitar a localização do dispositivo pelo navegador.

As informações meteorológicas são previsões de modelos e podem divergir das condições observadas no local. Não substituem avaliação pré-voo, regras aeronáuticas, NOTAM, limites do fabricante ou autorizações exigidas. O painel não autoriza operações.

O índice geomagnético Kp ainda não está integrado e aparece como indisponível.

## Estrutura

```text
.
├── index.html
├── manifest.webmanifest
├── sw.js
├── README.md
└── assets/
    ├── css/
    │   └── styles.css
    ├── js/
    │   └── app.js
    └── icons/
        └── icon.svg
```

## Executar localmente

A aplicação usa geolocalização e Service Worker. Execute por um servidor HTTP local, não abrindo o HTML diretamente como arquivo.

Com Python instalado, dentro desta pasta:

```bash
python -m http.server 8080
```

Depois acesse http://localhost:8080/.

Também é possível usar a extensão Live Server do Visual Studio Code.

## Funcionalidades disponíveis

- Dashboard responsivo para desktop, tablet e celular.
- Tema claro e escuro, com preferência salva no navegador.
- Relógio e data em português do Brasil.
- Localização inicial aproximada e solicitação de geolocalização do navegador.
- Consulta de temperatura, sensação térmica, umidade, vento, rajadas e precipitação.
- Estimativa de vento em diferentes altitudes e previsão horária.
- Atualização meteorológica automática a cada 15 minutos.
- PWA com manifesto e cache básico para os arquivos da aplicação.
- Avisos explícitos sobre limites das previsões e segurança operacional.

## Fontes e limitações

- Meteorologia: [Open-Meteo](https://open-meteo.com/). Consulte os termos de uso e atribuição antes de qualquer uso comercial ou aumento de escala.
- A disponibilidade da API depende do serviço externo e de seus limites vigentes.
- Não há backend, conta de usuário ou sincronização em nuvem nesta versão.
- Módulos de mapa operacional, frota, planejamento e diário de voo ainda serão desenvolvidos.
- O índice Kp e fontes aeronáuticas oficiais ainda não foram integrados.

## Princípios do projeto

- Gratuito para o operador, sem planos ou recursos premium obrigatórios.
- Preferência por tecnologias abertas e serviços com franquias gratuitas documentadas.
- Não apresentar dados simulados como informações operacionais reais.
- Documentar fontes, licenças, limites e frequência de atualização.
