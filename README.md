# Geração solar e eólica no Nordeste

[Abrir o painel de 2025](https://codetrius.github.io/energia-geracao-solar-eolica/)

Em cada um dos 12 meses, a geração eólica média às 20h superou a das 16h. No mesmo intervalo, a média solar caiu. Nos dados diários, as duas condições ocorreram juntas em **350 de 358 dias avaliáveis**. Janeiro teve 18 ocorrências em 24 dias avaliados. De março a outubro, elas ocorreram em todos os dias avaliados. A comparação entre os dois horários não implica variação contínua nas quatro horas nem mede a cobertura da demanda.

## Dados e recorte

Usamos as 12 partições de 2025 da base [Geração por Usina em Base Horária, ONS](https://dados.ons.org.br/dataset/geracao-usina-2). Selecionamos os registros dos nove estados do Nordeste, na modalidade “Conjunto de Usinas”, com combustível “Eólica” ou “Fotovoltaica”. A seleção geográfica usa a UF. O estudo representa esse conjunto de registros; ficam fora usinas individuais, grupos de pequenas usinas e micro e minigeração distribuída.

## Cálculo e cobertura

Somamos a geração dos conjuntos por hora e fonte, em MW médios, usando os horários do campo original do ONS. Descartamos a hora quando falta uma das duas fontes ou há valor nulo de geração em algum registro selecionado. A cobertura indica horas com registros válidos para as duas fontes; não é um indicador de disponibilidade de cada usina.

A curva calcula, dentro do mês, a média dos totais válidos de cada hora do dia. A tabela compara 20h com 16h na mesma data, com desigualdades estritas. Das 8.760 horas do ano, 8.582 entraram nas curvas. Janeiro teve 168 horas sem dados válidos no recorte e março teve dez. Faltas não são substituídas por zero.

## Reproduzir

Com Python 3.12, execute na raiz do repositório:

~~~sh
python -m pip install -r requirements.txt
python preparar.py cache-ons
python -m http.server 8000 --directory docs
~~~

Abra http://localhost:8000. O script baixa as partições que faltam na pasta de cache. O arquivo docs/dados.json registra a URL e o SHA-256 de cada partição, as curvas e as diferenças diárias. Os arquivos do ONS podem receber revisões.
