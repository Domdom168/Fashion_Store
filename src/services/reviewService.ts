import api from "./api";
import type { Review } from "../types/review";

export const fetchReviews = async (): Promise<Review[]> => {
  const response = await api.get<Review[]>("/Reviews");
  return response.data;
};

export const updateReviewApproval = async (
  id: number,
  isApproved: boolean,
): Promise<Review> => {
  const response = await api.put<Review>(`/Reviews/${id}/approval`, {
    isApproved,
  });
  return response.data;
};

export const deleteReview = async (id: number): Promise<void> => {
  await api.delete(`/Reviews/${id}`);
};
