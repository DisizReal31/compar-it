import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

const readRequestBody = async (req: IncomingMessage): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
};

const sendWebResponse = async (res: ServerResponse, response: Response): Promise<void> => {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
};

const apiAnalyzeDevPlugin = (): Plugin => ({
  name: "compar-it-api-analyze-dev",
  configureServer(server) {
    const env = loadEnv(server.config.mode, server.config.root, "");
    if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
      process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
    }

    server.middlewares.use(async (req, res, next) => {
      const url = req.url ?? "";
      if (!url.startsWith("/api/analyze")) {
        next();
        return;
      }

      try {
        const module = await server.ssrLoadModule("/api/analyze.ts") as {
          GET?: (request: Request) => Promise<Response> | Response;
          POST?: (request: Request) => Promise<Response> | Response;
        };

        const method = (req.method ?? "GET").toUpperCase();
        const handler = method === "POST" ? module.POST : method === "GET" ? module.GET : undefined;
        if (!handler) {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: "Méthode non autorisée. Utilisez POST." }));
          return;
        }

        const host = req.headers.host ?? "localhost";
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (!value) continue;
          if (Array.isArray(value)) {
            for (const item of value) headers.append(key, item);
          } else {
            headers.set(key, value);
          }
        }

        const bodyBuffer = method === "GET" || method === "HEAD" ? undefined : await readRequestBody(req);
        const request = new Request(`http://${host}${url}`, {
          method,
          headers,
          body: bodyBuffer && bodyBuffer.length > 0 ? new Uint8Array(bodyBuffer) : undefined,
        });

        const response = await handler(request);
        await sendWebResponse(res, response);
      } catch (error) {
        console.error("API locale /api/analyze:", error);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "L'audit n'a pas pu aboutir." }));
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), apiAnalyzeDevPlugin()],
});
