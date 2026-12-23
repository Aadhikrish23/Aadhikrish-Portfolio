import express, { type Request, type Response, type NextFunction } from "express";
import authMiddleware from "../middlewares/auth.middleware";
import apiKeyServices from "../services/apiKey.services";
import changeServices from "../services/change.services";

// Admin panel only: manage assistant keys and review or undo what they changed
const router = express.Router();
router.use(authMiddleware);

const send = (run: (req: Request) => Promise<unknown>) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await run(req) });
  } catch (error) {
    next(error);
  }
};

router.get("/keys", send(() => apiKeyServices.listKeys()));
router.post("/keys", send((req) => apiKeyServices.createKey(String(req.body?.name ?? ""))));
router.delete("/keys/:id", send((req) => apiKeyServices.revokeKey(String(req.params.id))));
router.get("/changes", send(() => changeServices.list(30)));
router.post("/changes/:id/undo", send((req) => changeServices.undo(String(req.params.id))));

export default router;
