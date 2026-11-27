import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { toNodeHandler } from 'better-auth/node';
import { json, urlencoded } from 'express';
import { getAuth } from './auth';
import type { Request, Response, NextFunction } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const origins = (process.env.TRUSTED_WEB_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/v1/auth' || req.path.startsWith('/api/v1/auth/')) {
      try {
        return toNodeHandler(getAuth())(req, res);
      } catch (error) {
        return next(error);
      }
    }
    next();
  });
  app.use(
    json({
      verify: (req, _res, body) => {
        if (req.url?.split('?')[0] === '/api/v1/billing/webhook')
          (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(body);
      },
    }),
    urlencoded({ extended: true }),
  );
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Nearo API')
      .setVersion('1.0')
      .build();
    SwaggerModule.setup(
      'api/docs',
      app,
      SwaggerModule.createDocument(app, config),
    );
  }
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT must be an integer between 1 and 65535');
  await app.listen(port, '0.0.0.0');
}
void bootstrap();
