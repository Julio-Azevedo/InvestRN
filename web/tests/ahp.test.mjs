
import assert from "node:assert/strict";
import { test } from "node:test";

import { calcularAHP } from "../src/decision/ahp.ts";

function aproximadamente(a, b, tolerancia = 0.000001) {
    return Math.abs(a - b) < tolerancia;
}

// Teste 1: seis critérios igualmente importantes
test("Critérios com igual importância", () => {

    const matriz = Array.from(
        { length: 6 },
        () => Array(6).fill(1)
    );

    const resultado = calcularAHP(matriz);

    console.log("Pesos:", resultado.pesos);
    console.log("CR:", resultado.cr);

    assert.ok(
        resultado.pesos.every(
            peso => aproximadamente(peso, 1 / 6)
        )
    );

    assert.ok(aproximadamente(resultado.cr, 0));
    assert.equal(resultado.consistente, true);
});

// Teste 2: reproduzir o resultado do Python
test("Comparação com os resultados do Python", () => {

    const matriz = [
        [1, 5, 1 / 3],
        [1 / 5, 1, 1 / 7],
        [3, 7, 1]
    ];

    const resultado = calcularAHP(matriz);

    const esperados = [
        0.282839,
        0.073772,
        0.643389
    ];

    console.log("Pesos:", resultado.pesos);
    console.log("CR:", resultado.cr);

    resultado.pesos.forEach((peso, i) => {
        assert.ok(
            aproximadamente(peso, esperados[i])
        );
    });

    assert.ok(
        aproximadamente(resultado.cr, 0.056476)
    );

    assert.equal(resultado.consistente, true);
});

// Teste 3: identificar julgamentos inconsistentes
test("Identificação de matriz inconsistente", () => {

    const matriz = [
        [1, 9, 1 / 9],
        [1 / 9, 1, 9],
        [9, 1 / 9, 1]
    ];

    const resultado = calcularAHP(matriz);

    console.log("CR:", resultado.cr);

    assert.ok(resultado.cr > 0.10);
    assert.equal(resultado.consistente, false);
});

// Teste 4: rejeitar matriz não recíproca
test("Rejeição de matriz inválida", () => {

    assert.throws(() => {
        calcularAHP([
            [1, 5],
            [3, 1]
        ]);
    });

});
