import express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import apiKeyServices from "../services/apiKey.services";
import { buildMcpServer } from "./server";

const router = express.Router();

// Stateless: each request gets its own server, so restarts and sleeping hosts lose nothing
router.post("/", async (req, res, next) => {
  try {
    const key = await apiKeyServices.verifyKey(req.headers.authorization);
    if (!key) {
      res.status(401).set("WWW-Authenticate", "Bearer").json({ success: false, message: "A valid access key is required" });
      return;
    }
    const server = buildMcpServer(key.name);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    next(error);
  }
});

router.all("/", (_req, res) => {
  res.status(405).set("Allow", "POST").end();
});

export default router;
