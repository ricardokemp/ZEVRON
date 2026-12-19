# ZEVRON FLIGHT

Plataforma web gratuita de apoio ao planejamento e à avaliação meteorológica de operações com drones.

## Aplicação publicada

https://ricardokemp.github.io/zevron/

## Executar localmente

Sirva os arquivos por HTTP. Com Python:

```bash
python -m http.server 8080
```

Abra http://localhost:8080/.

## Recursos disponíveis

- Planejador de missão em grade com estimativa de área, linhas, percurso, duração, fotos e margem de bateria.
- Salvamento local de até 20 planejamentos e exportação em JSON.

- Dashboard responsivo para celular, tablet e computador.
- Tema claro e escuro.
- Localização pelo navegador.
- Dados meteorológicos da Open-Meteo: temperatura, sensação térmica, umidade, vento, rajadas e precipitação.
- Estimativas de vento em diferentes altitudes e previsão horária.
- PWA com manifesto e Service Worker.

## Limitações e segurança operacional

A previsão meteorológica é uma informação auxiliar. Ela não substitui a avaliação do local, consulta a informações aeronáuticas oficiais, NOTAM, regras aplicáveis, limites do fabricante ou autorizações necessárias. O painel não autoriza operações de voo.

O diagnóstico operacional e o índice geomagnético Kp ainda não estão integrados.

## Dependências externas

A consulta meteorológica utiliza a API Open-Meteo. Verifique os termos de uso, limites e requisitos de atribuição, especialmente antes de uso comercial.
