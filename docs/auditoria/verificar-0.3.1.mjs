// Diagnóstico local da auditoria de 16/12/2026. Execute depois de pnpm build.
// Sem rede ou dados reais. As chaves de teste existem apenas na memória deste processo.
import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import { createSplitClient, canonicalizarJcs, conferirFormaDoHeader, calcularSegregacao } from "../../packages/client/dist/index.mjs";
import { buildServer, calcularPadraoCentavos } from "../../packages/mock/dist/index.mjs";

function observar(id, valor) {
  console.log(id, JSON.stringify(valor));
}

function tentar(fn) {
  try { return fn(); } catch (erro) { return erro.name; }
}

// Compara os bytes entregues ao assinador com os bytes entregues ao transporte.
let entrada;
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const client = createSplitClient({
  baseUrl: "https://exemplo.invalid",
  kid: "teste",
  assinar(bytes) {
    entrada = Buffer.from(bytes);
    const signer = createSign("RSA-SHA256");
    signer.update(bytes);
    return signer.sign(privateKey);
  },
  async fetch(req) {
    const payload = entrada.subarray(entrada.indexOf(46) + 1);
    const enviado = Buffer.from(await req.arrayBuffer());
    const [header, , assinatura] = req.headers.get("X-JWS-Signature").split(".");
    const verifier = createVerify("RSA-SHA256");
    verifier.update(header + ".");
    verifier.update(enviado);
    observar("A1 " + req.method, { validaSobreCorpo: verifier.verify(publicKey, Buffer.from(assinatura, "base64url")),
      tamanhoAssinado: payload.length, tamanhoEnviado: enviado.length,
      iguais: payload.equals(enviado), ...(!enviado.length && { hex: payload.toString("hex") }) });
    return new Response(null, { status: 204 });
  },
});
const psp = "12345678";
const outro = "87654321";
const base = "/api/v1/out/boleto/" + psp + "/transacoes/stream/";
const retro = base.replace("/out/", "/retroativo/");
const ts = "2026-12-16T10:00:00-03:00";
const inf = { dtHrMsg: ts, cnpjRaizPspRecDir: psp };
const chave = { index: 1, idDda: "DDA1", numCtrlOrig: "CTRL1" };
const pag = { ...chave, vlPago: 100, vlCbsSegr: 9, vlIbsSegr: 1, cnpjRaizPspPag: outro,
  numPgto: 1, numIdentcBaixa: "1", indPgtoIntegral: "1", cnpjRec: "12345678000199",
  dtHrPgto: ts, dtHrLiq: ts, dtHrRepasse: ts };
const atual = { ...chave, cnpjRaizPspRecDir: psp, vlInf: 100, vlCbsInf: 9, vlIbsInf: 1,
  dtVenc: "2026-12-17", dtHrLimPgto: "2026-12-17T23:59:59-03:00" };
const inicio = { ...atual, dtHrIni: ts, numCodBarras: "8".repeat(44),
  cnpjRec: pag.cnpjRec, cnpjPagOrig: "98765432000188" };
const corpo = (...transacoes) => ({ infRequisicao: { dtHrMsg: ts }, transacoes });
await client.POST("/api/v1/boleto", { body: corpo(inicio) });
await client.GET(base + "start");
await client.DELETE(base + "exemplo");

const app = buildServer({ streamTimeoutMs: 0 });
const chamar = (method, url, payload) => app.inject({ method, url, payload });
const post = (url, payload) => chamar("POST", url, payload);
const get = url => chamar("GET", url);
try {
  const seg = "/api/v1/segregacao";
  const id = "1234567887654321BOL202612161930001";
  const abrir = () => post(seg, { infRequisicao: inf, dadosInfoSeg: {
    idRepasse: id.slice(0, 27) + "001", arrj: "BOL", idInfSegr: id } });
  const lote = cbs => post("/api/v1/boleto/segregacao/" + id + "/lotes", {
    infRequisicao: inf, dadosLoteSeg: { idLote: id + "000001" },
    transacoes: [{ ...pag, vlCbsSegr: cbs }] });
  const fechar = (cbs = 9) => post(seg + "/finalizacao", {
    infRequisicao: inf,
    dadosFinalSeg: { idInfSegr: id, totalTrans: 1, vlTotalCbs: cbs, vlTotalIbs: 1 } });
  const resultado = { abertura: (await abrir()).statusCode, repeticao: (await abrir()).statusCode,
    lote: (await lote(9)).statusCode, correcao: (await lote(8)).statusCode,
    fechamentoOriginal: (await fechar()).statusCode };
  const total = resultado.fechamentoOriginal === 201 ? 9 : 8;
  if (total === 8) resultado.fechamentoCorrigido = (await fechar(total)).statusCode;
  observar("A2", { ...resultado, repeticaoFinal: (await fechar(total)).statusCode,
    loteAposFim: (await lote(9)).statusCode });
  // Outra instância para não misturar esta prova com a atualização do lote anterior.
  const b = buildServer();
  try {
    for (const [i, raiz, prefixo] of [[2, outro, true], [3, psp, false], [4, psp, true]]) {
      const idInfSegr = id.slice(0, -1) + i;
      const enviar = (url, payload) => b.inject({ method: "POST", url, payload });
      const r = await enviar(seg, { infRequisicao: inf, dadosInfoSeg: {
        idRepasse: id.slice(0, 27) + "00" + i, arrj: "BOL", idInfSegr } });
      const l = await enviar("/api/v1/boleto/segregacao/" + idInfSegr + "/lotes", {
        infRequisicao: { ...inf, cnpjRaizPspRecDir: raiz },
        dadosLoteSeg: { idLote: (prefixo ? idInfSegr : id) + "000001" }, transacoes: [pag] });
      const f = await enviar(seg + "/finalizacao", {
        infRequisicao: { ...inf, cnpjRaizPspRecDir: i === 4 ? outro : psp },
        dadosFinalSeg: { idInfSegr, totalTrans: 1, vlTotalCbs: 9, vlTotalIbs: 1 } });
      observar("A3 " + ["PSP lote", "prefixo lote", "PSP final"][i-2], [r.statusCode, l.statusCode, f.statusCode]);
    }
  } finally { await b.close(); }

  const solicitacao = { infRequisicao: { dtHrMsg: ts },
    ocorrencias: [1,2,3].map(index => ({ index, idOcor: "SOL12345678BOL20261216000000" + index,
      arrj: "BOL", idDda: "DDA" + index, vlPago: 100, vlCbsSegr: 9, vlIbsSegr: 1,
      dtHrPgto: "2026-12-15T10:00:00-03:00", dtHrLiq: "2026-12-15T10:00:00-03:00",
      cnpjRaizPspPag: outro, cnpjRaizPspRecDir: psp, cnpjRec: pag.cnpjRec,
      cnpjPagOrig: inicio.cnpjPagOrig, cnpjCpfDest: pag.cnpjRec, codMotOcor: "02", vlCbsEst: 9, vlIbsEst: 1 })) };
  const moc = await post("/api/v1/moc/solicitacao", solicitacao);
  const consulta = "/api/v1/moc/" + psp + "/ocorrencias?nsuInicial=";
  const respostas = (await get(consulta + "1")).json().ocorrencias;
  observar("A4", { registro: moc.statusCode, respostas });
  const { codMotOcor, vlCbsEst, vlIbsEst, ...notificacao } = solicitacao.ocorrencias[0];
  notificacao.idOcor = notificacao.idOcor.replace("SOL", "NOT");
  const aviso = await post("/api/v1/moc/notificacao", {
    infRequisicao: solicitacao.infRequisicao, ocorrencias: [notificacao] });
  observar("A4 notificação", [aviso.statusCode, (await get(consulta + (respostas.length + 1))).statusCode]);

  const publicar = () => app.store.eventos.publicar("boleto", psp, {
    idDda: chave.idDda, numCtrlOrig: chave.numCtrlOrig, cnpjRaizPspRecDir: psp, vlInf: 100,
    codMsg: "RSUP101", vlCbsCorr: 9 });
  const token = (await get(base + "start")).headers.proximotoken;
  publicar();
  const hist = await get(retro + "start?nsuInicial=1&nsuFinal=5");
  observar("A5 retroativo antes de out", hist.statusCode);
  const cruzado = await get(base.replace(psp, outro) + token);
  observar("A5 rota de outro PSP", [cruzado.statusCode, cruzado.body && cruzado.json().transacoes?.[0]?.cnpjRaizPspRecDir]);
  const s = await get(base + "start");
  const url = base + s.headers.proximotoken;
  observar("B7", { delete: (await chamar("DELETE", url)).statusCode, depois: (await get(url)).statusCode,
    inexistente: (await get(base + "inexistente")).statusCode });
  const boleto = "/api/v1/boleto";
  const registrado = await post(boleto, corpo(inicio));
  const erro = await post(boleto, {});
  observar("B1 JWS padrão", [registrado, erro, s].map(r => [r.statusCode, !!r.headers["x-jws-signature"]]));
  const estrito = buildServer({ exigirAssinatura: true });
  try {
    const r = await estrito.inject({ method: "POST", url: boleto, payload: corpo(inicio) });
    observar("B1 JWS estrito em erro de assinatura ausente", [r.statusCode, !!r.headers["x-jws-signature"]]);
  } finally { await estrito.close(); }
  const update = { ...atual, dtHrAtu: ts };
  const misto = await chamar("PATCH", boleto, corpo({ ...update, numCtrlOrig: "OUTRO" }, { ...update, index: 2 }));
  const invalido = await post(boleto, corpo({ ...inicio, txId: "x", cnpjRaizPspRecInd: outro }));
  observar("B2", [misto.json(), invalido.json(), Object.keys(erro.json())]);
  const baixa = await post(boleto + "/baixa-exceto-pagamento", corpo({ ...chave, cnpjRaizPspRecDir: psp, dtHrBaixa: ts }));
  const patch = await chamar("PATCH", boleto, corpo(update));
  observar("B3", { baixa: baixa.statusCode, patch: patch.statusCode,
    estado: app.store.obterTransacao("boleto", chave.numCtrlOrig)?.status,
    patchPixAutomatico: (await chamar("PATCH", "/api/v1/pix-automatico", { infRequisicao: { dtHrMsg: ts } })).statusCode });
  observar("B4", { raizCurta: (await get(base.replace(psp, "X") + "start")).statusCode,
    nsuExponencial: (await get(consulta + "1e0")).statusCode,
    fracaoCentavo: (await post(boleto, corpo({ ...inicio, numCtrlOrig: "CTRL2", vlInf: 10.00001 }))).json() });
  observar("B5", { esparso: tentar(() => canonicalizarJcs([1,,3])), unicode: tentar(() => canonicalizarJcs("\ud800")),
    cabecalhoNulo: tentar(() => conferirFormaDoHeader("bnVsbA..AQ")) });
  const grande = 35184372088832.02;
  observar("B6", { mock: tentar(() => calcularPadraoCentavos({ vlPago: grande, tributoInformado: grande })),
    esperadoMock: 3518437208883202,
    client: tentar(() => calcularSegregacao({ valorPagoCentavos: 2, valorOriginalCentavos: 3,
      informadoCentavos: Number("9007199254740993") })), esperadoExato: String(2n * 9007199254740993n / 3n) });
} finally { await app.close(); }
