import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module';
import Branch from '../../models/Branch';
import { QnatkControllerService } from '../../qnatk/src';
import Account from '../../models/Account';
import { getTestUser } from '../01-helper-functions/user-helper';
import { UserDTO } from '../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { INestApplication } from '@nestjs/common';

describe('Branches', () => {
    const consoleMute = true;

    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    let app: INestApplication;
    let qnatkControllerService: QnatkControllerService;
    let transaction: Transaction;

    // test cases specific values to save across test cases
    let existingBranchCount: number;
    let lastAccountId: number;

    beforeAll(async () => {
        if (consoleMute) {
            consoleLogSpy = jest
                .spyOn(console, 'log')
                .mockImplementation(() => {});
            consoleErrorSpy = jest
                .spyOn(console, 'error')
                .mockImplementation(() => {});
        }

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        await app.init();

        qnatkControllerService = app.get<QnatkControllerService>(
            QnatkControllerService,
        );
        lastAccountId = await Account.count({ transaction });
        transaction = await app.get<Sequelize>(Sequelize).transaction();
    }, 50000);

    afterAll(async () => {
        if (consoleMute) {
            consoleLogSpy.mockRestore();
            consoleErrorSpy.mockRestore();
        }
        await transaction.rollback();
        await app.close();
    }, 50000);

    it('existing branch should have proper numbers', async () => {
        existingBranchCount = await Branch.count({ transaction });
        expect(existingBranchCount).toEqual(23);
    });

    it('should throw error for non proper data to create a new branch', async () => {
        try {
            await qnatkControllerService.addNewWithFile(
                'Branch',
                {},
                [],
                {},
                transaction,
            );
            fail('Expected error message here');
        } catch (error) {
            expect(error.message).toBe('Validation Exception');
        }
    }, 50000);

    it('should create a new branch', async () => {
        const data = {
            name: 'TestBranch',
            Code: 'TB',
            next_voucher_no: 1,
        };
        const files = [];
        const user: UserDTO = getTestUser('2024-01-11');
        // console.log('sending data', data);
        await qnatkControllerService.addNewWithFile(
            'Branch',
            data,
            files,
            user,
            transaction,
        );
        const newBranchCount = await Branch.count({ transaction });
        expect(newBranchCount).toEqual(existingBranchCount + 1);
    }, 50000);

    it('should create new accounts for new branch', async () => {
        const newAccountId = await Account.count({ transaction });
        expect(newAccountId).toEqual(lastAccountId + 3538);
    });

    it('should throw error for same branch code', async () => {
        try {
            const data = {
                name: 'TestBranch',
                Code: 'TB',
                next_voucher_no: 1,
            };
            const files = [];
            const user: UserDTO = getTestUser('2024-01-11');
            await qnatkControllerService.addNewWithFile(
                'Branch',
                data,
                files,
                user,
                transaction,
            );
            throw new Error('Expected error message here');
        } catch (error) {
            expect(error.message).toBe('Validation Exception');
        }
    }, 50000);
});
