import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    app.useBodyParser('json', { limit: '50mb' });
    app.enableCors();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    app.useStaticAssets(join(__dirname, '..', 'production'));

    const swaggerConfig = new DocumentBuilder()
        .setTitle('Currently in GetUser Module')
        .setDescription('API documentation for GetUser Module')
        .setVersion('1.0')
        .addBearerAuth({ in: 'header', type: 'http' })
        .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api-docs', app, document, {
        swaggerOptions: {
            persistAuthorization: true,
        },
    });

    await app.listen(3000);
}
bootstrap();
