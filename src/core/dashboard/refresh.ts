import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { HttpError } from "@/shared/api";

export function useDashboardRefresh(
  userId: string,
  id: string,
  minutes: number,
) {
  const client = useQueryClient();
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (!minutes) return;
    const key = ["dashboard-card", userId, id];
    const timer = window.setInterval(() => {
      if (document.hidden || client.isFetching({ queryKey: key })) return;
      const cards = client
        .getQueryCache()
        .findAll({ queryKey: key, type: "active" });
      if (
        !cards.length ||
        cards.every(
          (card) =>
            card.isDisabled() ||
            (card.state.error instanceof HttpError &&
              [401, 403, 404].includes(card.state.error.status ?? 0)),
        )
      )
        return;
      setCycle((previous) => previous + 1);
    }, minutes * 60_000);
    return () => window.clearInterval(timer);
  }, [client, id, minutes, userId]);
  return {
    cycle,
    refresh: () => {
      if (!client.isFetching({ queryKey: ["dashboard-card", userId, id] }))
        setCycle((previous) => previous + 1);
    },
  };
}
