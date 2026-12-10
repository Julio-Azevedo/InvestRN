
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    carregarDados,
} from "../src/services/dados.ts";

import {
    gerarRanking,
} from "../src/decision/motorDecisao.ts";

import {
    ORDEM_CRITERIOS,
} from "../src/decision/normalizacao.ts";


const URL = "http://localhost:5173/";
const CNAE = "9313100";


// Criar uma matriz AHP com um critério prioritário
function criarMatriz(criterioPrioritario) {

    const n = ORDEM_CRITERIOS.length;

    const matriz = Array.from(
        { length: n },
        () => Array(n).fill(1)
    );

    const indice = ORDEM_CRITERIOS.indexOf(
        criterioPrioritario
    );

    for (let j = 0; j < n; j++) {

        if (j !== indice) {
            matriz[indice][j] = 3;
            matriz[j][indice] = 1 / 3;
        }
    }

    return matriz;
}


// Conferir nomes e pontuações do ranking
function conferirRanking(ranking, esperado) {

    assert.equal(ranking.length, 167);

    esperado.forEach(([municipio, iae], i) => {

        assert.equal(ranking[i].municipio, municipio);

        assert.ok(
            Math.abs(ranking[i].iae - iae) < 0.0001,
            `Pontuação divergente: ${municipio}`
        );

        assert.equal(ranking[i].posicao, i + 1);
    });

    assert.ok(
        ranking.every(m =>
            Number.isFinite(m.iae) &&
            m.iae >= 0 &&
            m.iae <= 100 + 1e-9
        )
    );

    console.table(
        ranking.slice(0, 10).map(m => ({
            posicao: m.posicao,
            municipio: m.municipio,
            iae: m.iae.toFixed(4),
        }))
    );
}


// Teste 1: cenário equilibrado
test("Reproduzir ranking equilibrado do Python", async () => {

    const dados = await carregarDados(URL);

    const resultado = gerarRanking(dados, CNAE);

    conferirRanking(resultado.ranking, [
        ["Parnamirim", 74.3083],
        ["Natal", 69.3085],
        ["Extremoz", 65.5604],
        ["São Gonçalo do Amarante", 60.7984],
        ["Macaíba", 54.7134],
        ["Mossoró", 54.6553],
        ["São José de Mipibu", 51.9944],
        ["Caicó", 51.9931],
        ["Tibau do Sul", 51.5508],
        ["Pau dos Ferros", 51.0719],
    ]);

    assert.ok(resultado.cr < 1e-9);

});


// Teste 2: prioridade na renda
test("Reproduzir cenário de prioridade na renda", async () => {

    const dados = await carregarDados(URL);

    const matriz = criarMatriz(
        "renda_mediana_per_capita"
    );

    const resultado = gerarRanking(dados, CNAE, matriz);

    conferirRanking(resultado.ranking, [
        ["Parnamirim", 80.7312],
        ["Natal", 70.9680],
        ["Caicó", 57.0392],
        ["São Gonçalo do Amarante", 56.7098],
        ["Extremoz", 56.6703],
    ]);

    assert.ok(
        Math.abs(
            resultado.pesos.renda_mediana_per_capita - 0.375
        ) < 1e-9
    );

});


// Teste 3: prioridade na concorrência
test("Reproduzir cenário de prioridade na concorrência", async () => {

    const dados = await carregarDados(URL);

    const matriz = criarMatriz(
        "densidade_competitiva_projetada"
    );

    const resultado = gerarRanking(dados, CNAE, matriz);

    conferirRanking(resultado.ranking, [
        ["Parnamirim", 72.7542],
        ["Extremoz", 70.7532],
        ["Natal", 68.0988],
        ["São Gonçalo do Amarante", 64.9912],
        ["Macaíba", 63.1586],
    ]);

});


// Teste 4: municípios sem concorrentes
test("Calcular corretamente a DCP sem concorrentes", async () => {

    const dados = await carregarDados(URL);

    const resultado = gerarRanking(dados, CNAE);

    const semConcorrentes = resultado.ranking.filter(
        m => m.estabelecimentos_ativos === 0
    );

    assert.ok(semConcorrentes.length > 0);

    semConcorrentes.forEach(m => {

        assert.ok(
            Math.abs(
                m.densidade_competitiva_projetada -
                10000 / m.populacao
            ) < 1e-9
        );

    });

});


// Teste 5: rejeitar atividade inexistente
test("Rejeitar CNAE inválido", async () => {

    const dados = await carregarDados(URL);

    assert.throws(() =>
        gerarRanking(dados, "0000000")
    );

});
