import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { GatewayError } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { extrairRelatorioHedge } from "@/lib/hedge-extracao.server";

const BUCKET = "relatorios-hedge";
const LIMITE = 20 * 1024 * 1024;

function criarSupabase(token: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend não configurado");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("apikey", key);
      headers.set("Authorization", `Bearer ${token}`);
      return fetch(input, { ...init, headers });
    } },
  });
}

function mensagemErro(erro: unknown) {
  if (erro instanceof GatewayError) {
    console.error("Leitura do relatório de hedge falhou", erro.toJSON());
    if (erro.code === "payment_required") return "Os créditos de IA do projeto acabaram. Adicione créditos e tente novamente.";
    if (erro.code === "rate_limited") return "Há muitas leituras em andamento. Aguarde alguns instantes e tente novamente.";
    return "A IA não conseguiu ler o relatório agora. Tente novamente em alguns minutos.";
  }
  console.error("Leitura do relatório de hedge falhou", erro);
  return "Não foi possível ler o relatório. Confira se o arquivo é o PDF do Relatório Mensal de Hedge.";
}

// Devolve linhas JSON: {"t":"p","n":<caracteres lidos>} durante a leitura e, no fim, {"t":"ok","dados":...} ou {"t":"erro","msg":...}.
export const Route = createFileRoute("/api/hedge-extrair")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
        if (!token || token.split(".").length !== 3) return new Response("Não autorizado", { status: 401 });

        const body = (await request.json().catch(() => null)) as { path?: unknown; nome?: unknown } | null;
        const path = typeof body?.path === "string" ? body.path : "";
        const nome = typeof body?.nome === "string" ? body.nome.slice(0, 200) : "relatorio.pdf";
        if (!/^[\w-]+\.pdf$/.test(path)) return new Response("Arquivo inválido", { status: 400 });

        const supabase = criarSupabase(token);
        const { data: claims, error: claimsError } = await supabase.auth.getClaims(token);
        if (claimsError || !claims?.claims?.sub) return new Response("Não autorizado", { status: 401 });
        const { data: aprovado } = await supabase.rpc("cadastro_aprovado");
        if (!aprovado) return new Response("Cadastro não aprovado", { status: 403 });

        const { data: arquivo, error: erroArquivo } = await supabase.storage.from(BUCKET).download(path);
        if (erroArquivo || !arquivo) return new Response("Arquivo não encontrado", { status: 404 });
        if (arquivo.size > LIMITE) return new Response("Arquivo maior que 20 MB", { status: 413 });
        const base64 = Buffer.from(await arquivo.arrayBuffer()).toString("base64");

        const encoder = new TextEncoder();
        let pulso: ReturnType<typeof setInterval> | undefined;
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            let lidos = 0;
            let aberto = true;
            const enviar = (linha: unknown) => { if (aberto) { try { controller.enqueue(encoder.encode(`${JSON.stringify(linha)}\n`)); } catch { aberto = false; } } };
            // A leitura passa minutos sem texto novo; o pulso mantém a conexão aberta.
            pulso = setInterval(() => enviar({ t: "p", n: lidos }), 8000);
            enviar({ t: "p", n: 0 });
            try {
              const dados = await extrairRelatorioHedge(base64, nome, n => { lidos = n; });
              enviar({ t: "ok", dados });
            } catch (erro) {
              enviar({ t: "erro", msg: mensagemErro(erro) });
            } finally {
              clearInterval(pulso);
              if (aberto) controller.close();
            }
          },
          cancel() { clearInterval(pulso); },
        });
        return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
      },
    },
  },
});
