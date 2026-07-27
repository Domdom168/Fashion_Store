export type NotificationType = "promotion" | "order" | "general";

export interface CreateNotificationInput {
  userId: number;
  titleKhmer: string;
  titleEnglish: string;
  messageKhmer: string;
  messageEnglish: string;
  type: NotificationType;
}
