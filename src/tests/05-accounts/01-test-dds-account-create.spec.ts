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
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';

describe('DDS Account', () => {
    const consoleMute = true;
    let consoleLogSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    let app: INestApplication;
    let qnatkControllerService: QnatkControllerService;
    let transaction: Transaction;

    // test cases specific values to save across test cases
    let lastAccountId: number;
    let newDDSAccount: Account;

    let originAgentModel: Agent;
    let originalAgentSavingAcocunt: Account;

    const data = {
        debit_account_id: 28,
        initial_opening_amount: 2000,
        Amount: 2000,
        member_id: 1035,
        scheme_id: 1580,
        branch_id: 2,
        staff_id: 2,
        dealer_id: 0,
        bike_surrendered: 0,
        is_given_for_legal_process: 0,
        is_in_legal: 0,
        insurance_tenure: '1 Year',
        bank_account_limit: 0,
        PAndLGroup: 'DDS',
        Group: 'DDS',
        account_type: 'DDS',
        Nominee: 'sdfdsf',
        RelationWithNominee: 'Father',
        NomineeAge: 18,
        MinorNomineeParentName: '',
        agent_id: 1980,
        ModeOfOperation: 'Self',
        repayment_mode: 'Cash',
        new_or_renew: 'New',
        affectsBalanceSheet: 1,
        joint_members: [null, null, null, null],
        scheme_name: '6 MONTH DDS 6%',
        scheme_type: 'DDS',
        scheme_sub_type: 'DDS2',
        scheme_json:
            '{"id":1580,"name":"6 MONTH DDS 6%","MinLimit":100,"MaxLimit":-1,"Interest":"6","InterestMode":null,"InterestRateMode":null,"AccountOpenningCommission":"0,3","Commission":null,"ActiveStatus":true,"created_at":"2023-12-01 13:01:44","updated_at":"2023-12-01 13:01:44","ProcessingFees":null,"balance_sheet_id":1,"PostingMode":null,"PremiumMode":"M","CreateDefaultAccount":null,"SchemeType":"DDS","SchemeGroup":"DDS","InterestToAnotherAccount":false,"NumberOfPremiums":6,"MaturityPeriod":6,"InterestToAnotherAccountPercent":null,"isDepriciable":false,"DepriciationPercentBeforeSep":null,"DepriciationPercentAfterSep":null,"ProcessingFeesinPercent":false,"published":true,"SchemePoints":0,"AgentSponsorCommission":null,"CollectorCommissionRate":"2,2","ReducingOrFlatRate":"0","type":"DDS2","CRPB":10,"percent_loan_on_deposit":0,"no_loan_on_deposit_till":0,"pre_mature_interests":"","valid_till":"2024-04-01","mature_interests_for_uncomplete_product":"2.0000","panelty":null,"panelty_grace":null,"label":"6 MONTH DDS 6%","value":1580}',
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

    it('create a dds account', async () => {
        const user: UserDTO = getTestUser('2024-01-11');
        const dummyFile = {};
        await qnatkControllerService.addNewWithFile<UserDTO>(
            'DDSAccount',
            data,
            [dummyFile as unknown as Express.Multer.File],
            user,
            transaction,
        );

        newDDSAccount = await Account.findOne({
            where: { id: { [Op.gt]: lastAccountId } },
            transaction,
        });

        expect(newDDSAccount).toBeDefined();
    }, 50000);

    it('creates premiums for dds account', async () => {
        const premiums = await newDDSAccount.$get('premiums', { transaction });
        expect(premiums.length).toEqual(6);
    }, 50000);

    it('saves proper agent commission in premiums', async () => {
        const premiums = await Premium.findAll({
            where: { account_id: newDDSAccount.id },
            order: ['id'],
            transaction,
        });

        // get AgentCommissionPercentage from all premiums and check if it is equal to 3
        const agentCommissionPercentage = premiums.map(
            (premium) => premium.AgentCommissionPercentage,
        );
        expect(agentCommissionPercentage).toEqual([3, 3, 3, 3, 3, 3]);

        // get AgentCollectionChargesPercentage from all premiums and check if it is equal to 2
        const agentCollectionChargesPercentage = premiums.map(
            (premium) => premium.AgentCollectionChargesPercentage,
        );
        expect(agentCollectionChargesPercentage).toEqual([2, 2, 2, 2, 2, 2]);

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

    it('increment proper agent crpb in saving account', async () => {
        const savingAccount = await SavingAccount.findOne({
            where: { id: originAgentModel.account_id },
            transaction,
        });
        expect(savingAccount.CurrentBalanceCr).toEqual(
            originalAgentSavingAcocunt.CurrentBalanceCr +
                (data.Amount * 10) / 100,
        );
    });
});
