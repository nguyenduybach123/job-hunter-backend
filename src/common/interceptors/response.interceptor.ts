import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface IApiResponse<T = any> {
  success: boolean;
  statusCode: number;
  message?: string;
  data?: T;
  metadata?: any;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, IApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<IApiResponse<T>> {
    const ctx = context.switchToHttp();
    const res = ctx.getResponse();
    return next.handle().pipe(
      map((response: any) => {
        // If already formatted, skip
        if (response && response.success !== undefined && response.statusCode !== undefined && response.timestamp) {
          return response;
        }

        let data = response;
        let metadata = undefined;
        if (response && typeof response === 'object' && 'data' in response && 'metadata' in response) {
          data = response.data;
          metadata = response.metadata;
        }

        const statusCode = res.statusCode || 200;
        const apiResponse: IApiResponse<T> = {
          success: true,
          statusCode,
          message: 'Request successful',
          data,
          timestamp: new Date().toISOString(),
        };
        if (metadata !== undefined) {
          apiResponse.metadata = metadata;
        }
        return apiResponse;
      }),
    );
  }
}
