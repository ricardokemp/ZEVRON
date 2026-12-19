# ZEVRON FLIGHT

Aplicação web de apoio ao planejamento de operações com drones, publicada separadamente do site institucional.

## Acesso

Quando o GitHub Pages concluir a publicação, o aplicativo estará disponível em:

https://ricardokemp.github.io/zevron/flight/

## Executar localmente

Sirva esta pasta por HTTP. Com Python:

```bash
python -m http.server 8080
```

Acesse http://localhost:8080/. Também é possível usar a extensão Live Server do Visual Studio Code.

## Funcionalidades atuais

- Dashboard responsivo com tema claro e escuro.
- Localização pelo navegador.
- Consulta de previsão meteorológica Open-Meteo.
- Temperatura, sensação térmica, umidade, vento, rajadas e precipitação.
- Estimativas de vento em diferentes altitudes e previsão horária.
- PWA com manifesto e Service Worker.

## Segurança operacional

Previsões meteorológicas não substituem avaliação pré-voo, regras aeronáuticas, NOTAM, limites do fabricante ou autorizações exigidas. O painel não autoriza operações. O índice Kp ainda não está integrado.

## Serviços externos

A meteorologia utiliza Open-Meteo. Verifique os termos, limites e requisitos de atribuição, especialmente antes de qualquer uso comercial.
