import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../app.module';
import { QnatkControllerService } from '../../qnatk/src';
import Account from '../../models/Account';
import { getTestUser } from '../01-helper-functions/user-helper';
import { UserDTO } from '../../dto/user-token.dto';
import { Op, Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { INestApplication } from '@nestjs/common';
import Premium from '../../models/Premium';
import Agent from 'src/models/Agent';

describe('RD Account', () => {
    const consoleMute = false;
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    let app: INestApplication;
    let qnatkControllerService: QnatkControllerService;
    let transaction: Transaction;

    // test cases specific values to save across test cases
    let lastAccountId: number;
    let newRDAccount: Account;

    let originAgentModel: Agent;

    const data = {
        debit_account_id: 28,
        initial_opening_amount: 2000,
        Amount: 2000,
        member_id: 1035,
        scheme_id: 1579,
        branch_id: 2,
        staff_id: 2,
        dealer_id: 0,
        bike_surrendered: 0,
        is_given_for_legal_process: 0,
        is_in_legal: 0,
        insurance_tenure: '1 Year',
        bank_account_limit: 0,
        PAndLGroup: 'Recurring',
        Group: 'Recurring',
        account_type: 'Recurring',
        Nominee: 'sdfdsf',
        RelationWithNominee: 'Recurring',
        NomineeAge: 18,
        MinorNomineeParentName: '',
        agent_id: 1980,
        ModeOfOperation: 'Self',
        repayment_mode: 'Cash',
        new_or_renew: 'New',
        affectsBalanceSheet: 1,
        joint_members: [null, null, null, null],
        scheme_name: '6 MONTH RD 6%',
        scheme_type: 'DDS',
        scheme_sub_type: 'DDS2',
        scheme_json:
            '{"id":1579,"name":"6 MONTH RD 6%","MinLimit":100,"MaxLimit":-1,"Interest":"6","InterestMode":null,"InterestRateMode":null,"AccountOpenningCommission":"0,5,2,3","Commission":null,"ActiveStatus":true,"created_at":"2023-12-01 13:01:44","updated_at":"2023-12-01 13:01:44","ProcessingFees":null,"balance_sheet_id":1,"PostingMode":null,"PremiumMode":"M","CreateDefaultAccount":null,"SchemeType":"Recurring","SchemeGroup":"Recurring","InterestToAnotherAccount":false,"NumberOfPremiums":6,"MaturityPeriod":6,"InterestToAnotherAccountPercent":null,"isDepriciable":false,"DepriciationPercentBeforeSep":null,"DepriciationPercentAfterSep":null,"ProcessingFeesinPercent":false,"published":true,"SchemePoints":0,"AgentSponsorCommission":null,"CollectorCommissionRate":"0,1.5","ReducingOrFlatRate":"0","type":"Recurring","CRPB":10,"percent_loan_on_deposit":0,"no_loan_on_deposit_till":0,"pre_mature_interests":"","valid_till":"2024-04-01","mature_interests_for_uncomplete_product":"3.0000","panelty":null,"panelty_grace":null,"label":"6 MONTH RD 6%","value":1579}',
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
        lastAccountId = await Account.max('id', { transaction });
        originAgentModel = await Agent.findOne({
            where: { id: 1980 },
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

    it('create a RD account', async () => {
        const user: UserDTO = getTestUser('2024-01-11');
        const dummyFile = {};
        await qnatkControllerService.addNewWithFile<UserDTO>(
            'RDAccount',
            data,
            [dummyFile as unknown as Express.Multer.File],
            user,
            transaction,
        );

        newRDAccount = await Account.findOne({
            where: { id: { [Op.gt]: lastAccountId } },
            transaction,
        });

        expect(newRDAccount).toBeDefined();
    }, 50000);

    it('creates premiums for RD account', async () => {
        const premiums = await newRDAccount.$get('premiums', { transaction });
        expect(premiums.length).toEqual(6);
    }, 50000);

    it('saves proper agent commission in premiums', async () => {
        const premiums = await Premium.findAll({
            where: { account_id: newRDAccount.id },
            order: ['id'],
            transaction,
        });

        console.table(premiums.map((premium) => premium.toJSON()));

        // get AgentCommissionPercentage from all premiums and check if it is equal to 3
        const agentCommissionPercentage = premiums.map(
            (premium) => premium.AgentCommissionPercentage,
        );
        expect(agentCommissionPercentage).toEqual([5, 2, 3, 3, 3, 3]);

        // get AgentCollectionChargesPercentage from all premiums and check if it is equal to 2
        const agentCollectionChargesPercentage = premiums.map(
            (premium) => premium.AgentCollectionChargesPercentage,
        );
        expect(agentCollectionChargesPercentage).toEqual([
            1.5, 1.5, 1.5, 1.5, 1.5, 1.5,
        ]);

        const agentCommissionSend = premiums.map(
            (premium) => premium.AgentCommissionSend,
        );

        expect(agentCommissionSend).toEqual([
            true,
            false,
            false,
            false,
            false,
            false,
        ]);
        const agentCollectionSend = premiums.map(
            (premium) => premium.AgentCollectionChargesSend,
        );
        expect(agentCollectionSend).toEqual([
            true,
            false,
            false,
            false,
            false,
            false,
        ]);
    }, 50000);

    it('increment proper agent crpb', async () => {
        const agent = await Agent.findOne({
            where: { id: originAgentModel.id },
            transaction,
        });
        expect(agent.current_individual_crpb).toEqual(
            originAgentModel.current_individual_crpb + (data.Amount * 10) / 100,
        );
    }, 50000);

    it('create proper readjustment entries in premium', async () => {
        const premiums = await Premium.findAll({
            where: { account_id: newRDAccount.id },
            order: ['id'],
            transaction,
        });

        // get AgentCommissionPercentage from all premiums and check if it is equal to 3
        const Paid = premiums.map((premium) => premium.Paid);
        expect(Paid).toEqual([1, 0, 0, 0, 0, 0]);

        // get AgentCollectionChargesPercentage from all premiums and check if it is equal to 2
        const PaidOn = premiums.map((premium) => premium.PaidOn);
        expect(PaidOn).toEqual(['2024-01-11', 0, 0, 0, 0, 0]);
    }, 50000);
});
