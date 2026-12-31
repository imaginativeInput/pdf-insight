/** Failures the API reports as { "error": code }. */
export const API_ERROR_CODES = [
  'bad_request',
  'too_long',
  'too_many_requests',
  'ai_limit',
  'ai_unavailable',
  'invalid_answer',
  'timeout',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Every way an analysis can fail. */
export type ErrorCode =
  | 'too_many_files'
  | 'empty_file'
  | 'too_large'
  | 'not_pdf'
  | 'locked'
  | 'damaged'
  | 'no_text'
  | 'offline'
  | 'unexpected'
  | ApiErrorCode;

/** The one error type used in the browser and in the Worker. */
export class AppError extends Error {
  readonly code: ErrorCode;
  /** Extra fact for the message, such as the actual file size. */
  readonly detail?: string;

  constructor(code: ErrorCode, detail?: string, cause?: unknown) {
    super(code, { cause });
    this.name = 'AppError';
    this.code = code;
    this.detail = detail;
  }
}
