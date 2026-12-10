
import assert from "node:assert/strict";
import { test } from "node:test";

import {
    carregarDados
} from "../src/services/dados.ts";


const URL = "http://localhost:5173/";


test("Carregamento dos dados reais do InvestRN", async () => {

    const inicio = performance.now();

    const dados = await carregarDados(URL);

    assert.equal(dados.municipios.length, 167);
    assert.equal(dados.atividades.length, 1092);

    const populacao = dados.municipios.reduce(
        (total, m) => total + m.populacao,
        0
    );

    let totalEstabelecimentos = 0;
    let combinacoes = 0;

    for (const grupo of Object.values(dados.estabelecimentos)) {

        for (const quantidade of Object.values(grupo)) {
            totalEstabelecimentos += quantidade;
            combinacoes++;
        }

    }

    assert.equal(populacao, 3463737);
    assert.equal(totalEstabelecimentos, 289863);
    assert.equal(combinacoes, 28320);

    const duracao = performance.now() - inicio;

    console.log("Municípios:", dados.municipios.length);
    console.log("Atividades:", dados.atividades.length);
    console.log("População:", populacao);
    console.log("Estabelecimentos:", totalEstabelecimentos);
    console.log("Combinações armazenadas:", combinacoes);
    console.log(`Tempo de carregamento: ${duracao.toFixed(2)} ms`);

});


test("Conferência dos dados de academias", async () => {

    const dados = await carregarDados(URL);

    const academias = dados.estabelecimentos["9313100"];

    assert.ok(academias);

    // Natal
    assert.equal(academias["2408102"], 415);

    // Mossoró
    assert.equal(academias["2408003"], 145);

    // Parnamirim
    assert.equal(academias["2403251"], 132);

    console.log("Dados de academias conferidos.");

});


test("Reutilização dos dados em memória", async () => {

    const primeiraConsulta = await carregarDados(URL);

    const inicio = performance.now();

    const segundaConsulta = await carregarDados(URL);

    const duracao = performance.now() - inicio;

    assert.strictEqual(
        primeiraConsulta,
        segundaConsulta
    );

    console.log(`Tempo de acesso ao cache: ${duracao.toFixed(4)} ms`);

});
