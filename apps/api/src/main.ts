import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  const rawCorsOrigin = process.env.CORS_ORIGIN;
  let corsOrigin: boolean | string | string[] = true;
  if (rawCorsOrigin && rawCorsOrigin.trim().length > 0) {
    const parts = rawCorsOrigin
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    corsOrigin = parts.length <= 1 ? parts[0] : parts;
  }
  app.enableCors({ origin: corsOrigin, credentials: true });

  const config = new DocumentBuilder()
    .setTitle('医药知识图谱平台 API')
    .setDescription('患者端 / 医生端 API')
    .setVersion('0.1')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`API running at http://localhost:${port}/api`);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
