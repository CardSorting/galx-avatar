/**
 * Structured Logging for Cloud Run
 * 
 * Provides structured JSON logging that integrates with Google Cloud Logging.
 * All logs are formatted as JSON for better querying and filtering.
 */

export enum LogSeverity {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  NOTICE = 'NOTICE',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL',
  ALERT = 'ALERT',
  EMERGENCY = 'EMERGENCY',
}

export interface LogContext {
  [key: string]: unknown;
  requestId?: string;
  userId?: string;
  path?: string;
  method?: string;
  userAgent?: string;
  ip?: string;
  duration?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

/**
 * Generates a unique request ID for tracking requests across services
 */
export function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Extracts request ID from headers or generates a new one
 */
export function getRequestId(request: Request | { headers: Headers }): string {
  const headers = 'headers' in request ? request.headers : request;
  return (
    headers.get('x-request-id') ||
    headers.get('x-cloud-trace-context')?.split('/')[0] ||
    generateRequestId()
  );
}

/**
 * Structured logger that outputs JSON for Cloud Logging
 */
class StructuredLogger {
  private requestId: string | null = null;
  private context: LogContext = {};

  /**
   * Sets the current request context
   */
  setContext(context: Partial<LogContext>): void {
    this.context = { ...this.context, ...context };
  }

  /**
   * Sets the request ID for this logger instance
   */
  setRequestId(requestId: string): void {
    this.requestId = requestId;
    this.context.requestId = requestId;
  }

  /**
   * Logs a message with structured data
   */
  private log(
    severity: LogSeverity,
    message: string,
    context: LogContext = {}
  ): void {
    const logEntry = {
      severity,
      message,
      timestamp: new Date().toISOString(),
      ...this.context,
      ...context,
    };

    // Cloud Logging expects JSON logs
    const jsonLog = JSON.stringify(logEntry);

    // Use appropriate console method based on severity
    switch (severity) {
      case LogSeverity.DEBUG:
        console.debug(jsonLog);
        break;
      case LogSeverity.INFO:
      case LogSeverity.NOTICE:
        console.info(jsonLog);
        break;
      case LogSeverity.WARNING:
        console.warn(jsonLog);
        break;
      case LogSeverity.ERROR:
      case LogSeverity.CRITICAL:
      case LogSeverity.ALERT:
      case LogSeverity.EMERGENCY:
        console.error(jsonLog);
        break;
      default:
        console.log(jsonLog);
    }
  }

  debug(message: string, context: LogContext = {}): void {
    this.log(LogSeverity.DEBUG, message, context);
  }

  info(message: string, context: LogContext = {}): void {
    this.log(LogSeverity.INFO, message, context);
  }

  notice(message: string, context: LogContext = {}): void {
    this.log(LogSeverity.NOTICE, message, context);
  }

  warn(message: string, context: LogContext = {}): void {
    this.log(LogSeverity.WARNING, message, context);
  }

  error(message: string, error?: Error | unknown, context: LogContext = {}): void {
    const errorContext: LogContext = { ...context };

    if (error instanceof Error) {
      errorContext.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    } else if (error) {
      errorContext.error = {
        name: 'UnknownError',
        message: String(error),
      };
    }

    this.log(LogSeverity.ERROR, message, errorContext);
  }

  critical(message: string, error?: Error | unknown, context: LogContext = {}): void {
    const errorContext: LogContext = { ...context };

    if (error instanceof Error) {
      errorContext.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    this.log(LogSeverity.CRITICAL, message, errorContext);
  }
}

// Singleton logger instance
const logger = new StructuredLogger();

/**
 * Gets the structured logger instance
 */
export function getLogger(): StructuredLogger {
  return logger;
}

/**
 * Creates a logger with request context
 * Use this in API routes to automatically include request information
 */
export function createRequestLogger(request: Request): StructuredLogger {
  const requestId = getRequestId(request);
  logger.setRequestId(requestId);

  // Extract additional context from request
  const url = new URL(request.url);
  logger.setContext({
    path: url.pathname,
    method: request.method,
    userAgent: request.headers.get('user-agent') || undefined,
    ip: request.headers.get('x-forwarded-for')?.split(',')[0] ||
        request.headers.get('x-real-ip') || undefined,
  });

  return logger;
}

/**
 * Helper to log API request start
 */
export function logRequestStart(
  request: Request,
  context: LogContext = {}
): string {
  const requestId = getRequestId(request);
  const logger = createRequestLogger(request);
  
  logger.info('API request started', {
    ...context,
    requestId,
  });

  return requestId;
}

/**
 * Helper to log API request completion
 */
export function logRequestEnd(
  request: Request,
  statusCode: number,
  duration: number,
  context: LogContext = {}
): void {
  const logger = createRequestLogger(request);
  
  logger.info('API request completed', {
    ...context,
    statusCode,
    duration,
  });
}

/**
 * Helper to log API request error
 */
export function logRequestError(
  request: Request,
  error: Error | unknown,
  statusCode: number,
  duration: number,
  context: LogContext = {}
): void {
  const logger = createRequestLogger(request);
  
  logger.error('API request failed', error, {
    ...context,
    statusCode,
    duration,
  });
}

