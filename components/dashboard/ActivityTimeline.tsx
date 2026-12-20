import type { AutomationLog } from "./types";
import { formatRelativeTime } from "./ui";

export function ActivityTimeline({ logs }: { logs: AutomationLog[] }) {
  if (logs.length === 0) {
    return (
      <p className="mt-4 text-sm text-zinc-500">No automation activity yet.</p>
    );
  }

  return (
    <div className="mt-4 border-t border-zinc-200 pt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Recent activity
      </p>
      <ul className="mt-2 space-y-2">
        {logs.map((log) => (
          <li
            key={log._id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm"
          >
            <span className="text-zinc-700">{log.message}</span>
            <span className="text-xs text-zinc-500">
              {formatRelativeTime(log.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}