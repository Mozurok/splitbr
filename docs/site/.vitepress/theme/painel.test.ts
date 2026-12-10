import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CHECAGEM_ANTERIOR, ULTIMA_CHECAGEM, cotacoes } from "./painel.js";

const chave = (d: string) => Number(d.split("/").reverse().join(""));

const estado = readFileSync(
  fileURLToPath(new URL("../../estado-regulacao.md", import.meta.url)),
  "utf8",
);

describe("painel de cotações", () => {
  it("usa a mesma data de verificação do estado da regulação", () => {
    expect(estado).toContain(`Última verificação: ${ULTIMA_CHECAGEM}.`);
  });

  it.each(cotacoes.map((c) => [c.ativo, c] as const))("%s bate com o quadro", (_, c) => {
    expect(estado).toContain(c.conferir);
    expect(c.conferir).toContain(c.atual);
    expect(c.conferir).toContain(c.data);
  });

  it("a checagem anterior vem antes da última", () => {
    expect(chave(CHECAGEM_ANTERIOR)).toBeLessThan(chave(ULTIMA_CHECAGEM));
  });

  it("só um artefato gera os pacotes", () => {
    expect(cotacoes.filter((c) => c.geraOsPacotes)).toHaveLength(1);
  });
});
