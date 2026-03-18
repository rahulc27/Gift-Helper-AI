import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { calendarEventsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  GetCalendarEventsQueryParams,
  CreateCalendarEventBody,
  DeleteCalendarEventParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function computeReminderDate(eventDate: string): string {
  const d = new Date(eventDate);
  d.setDate(d.getDate() - 14);
  return d.toISOString().split("T")[0];
}

router.get("/calendar/events", async (req, res) => {
  try {
    const parsed = GetCalendarEventsQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "sessionId is required" });
      return;
    }
    const { sessionId } = parsed.data;
    const events = await db
      .select()
      .from(calendarEventsTable)
      .where(eq(calendarEventsTable.sessionId, sessionId))
      .orderBy(calendarEventsTable.eventDate);

    res.json({ events: events.map(e => ({ ...e, id: e.id, createdAt: e.createdAt.toISOString() })) });
  } catch (err) {
    console.error("Calendar get error:", err);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

router.post("/calendar/events", async (req, res) => {
  try {
    const parsed = CreateCalendarEventBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { sessionId, recipientName, occasion, eventDate, notes } = parsed.data;
    const reminderDate = computeReminderDate(eventDate);

    const [event] = await db
      .insert(calendarEventsTable)
      .values({ sessionId, recipientName, occasion, eventDate, reminderDate, notes })
      .returning();

    res.status(201).json({ ...event, id: event.id, createdAt: event.createdAt.toISOString() });
  } catch (err) {
    console.error("Calendar create error:", err);
    res.status(500).json({ error: "Failed to create event" });
  }
});

router.delete("/calendar/events/:id", async (req, res) => {
  try {
    const parsed = DeleteCalendarEventParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid params" });
      return;
    }
    await db
      .delete(calendarEventsTable)
      .where(eq(calendarEventsTable.id, parsed.data.id));

    res.json({ success: true });
  } catch (err) {
    console.error("Calendar delete error:", err);
    res.status(500).json({ error: "Failed to delete event" });
  }
});

export default router;
