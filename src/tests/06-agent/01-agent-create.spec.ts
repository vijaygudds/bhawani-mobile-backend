import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module';
import { QnatkControllerService } from '../../qnatk/src';
import Account from '../../models/Account';
import { getTestUser } from '../01-helper-functions/user-helper';
import { UserDTO } from '../../dto/user-token.dto';
import { Op, Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { INestApplication } from '@nestjs/common';
import Agent from 'src/models/Agent';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';

describe('Agent', () => {
    const consoleMute = false;
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    let app: INestApplication;
    let qnatkControllerService: QnatkControllerService;
    let transaction: Transaction;

    // test cases specific values to save across test cases
    let lastCodeNo: number;
    let lastAccountId: number;
    let newAgent: Agent;

    let originAgentModel: Agent;
    let originalAgentSavingAcocunt: Account;

    const data = {
        member_id: 55692,
        account_id: 253846,
        cadre_id: 10,
        sponser_id: 1980,
        AccountNumber: 'UDRSB2226',
        added_by: 'ceo',
        username: 'ceo',
        password: 123,
        is_active: true,
        code_no: null,
    };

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
        lastCodeNo = await Agent.max('code_no', { transaction });
        lastAccountId = await Agent.max('id', { transaction });
        originAgentModel = await Agent.findOne({
            where: { id: 1980 },
            transaction,
        });
        originalAgentSavingAcocunt = await SavingAccount.findOne({
            where: { id: originAgentModel.account_id },
            transaction,
        });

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

    it('create a Agent', async () => {
        const user: UserDTO = getTestUser('2024-01-11');
        await qnatkControllerService.addNew<UserDTO>(
            'Agent',
            data,
            user,
            transaction,
        );

        newAgent = await Agent.findOne({
            where: { id: { [Op.gt]: lastAccountId } },
            transaction,
        });

        expect(newAgent).toBeDefined();
        expect(newAgent.code_no).toBe(lastCodeNo + 1);
    }, 50000);
});
