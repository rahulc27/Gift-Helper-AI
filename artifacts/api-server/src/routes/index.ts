import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import giftsRouter from "./gifts";
import cardsRouter from "./cards";
import calendarRouter from "./calendar";
import surpriseRouter from "./surprise";
import openaiImageRouter from "./openai-image";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(giftsRouter);
router.use(cardsRouter);
router.use(calendarRouter);
router.use(surpriseRouter);
router.use(openaiImageRouter);

export default router;
