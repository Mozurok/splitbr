// Vetores da RFC 8785. O objeto de propriedades e a bateria de numeros vem do
// texto da propria RFC, e existem aqui porque um erro de canonicalizacao nao
// aparece como bug: aparece como assinatura recusada pela plataforma, sem
// nenhuma pista de qual campo causou.
import { describe, expect, it } from "vitest";
import { ErroDeCanonicalizacao, canonicalizarJcs, canonicalizarJcsBytes } from "../src/jcs.js";

// U+0080 e U+007F entram por fromCharCode em vez de literal no arquivo: com o
// byte cru aqui, o git classifica o arquivo como binario e o diff de um teste
// deixa de ser revisavel em PR. Os code points exercitados sao os mesmos.
const CONTROLE_80 = String.fromCharCode(0x80);
const CONTROLE_7F = String.fromCharCode(0x7f);

describe("ordenacao de propriedades (RFC 8785, 3.2.3)", () => {
  it("ordena por unidade de codigo UTF-16, o vetor completo da RFC", () => {
    const entrada = {
      "€": "Euro Sign",
      "\r": "Carriage Return",
      "\n": "Newline",
      "1": "One",
      [CONTROLE_80]: "Control" + CONTROLE_7F,
      "\u{1f602}": "Smiley",
      "ö": "Latin Small Letter O With Diaeresis",
      "דּ": "Hebrew Letter Dalet With Dagesh",
      "</script>": "Browser Challenge",
    };

    // O detalhe que separa uma implementacao certa de uma quase certa: o emoji
    // U+1F602 e um par substituto, e sua primeira unidade de codigo (\ud83d)
    // vem ANTES de דּ, embora o PONTO de codigo 0x1F602 seja maior que
    // 0xFB33. Ordenar por ponto de codigo inverteria estes dois.
    expect(canonicalizarJcs(entrada)).toBe(
      '{"\\n":"Newline","\\r":"Carriage Return","1":"One","</script>":"Browser Challenge",' +
        // U+0080 e U+007F NAO sao escapados: a RFC 8259 manda escapar so
        // U+0000 a U+001F, entao eles saem como UTF-8 cru. Um teste que
        // esperasse a forma escapada aqui estaria errado, nao o codigo.
        `"${CONTROLE_80}":"Control${CONTROLE_7F}","ö":"Latin Small Letter O With Diaeresis","€":"Euro Sign",` +
        '"\u{1f602}":"Smiley","דּ":"Hebrew Letter Dalet With Dagesh"}',
    );
  });

  it("ordena chaves aninhadas tambem", () => {
    expect(canonicalizarJcs({ b: { d: 1, c: 2 }, a: 3 })).toBe('{"a":3,"b":{"c":2,"d":1}}');
  });

  it("preserva a ordem dos arrays, que e conteudo e nao apresentacao", () => {
    expect(canonicalizarJcs({ x: [3, 1, 2] })).toBe('{"x":[3,1,2]}');
  });
});

describe("numeros (RFC 8785, 3.2.2)", () => {
  it.each([
    [0, "0"],
    [-0, "0"],
    [1, "1"],
    [-1, "-1"],
    [0.1, "0.1"],
    [1e30, "1e+30"],
    [1e-30, "1e-30"],
    [1.5, "1.5"],
    [1e21, "1e+21"],
    [1e20, "100000000000000000000"],
    [Number.MAX_SAFE_INTEGER, "9007199254740991"],
  ])("serializa %p como %s", (entrada, esperado) => {
    expect(canonicalizarJcs(entrada)).toBe(esperado);
  });

  it("recusa nao finitos em vez de inventar uma representacao", () => {
    for (const ruim of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(() => canonicalizarJcs({ v: ruim })).toThrow(ErroDeCanonicalizacao);
    }
  });

  it("o erro nomeia o caminho do campo culpado", () => {
    expect(() => canonicalizarJcs({ a: { b: [1, Number.NaN] } })).toThrow(/\$\.a\.b\[1\]/);
  });
});

describe("valores e tipos", () => {
  it("cobre os primitivos", () => {
    expect(canonicalizarJcs(null)).toBe("null");
    expect(canonicalizarJcs(true)).toBe("true");
    expect(canonicalizarJcs(false)).toBe("false");
    expect(canonicalizarJcs("")).toBe('""');
  });

  it("escapa controles e aspas como o JSON manda", () => {
    expect(canonicalizarJcs('a"b\\c')).toBe('"a\\"b\\\\c"');
    expect(canonicalizarJcs(String.fromCharCode(0))).toBe('"\\u0000"');
    expect(canonicalizarJcs("\t\n")).toBe('"\\t\\n"');
  });

  it("undefined e ausencia de campo, nao valor", () => {
    expect(canonicalizarJcs({ a: 1, b: undefined })).toBe('{"a":1}');
  });

  it("buraco de array vira null, como no JSON", () => {
    expect(canonicalizarJcs([1, undefined, 3])).toBe("[1,null,3]");
  });

  it("recusa o que nao tem forma JSON", () => {
    expect(() => canonicalizarJcs(() => 1)).toThrow(ErroDeCanonicalizacao);
    expect(() => canonicalizarJcs(Symbol("x"))).toThrow(ErroDeCanonicalizacao);
    expect(() => canonicalizarJcs(1n)).toThrow(ErroDeCanonicalizacao);
  });
});

describe("canonicalizarJcsBytes", () => {
  it("devolve UTF-8, que e o que entra na assinatura", () => {
    const bytes = canonicalizarJcsBytes({ "€": 1 });
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(new TextDecoder().decode(bytes)).toBe('{"€":1}');
    // O euro ocupa 3 bytes em UTF-8: prova que nao houve reencode para latin1.
    expect(bytes.length).toBe('{"":1}'.length + 3);
  });

  it("dois objetos iguais com ordem de chaves diferente dao os mesmos bytes", () => {
    const a = canonicalizarJcsBytes({ vlPago: 10.02, arrj: "BOL" });
    const b = canonicalizarJcsBytes({ arrj: "BOL", vlPago: 10.02 });
    expect(new TextDecoder().decode(a)).toBe(new TextDecoder().decode(b));
  });
});

describe("um corpo real do contrato", () => {
  it("canonicaliza o exemplo boleto-sol do MOC", () => {
    const corpo = {
      infRequisicao: { dtHrMsg: "2026-03-22T12:00:00-03:00" },
      ocorrencias: [{ index: 1, arrj: "BOL", vlPago: 10.02, codMotOcor: "02", vlCbsEst: 5.01 }],
    };
    expect(canonicalizarJcs(corpo)).toBe(
      '{"infRequisicao":{"dtHrMsg":"2026-03-22T12:00:00-03:00"},' +
        '"ocorrencias":[{"arrj":"BOL","codMotOcor":"02","index":1,"vlCbsEst":5.01,"vlPago":10.02}]}',
    );
  });
});

it("normaliza lacunas e rejeita substitutos isolados em nomes e valores", () => {
  expect(canonicalizarJcs([1, , 3])).toBe("[1,null,3]");
  expect(canonicalizarJcs("💳")).toBe('"💳"');
  expect(() => canonicalizarJcs("\ud800")).toThrow(ErroDeCanonicalizacao);
  expect(() => canonicalizarJcs({ ["\udfff"]: 1 })).toThrow(ErroDeCanonicalizacao);
});
