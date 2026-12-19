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

- Planejamento de missão com desenho de polígono em mapa, estimativa geométrica, bateria, fotos e exportação JSON.
- Comparação de janelas meteorológicas contínuas de 30, 60 ou 90 minutos.
- Inteligência de espaço aéreo com acesso ao DASA, SARPAS e AISWEB, localização de referência e checklist local.
- Meteorologia avançada com perfil de vento em 10, 80 e 120 m, rajadas, direção, precipitação, visibilidade, nebulosidade, UV e registro local de retratos meteorológicos por missão.
- Análise de proximidade com consulta cartográfica colaborativa do OpenStreetMap para aeródromos/helipontos, linhas elétricas e hospitais, com distância aproximada e raio configurável.
- Cadastro local de frota e diário de voo, com exportação CSV.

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


O módulo de espaço aéreo não consome diretamente camadas aeronáuticas nem NOTAM. A análise oficial deve ser realizada no DASA, AISWEB e SARPAS. O checklist é apenas um registro local das verificações feitas pelo operador.


## Meteorologia avançada e proximidade

A meteorologia avançada amplia as variáveis solicitadas à Open-Meteo e permite registrar snapshots locais associados a uma identificação de missão. O registro captura somente a previsão disponível no momento em que o operador o salva, sem reconstruir condições passadas. Limites técnicos de aeronaves podem ser cadastrados na frota somente quando houver referência documental do fabricante.

A análise de proximidade consulta objetos mapeados no OpenStreetMap por meio do serviço público Overpass API. A cobertura depende das contribuições cartográficas e pode estar incompleta, desatualizada ou sujeita a indisponibilidade e limites de uso. Distâncias são aproximadas até a coordenada representativa do objeto. Proximidade não determina, por si só, proibição ou autorização de voo.

O mapa de fundo utiliza tiles do OpenStreetMap, sujeitos à política de uso do serviço. A aplicação não promete disponibilidade ilimitada nem funcionamento cartográfico offline.


### Resiliência da consulta de proximidade

A consulta tenta instâncias públicas alternativas do Overpass API em sequência. Resultados recentes são armazenados localmente por coordenada e raio. Também é possível importar uma GeoJSON FeatureCollection (até 20 MB e 100 mil feições) contendo propriedades OpenStreetMap compatíveis: `aeroway` com `aerodrome`, `heliport` ou `helipad`, `power=line` e `amenity=hospital`. Os elementos compatíveis são armazenados no IndexedDB do navegador e podem ser pesquisados sem conexão com o Overpass, usando o botão de consulta exclusivamente local. A pesquisa online combina resultados locais e online, reduzindo duplicações próximas. Se as fontes online falharem, a aplicação usa o cache online de até sete dias e/ou a base GeoJSON importada, identificando claramente a origem e possível desatualização. Arquivos GeoJSON devem usar coordenadas WGS84 em longitude/latitude. Para linhas e polígonos, a distância usa um ponto representativo calculado a partir dos vértices, não a distância exata até a geometria. A consulta local não valida restrições aeronáuticas e não substitui fontes oficiais. A disponibilidade online continua sujeita aos limites e às políticas dos serviços públicos.
