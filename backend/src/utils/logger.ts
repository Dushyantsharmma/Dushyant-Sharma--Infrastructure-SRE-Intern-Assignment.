export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG'
}

export const logger = {
  log: (level: LogLevel, message: string, meta: any = {}) => {
    const logEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...meta,
      service: 'ims-backend'
    };
    
    // In production, this would go to a file or a logging service
    console.log(JSON.stringify(logEntry));
  },
  
  info: (msg: string, meta?: any) => logger.log(LogLevel.INFO, msg, meta),
  warn: (msg: string, meta?: any) => logger.log(LogLevel.WARN, msg, meta),
  error: (msg: string, meta?: any) => logger.log(LogLevel.ERROR, msg, meta),
  debug: (msg: string, meta?: any) => logger.log(LogLevel.DEBUG, msg, meta),
};
