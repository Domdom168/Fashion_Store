// types/error.ts
export interface ApiError {
  message?: string;
  status?: number;
  errors?: Record<string, string[]>;
}

export interface AxiosError {
  response?: {
    data?: ApiError;
    status?: number;
  };
  message?: string;
}

export function isAxiosError(error: unknown): error is AxiosError {
  return (
    typeof error === 'object' &&
    error !== null &&
    ('response' in error || 'message' in error)
  );
}