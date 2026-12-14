# Unidades e constantes

`calc.unidades/units.converter/convert(valor,origem,destino)` recebe unidade textual registrada e valor exato; não interpreta automaticamente qualquer expressão de unidade. Dimensões incompatíveis e unidades desconhecidas geram002.

| Dimensão | Unidades registradas |
|---|---|
| Comprimento | m,km,cm,mm,in,ft |
| Área | m2,km2,cm2,ha |
| Volume | m3,L,mL |
| Massa | kg,g,mg,lb |
| Tempo | s,ms,min,h,day |
| Temperatura | K,C,F |
| Velocidade | m/s,km/h |
| Aceleração | m/s2,ft/s2 |
| Pressão | Pa,kPa,bar,atm |
| Energia | J,kJ,Wh,kWh |
| Potência | W,kW,MW |
| Ângulos | rad,deg,turn |
| Frequência | Hz,kHz,MHz |

Fatores racionais são exatos; temperaturas são afins e rejeitam valores abaixo do zero absoluto. deg↔turn é racional exato; rad↔deg/turn usa PI em binary64 e retorna CalcNumber exact=false. Um fator físico racional não elimina a limitação de bits da entrada/resultado.

`calc.constante/constantInfo(nome)` retorna value,unit,exact,precision,source. PI,E,PHI são aproximados em binary64. `c=299792458 m/s`, `h=6.62607015e-34 J s`, `e=1.602176634e-19 C` são racionais exatos definidos pelo SI2019. E maiúsculo é Euler; e minúsculo é carga elementar nesta API (na gramática de expressões, e continua Euler por compatibilidade).

Fonte primária: [BIPM — constantes definidoras do SI](https://www.bipm.org/en/measurement-units/). Constantes medidas com incerteza e revisões CODATA não foram adicionadas como valores fixos. Não há acesso de rede no cálculo ou atualização automática silenciosa de constantes.
