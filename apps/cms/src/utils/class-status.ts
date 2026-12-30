export type ClassStatus =
  | "draft"
  | "published"
  | "in_progress"
  | "completed"
  | "closed";

export const getDerivedClassStatus = (
  item: any,
  now: Date = new Date(),
): ClassStatus => {
  if (item.status === "closed") return "closed";
  if (item.status === "draft" && !item.publishedAt) return "draft";

  const end = item.date_end && item.time_end
    ? new Date(`${item.date_end}T${item.time_end}+07:00`)
    : null;
  if (end && !Number.isNaN(end.getTime()) && now >= end) return "completed";

  const registrationEnd = item.registration_end
    ? new Date(item.registration_end)
    : null;
  if (
    item.publishedAt &&
    item.active &&
    registrationEnd &&
    !Number.isNaN(registrationEnd.getTime()) &&
    now >= registrationEnd
  ) {
    return "in_progress";
  }

  if (item.publishedAt && item.active) return "published";
  if (item.status === "in_progress") return "in_progress";
  if (item.status === "completed") return "completed";
  return "draft";
};
