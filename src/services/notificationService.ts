import api from "./api";
import type { CreateNotificationInput } from "../types/notification";

/** Sends a notification to one customer. The server assigns the notification ID. */
export const createNotification = async (
  notification: CreateNotificationInput,
): Promise<void> => {
  await api.post("/Notifications", notification);
};
