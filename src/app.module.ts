import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { BullModule } from '@nestjs/bullmq';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'crypto';
import { AppController } from './app.controller';
import { AuthModule } from '@libs/auth';
import {
    UsersModule,
    RolesModule,
    UserModel,
    RoleModel,
} from '@libs/user-role';
import { CommnonExceptionsFilter, ResponseInterceptor } from '@libs/utils';
import { MailModule } from '@libs/mail';

const isProd = process.env.NODE_ENV === 'production';

@Module({
    imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggerModule.forRoot({
        pinoHttp: {
        level: process.env.LOG_LEVEL ?? (isProd ? 'info' : 'debug'),
        customLogLevel: (_req, res, err) => {
            if (err || res.statusCode >= 500) return 'error';
            if (res.statusCode >= 400) return 'warn';
            return 'info';
        },
        serializers: {
            req: (req) => ({
            id: req.id,
            method: req.method,
            url: req.url,
            remoteAddress: req.remoteAddress,
            }),
            res: (res) => ({ statusCode: res.statusCode }),
        },
        transport: isProd
            ? undefined
            : { target: 'pino-pretty', options: { singleLine: true } },
        genReqId: (req, res) => {
            const id = req.headers['x-request-id'] ?? randomUUID();
            res.setHeader('x-request-id', id);
            return id;
        },
        redact: {
            paths: [
            'req.headers.cookie',
            'req.headers.authorization',
            'res.headers["set-cookie"]',
            'req.body.password',
            ],
            censor: '[REDACTED]',
        },
        },
    }),
    SequelizeModule.forRootAsync({
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
        dialect: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT') ?? 5432),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        synchronize: false,
        logging: false,
        models: [UserModel, RoleModel],
        }),
    }),
    BullModule.forRootAsync({
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
        connection: {
            host: config.get<string>('REDIS_HOST') ?? '127.0.0.1',
            port: Number(config.get<string>('REDIS_PORT') ?? 6379),
            password: config.get<string>('REDIS_PASSWORD') || undefined,
        },
        }),
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    MailModule,
    ],
    controllers: [AppController],
    providers: [
    { provide: APP_FILTER, useClass: CommnonExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    ],
})
export class AppModule {}
