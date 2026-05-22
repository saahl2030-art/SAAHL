import { useTranslations } from "next-intl";

interface CountdownTimerProps {
  remainingDays: number;
}

export function CountdownTimer({ remainingDays }: CountdownTimerProps) {
  const t = useTranslations("Dashboard.KafalaTransfer");

  const getTimerColor = () => {
    if (remainingDays <= 3) return "bg-destructive";
    if (remainingDays <= 7) return "bg-yellow-500";
    return "bg-primary";
  };

  return (
    <div
      className={`absolute top-3 right-3 ${getTimerColor()} text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg`}
    >
      {remainingDays === 0
        ? t("workerCard.endsToday")
        : t("workerCard.remainingDays", {
            days: remainingDays,
            dayWord:
              remainingDays === 1 ? t("workerCard.day") : t("workerCard.days"),
          })}
    </div>
  );
}
