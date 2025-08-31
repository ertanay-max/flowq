import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from '../logger/logger.service';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { method, url, headers, body } = request;
    const userAgent = headers['user-agent'] || '';
    const ip = request.ip || request.connection.remoteAddress;
    
    // Extract user ID from JWT if available
    const userId = (request as any).user?.sub || (request as any).user?.id;

    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: (data) => {
          const responseTime = Date.now() - startTime;
          const contentLength = response.getHeader('content-length') || 0;

          this.logger.logApiRequest(
            method,
            url,
            response.statusCode,
            responseTime,
            userId
          );

          // Log additional metadata for detailed analysis
          this.logger.logWithMetadata('info', 'Request processed', {
            context: 'HTTP',
            ip,
            userAgent,
            contentLength,
            hasBody: !!body && Object.keys(body).length > 0,
          });
        },
        error: (error) => {
          const responseTime = Date.now() - startTime;
          
          this.logger.error(
            `Request failed: ${method} ${url}`,
            error.stack,
            'HTTP'
          );

          this.logger.logWithMetadata('error', 'Request failed', {
            context: 'HTTP',
            method,
            url,
            statusCode: error.status || 500,
            responseTime,
            errorMessage: error.message,
            userId,
            ip,
            userAgent,
          });
        },
      }),
    );
  }
}