import { useState } from "react";
import { motion } from "framer-motion";
import { format, differenceInDays, parseISO, isPast } from "date-fns";
import { CalendarHeart, Plus, Trash2, Bell, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSessionId } from "@/lib/session";
import {
  useGetCalendarEvents,
  useCreateCalendarEvent,
  useDeleteCalendarEvent,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { AuthGate } from "@/components/AuthGate";

function CalendarContent() {
  const sessionId = getSessionId();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useGetCalendarEvents({ sessionId });
  const createMutation = useCreateCalendarEvent();
  const deleteMutation = useDeleteCalendarEvent();

  const [recipientName, setRecipientName] = useState("");
  const [occasion, setOccasion] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [notes, setNotes] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      {
        data: { sessionId, recipientName, occasion, eventDate, notes },
      },
      {
        onSuccess: () => {
          toast({ title: "Event added to your calendar! 🎉" });
          setRecipientName("");
          setOccasion("");
          setEventDate("");
          setNotes("");
          queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
        },
      }
    );
  };

  const handleDelete = (id: string) => {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Event removed." });
          queryClient.invalidateQueries({ queryKey: ["/api/calendar/events"] });
        },
      }
    );
  };

  const events = data?.events
    ? [...data.events].sort(
        (a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
      )
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-5xl mx-auto space-y-8"
    >
      <div className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-2">
          <CalendarHeart className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold">Gifting Calendar</h1>
        <p className="text-muted-foreground text-lg">
          Never miss a special moment. We'll remind you 14 days ahead.
        </p>
      </div>

      <div className="grid md:grid-cols-[1fr_2fr] gap-8 items-start">
        {/* Add Event Form */}
        <div className="bg-white/60 border border-border/40 shadow-sm p-6 sm:p-8 rounded-3xl sticky top-32">
          <h3 className="text-2xl font-bold mb-6 flex items-center">
            <Plus className="w-5 h-5 mr-2 text-primary" /> Add Occasion
          </h3>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Who is it for?</label>
              <input
                required
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Mom"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">What's the occasion?</label>
              <input
                required
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="e.g. Birthday"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">When is it?</label>
              <input
                required
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Notes (Optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Loves candles, hates chocolate..."
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all resize-none h-24"
              />
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Save to Calendar"
              )}
            </Button>
          </form>
        </div>

        {/* Events List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="py-20 flex justify-center">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : events.length === 0 ? (
            <div className="border-dashed border-2 bg-transparent p-12 rounded-3xl text-center flex flex-col items-center">
              <CalendarHeart className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <h3 className="text-xl font-bold text-muted-foreground mb-2">
                Your calendar is empty
              </h3>
              <p className="text-muted-foreground/70">
                Add your first event to start tracking important dates.
              </p>
            </div>
          ) : (
            events.map((event, idx) => {
              const date = parseISO(event.eventDate);
              const daysAway = differenceInDays(date, new Date());
              const past = isPast(date) && daysAway < 0;
              const isUpcoming = daysAway >= 0 && daysAway <= 14;

              return (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={event.id}
                  className={`p-6 rounded-3xl flex flex-col sm:flex-row gap-4 sm:items-center justify-between border-2 transition-all ${
                    isUpcoming
                      ? "bg-primary/5 border-primary/20 shadow-md shadow-primary/5"
                      : past
                      ? "bg-secondary/30 border-transparent opacity-60"
                      : "bg-white border-transparent hover:border-border shadow-sm"
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="bg-white shadow-sm rounded-2xl w-16 h-16 flex flex-col items-center justify-center border shrink-0">
                      <span className="text-xs font-bold uppercase text-primary">
                        {format(date, "MMM")}
                      </span>
                      <span className="text-xl font-black text-foreground leading-none">
                        {format(date, "d")}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h4 className="text-xl font-bold">
                          {event.recipientName}'s {event.occasion}
                        </h4>
                        {isUpcoming && (
                          <span className="inline-flex items-center text-xs font-bold bg-accent/20 text-accent-foreground px-2 py-0.5 rounded-full">
                            <Bell className="w-3 h-3 mr-1" /> Reminder in {daysAway} days
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground">
                        {past
                          ? "Passed"
                          : daysAway === 0
                          ? "Today! 🎉"
                          : `${daysAway} days away`}
                      </p>

                      {event.notes && (
                        <p className="text-sm text-muted-foreground mt-2 bg-secondary/50 p-2 rounded-lg inline-block">
                          📝 {event.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(event.id)}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors self-end sm:self-auto shrink-0"
                    title="Delete event"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function Calendar() {
  return (
    <AuthGate
      featureName="the Gifting Calendar"
      featureDescription="Sign in to save important dates and never miss a gift-giving moment again."
    >
      <CalendarContent />
    </AuthGate>
  );
}
