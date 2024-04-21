import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module';

describe('AppModule', () => {
    let app: TestingModule;

    beforeAll(async () => {
        app = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
    });

    afterAll(() => {
        app.close();
    });

    it('should be defined', () => {
        expect(app).toBeDefined();
    });

    // Add more test cases here
});
