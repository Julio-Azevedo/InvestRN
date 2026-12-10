
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    normalizarIndicadores,
    ORDEM_CRITERIOS
} from "../src/decision/normalizacao.ts";


// Mesmos dados hipotéticos do teste em Python
const base = [
    [1000, 10, 500, -2, 1, -10],
    [10000, 100, 750, 0, 3, 0],
    [100000, 1000, 1000, 2, 5, 10],
].map(linha => Object.fromEntries(
    ORDEM_CRITERIOS.map(
        (criterio, i) => [criterio, linha[i]]
    )
));


// Teste 1: reproduzir os resultados do Python
test("Reproduzir a normalização do Python", () => {

    const notas = normalizarIndicadores(base);

    const esperado = [
        [0, 0, 0, 0, 1, 0],
        [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
        [1, 1, 1, 1, 0, 1],
    ];

    notas.forEach((linha, i) => {

        ORDEM_CRITERIOS.forEach((criterio, j) => {

            assert.ok(
                Math.abs(
                    linha[criterio] - esperado[i][j]
                ) < 1e-9
            );

        });

    });

});


// Teste 2: critério sem variação
test("Critério sem variação recebe nota 0,5", () => {

    const dados = base.map(m => ({
        ...m,
        renda_mediana_per_capita: 500
    }));

    const notas = normalizarIndicadores(dados);

    assert.ok(
        notas.every(
            m => m.renda_mediana_per_capita === 0.5
        )
    );

});


// Teste 3: indicadores inválidos
test("Rejeitar indicadores inválidos", () => {

    assert.throws(() =>
        normalizarIndicadores([
            { ...base[0], populacao: 0 }
        ])
    );

    assert.throws(() =>
        normalizarIndicadores([
            { ...base[0], renda_mediana_per_capita: NaN }
        ])
    );

});


// Teste 4: base vazia
test("Rejeitar base vazia", () => {

    assert.throws(() =>
        normalizarIndicadores([])
    );

});
