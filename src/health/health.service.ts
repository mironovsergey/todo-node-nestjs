import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, ConnectionStates } from 'mongoose';

export interface HealthCheckResult {
  status: string;
  timestamp: string;
  uptime: number;
  database: {
    status: string;
    responseTime?: number;
    error?: string;
  };
  memory: {
    used: string;
    total: string;
  };
}

@Injectable()
export class HealthService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async check(): Promise<HealthCheckResult> {
    const memory = process.memoryUsage();
    const database = await this.checkDatabase();
    const isHealthy = database.status === 'connected';

    const result: HealthCheckResult = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database,
      memory: {
        used: this.formatBytes(memory.heapUsed),
        total: this.formatBytes(memory.heapTotal),
      },
    };

    if (!isHealthy) {
      throw new ServiceUnavailableException(result);
    }

    return result;
  }

  private async checkDatabase(): Promise<HealthCheckResult['database']> {
    try {
      if (this.connection.readyState !== ConnectionStates.connected) {
        return { status: 'disconnected', error: 'Database not connected' };
      }

      const start = Date.now();
      await this.connection.db?.admin().ping();

      return { status: 'connected', responseTime: Date.now() - start };
    } catch (error) {
      return {
        status: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown database error',
      };
    }
  }

  private formatBytes(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(0)}MB`;
  }
}
