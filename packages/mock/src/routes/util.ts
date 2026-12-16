import type { FastifyReply, FastifyRequest } from "fastify";
import type { OperacaoCompilada, RegistroSpec } from "../spec/load.js";
import { sendProblem } from "../plugins/problem.js";
import {
  errosParaProblem,
  validarContraMatriz,
  type Arranjo,
  type ErroMatriz,
  type Matriz,
} from "../domain/matrices.js";

export interface ErroItem {
  index: number;
  field: string;
  message: string;
}

/** Envelope de sucesso PPResponseOk do contrato oficial (201). */
export function responderEnvelope(
  reply: FastifyReply,
  resourceId: string,
  numValidos: number,
  erros: ErroItem[],
): FastifyReply {
  return reply.status(201).send({
    title: "Sucesso",
    status: 201,
    detail: "Solicitacao processada com sucesso",
    numValidos,
    numErros: new Set(erros.map(e => e.index)).size,
    errors: erros.map(e => ({ ...e, index: e.index + 1 })),
    resourceId,
  });
}

export function acharOperacao(
  registro: RegistroSpec,
  method: string,
  path: string,
): OperacaoCompilada {
  const op = registro.operacoes.find(o => o.method === method && o.path === path);
  if (!op?.validarBody) throw new Error(`Sem schema de entrada: ${method} ${path}`);
  return op;
}

/**
 * Validacao de entrada compartilhada: schema Ajv do contrato (D-2) e depois a
 * matriz do arranjo. Erros de topo respondem 400; erros por item viram
 * errors[] do envelope 201 (shape PPResponseOk). Retorna null quando a
 * resposta ja foi enviada.
 */
export function validarEntrada(
  request: FastifyRequest,
  reply: FastifyReply,
  op: OperacaoCompilada,
  // Matriz e arranjo sao opcionais porque nem toda rota tem matriz M/O/N-E: as
  // do MOC (3.9) ja tem a regra por arranjo codificada no proprio spec, via
  // oneOf com discriminator, required por arranjo e additionalProperties:false.
  // Criar matriz para elas duplicaria a fonte da verdade que o Ajv ja aplica.
  matriz?: Matriz,
  arranjo?: Arranjo,
): { body: Record<string, unknown>; errosItem: ErroMatriz[] } | null {
  const body = (request.body ?? {}) as Record<string, unknown>;

  if (op.validarBody && !op.validarBody(body)) {
    const primeiro = op.validarBody.errors?.[0];
    sendProblem(reply, {
      status: 400,
      title: "Corpo em desacordo com o contrato oficial",
      detail: `${primeiro?.instancePath ?? ""} ${primeiro?.message ?? "schema invalido"}`.trim(),
      extensions: {
        errors: (op.validarBody.errors ?? []).map(e => {
          const item = /^\/(transacoes|ocorrencias)\/(\d+)/.exec(e.instancePath);
          const field = e.params["missingProperty"] ?? e.params["additionalProperty"]
            ?? e.instancePath.split("/").pop();
          return {
            ...(item && !op.path.includes("/segregacao") ? { index: Number(item[2]) + 1 } : {}),
            field: field || "body",
            message: e.message ?? "schema invalido",
          };
        }),
      },
    });
    return null;
  }

  if (matriz === undefined || arranjo === undefined) return { body, errosItem: [] };

  const erros = validarContraMatriz(matriz, arranjo, body);
  const errosTopo = erros.filter((e) => e.indice === undefined);
  if (errosTopo.length > 0) {
    sendProblem(reply, errosParaProblem(matriz, arranjo, errosTopo));
    return null;
  }
  return { body, errosItem: erros.filter((e) => e.indice !== undefined) };
}

export function matrizErroParaItem(e: ErroMatriz): ErroItem {
  return {
    index: e.indice ?? -1,
    field: e.campo,
    message:
      e.motivo === "mandatorio-ausente"
        ? "campo mandatorio ausente para o arranjo"
        : "campo nao existe para o arranjo",
  };
}

export function lerNsu(valor: unknown): bigint | undefined {
  if (typeof valor !== "string" || !/^\d{1,19}$/.test(valor)) return undefined;
  const nsu = BigInt(valor);
  return nsu > 0n ? nsu : undefined;
}
