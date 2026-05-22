"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Frown, Meh, Smile } from "lucide-react";
import { cn } from "@/lib/utils";

interface FeedbackModalProps {
  children: React.ReactNode;
}

export function FeedbackModal({ children }: FeedbackModalProps) {
  const t = useTranslations("Dashboard.components.FeedbackModal");
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<string>("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!rating) {
      toast.error(t("ratingRequired"));
      return;
    }
    if (!message) {
      toast.error(t("messageRequired"));
      return;
    }

    setLoading(true);
    try {
      await api.submitFeedback(rating, message);
      toast.success(t("success"));
      setOpen(false);
      setRating("");
      setMessage("");
    } catch (error) {
      console.error(error);
      toast.error(t("error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px] p-6">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-xl font-semibold">
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-2">
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6">
          <Textarea
            placeholder={t("placeholder")}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-[120px] resize-none bg-background/50 border border-gray-300 shadow-none"
          />

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRating("sad")}
                className={cn(
                  "h-10 w-10 rounded-lg transition-all",
                  rating === "sad"
                    ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                    : "hover:bg-muted"
                )}
              >
                <Frown className="h-5 w-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRating("neutral")}
                className={cn(
                  "h-10 w-10 rounded-lg transition-all",
                  rating === "neutral"
                    ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                    : "hover:bg-muted"
                )}
              >
                <Meh className="h-5 w-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setRating("happy")}
                className={cn(
                  "h-10 w-10 rounded-lg transition-all",
                  rating === "happy"
                    ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                    : "hover:bg-muted"
                )}
              >
                <Smile className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? t("sending") : t("send")}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
