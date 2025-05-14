import { Global, Injectable } from '@nestjs/common';
import {
    BRANCH_TDS_ACCOUNT,
    COLLECTION_CHARGE_PAID_ON,
    COMMISSION_PAID_ON,
    OPENING_COMMISSION,
    PREMIUM_COMMISSION,
    SPACE,
    TDS_PERCENTAGE_WITHOUT_PAN,
    TDS_PERCENTAGE_WITH_PAN,
    TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_PREMIUM_AGENT_COLLECTION_CHARGE_DEPOSIT,
    TRA_PREMIUM_AGENT_COMMISSION_DEPOSIT,
} from 'src/dto/constants';
import { InjectModel } from '@nestjs/sequelize';
import Branch from 'src/models/Branch';
import Account from 'src/models/Account';
import AgentCadre from 'src/models/AgentCadre';
import Agent from '../models/Agent';
import { TransactionService } from '../transaction/transaction.service';
import { Transaction } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import { UserDTO } from 'src/dto/user-token.dto';
import Premium from 'src/models/Premium';
import AgentTDS from 'src/models/AgentTDS';
import Scheme from 'src/models/Scheme';

@Global()
@Injectable()
export class AgentCadreService {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(AgentCadre) private cadreModel: typeof AgentCadre,
        @InjectModel(Agent) private agentModel: typeof Agent,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(AgentTDS) private agentTDSModel: typeof AgentTDS,
        private readonly transactionService: TransactionService,
        private accountService: AccountService,
    ) {}

    async distributeCommission(
        account: Account,
        user: UserDTO,
        agentId: number,
        amount: number,
        transaction: Transaction,
        uuid?: string,
        distributeToCadre: boolean = true,
    ): Promise<void> {
        if (!amount) return;
        const agent = await this.agentModel.findByPk(agentId, {
            include: [AgentCadre],
        });
        if (!agent) {
            throw new Error('Agent not found');
        }

        if (distributeToCadre) {
            await this.distributeBasedOnCadre(
                account,
                user,
                agent,
                amount,
                transaction,
                uuid,
            );
        } else {
            await this.giveCommissionToAgentAccount(
                account,
                user,
                agent,
                amount,
                transaction,
                uuid,
            );
        }
    }

    private async distributeBasedOnCadre(
        account: Account,
        user: UserDTO,
        initialAgent: Agent,
        totalAmount: number,
        transaction: Transaction,
        uuid?: string,
    ): Promise<void> {
        console.log('distributeBasedOnCadre', totalAmount);
        const cadres = await this.cadreModel.findAll({
            order: [['id', 'DESC']],
        });

        let cumulativePercentage = 0;
        let currentAgent: Agent | null = initialAgent;
        for (const cadre of cadres) {
            console.log('cadre.percentage_share ==> ', cadre.percentage_share);
            cumulativePercentage += parseFloat(cadre.percentage_share);
            if (currentAgent.cadre_id === cadre.id) {
                console.log('cadre name ...===.>>> ', cadre.name);
                // const commission = totalAmount * cumulativePercentage;
                const commission =
                    Math.round(
                        cumulativePercentage * (totalAmount / 100.0) * 100,
                    ) / 100;
                console.log(
                    'cumulativePercentage ...===.>>> ',
                    cumulativePercentage,
                );
                console.log('commission ...===.>>> ', commission);
                await this.giveCommissionToAgentAccount(
                    account,
                    user,
                    currentAgent,
                    commission,
                    transaction,
                    uuid,
                );
                console.log('commission ...===.>>> ', commission);
                cumulativePercentage = 0;
                currentAgent = await this.getParentAgent(currentAgent);
                if (!currentAgent) break;
            }
        }
    }

    public async giveCommissionToAgentAccount(
        account: Account,
        user: UserDTO,
        agent: Agent,
        amount: number,
        transaction: Transaction,
        uuid?: string,
    ): Promise<void> {
        const branchCode = (await account.$get('branch')).Code;
        console.log('giveCommissionToAgentAccount ==> ', amount);
        let narrationType = 'RD Premium Commission';
        if (account.scheme_type == 'DDS')
            narrationType = 'DDS Premium Commission';
        if (account.scheme_type == 'FixedAndMis')
            narrationType = 'Agent Account Opening Commission for';

        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PREMIUM_AGENT_COMMISSION_DEPOSIT,
            ),
            user.branch.id,
            narrationType + SPACE + account.AccountNumber,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            account.id,
            'cash',
            '',
            uuid,
        );
        const agentMemberPanNo = (await agent.$get('member')).PanNo;
        let tdsPercentage = TDS_PERCENTAGE_WITHOUT_PAN;
        if (agentMemberPanNo) {
            console.log('memberPanNo', agentMemberPanNo.length);
            console.log('memberPanNo hai ', agentMemberPanNo.length);
            tdsPercentage =
                agentMemberPanNo.length === 10
                    ? TDS_PERCENTAGE_WITH_PAN
                    : TDS_PERCENTAGE_WITHOUT_PAN;
        }
        console.log(
            'giveCommissionToAgentAccount tdsPercentage',
            tdsPercentage,
        );
        // throw new Error('pan agent account');
        const tds = Math.round(((amount * tdsPercentage) / 100) * 100) / 100;
        console.log('giveCommissionToAgentAccount TDS=== ', tds);
        const debitAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode +
                    SPACE +
                    COMMISSION_PAID_ON +
                    SPACE +
                    account.scheme_name,
                transaction,
            );
        await trans.addDebitAccount(debitAccount.AccountNumber, amount);
        await trans.addCreditAccount(agent.AccountNumber, amount - tds);
        await trans.addCreditAccount(
            branchCode + SPACE + BRANCH_TDS_ACCOUNT,
            tds,
        );

        // throw new Error('trans_id');
        const trans_id = await trans.execute();
        const agentSavingBranchID = (await agent.$get('account')).branch_id;
        await this.agentTDSModel.create(
            {
                agent_id: agent.id,
                created_at: user.workingDate.toString(),
                related_account_id: account.id,
                transaction_id: trans_id,
                account_id: agent.account_id,
                total_commission: amount,
                tds: tds,
                tds_for: 'Agent',
                net_commission: amount - tds,
                member_id: account.member_id,
                related_branch_id: debitAccount.branch_id,
                // saving_branch_id: account.branch_id,
                saving_branch_id: agentSavingBranchID,
            },
            {
                transaction,
            },
        );
    }
    public async giveCollectionCharges(
        account: Account,
        user: UserDTO,
        collectorId: number,
        commission: number,
        transaction: Transaction,
        uuid?: string,
    ): Promise<void> {
        // if (!account.collector_id) account.collector_id = collectorId;
        if (!collectorId || !commission) return;
        console.log('giveCollectionCharges ==> ', commission);
        const collector = await this.agentModel.findByPk(collectorId, {
            include: [AgentCadre],
        });
        if (!collector) {
            throw new Error('Agent not found');
        }
        const branchCode = (await account.$get('branch')).Code;
        const collectorMemberPanNo = (await collector.$get('member')).PanNo;
        console.log('memberPanNo', collectorMemberPanNo);

        let tdsPercentage = TDS_PERCENTAGE_WITHOUT_PAN;
        if (collectorMemberPanNo) {
            console.log('memberPanNo hai ', collectorMemberPanNo.length);
            tdsPercentage =
                collectorMemberPanNo.length === 10
                    ? TDS_PERCENTAGE_WITH_PAN
                    : TDS_PERCENTAGE_WITHOUT_PAN;
        }
        console.log('tdsPercentage', tdsPercentage);
        const tds =
            Math.round(((commission * tdsPercentage) / 100) * 100) / 100;
        console.log('giveCollectionCharges TDS', tds);
        // return null;
        // return this.transactionService.createTransaction(
        // ...
        // );
        /* Given Collection Charges Transaction for Premium Deposit */
        let narrationType = 'RD';
        if (account.scheme_type == 'DDS') narrationType = 'DDS';

        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PREMIUM_AGENT_COLLECTION_CHARGE_DEPOSIT,
            ),
            user.branch.id,
            narrationType +
                SPACE +
                'Premium Collection' +
                SPACE +
                account.AccountNumber,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            account.id,
            'cash',
            '',
            uuid,
        );
        const debitAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode +
                    SPACE +
                    COLLECTION_CHARGE_PAID_ON +
                    SPACE +
                    account.scheme_name,
                transaction,
            );
        await trans.addDebitAccount(debitAccount.AccountNumber, commission);
        await trans.addCreditAccount(collector.AccountNumber, commission - tds);
        await trans.addCreditAccount(
            branchCode + SPACE + BRANCH_TDS_ACCOUNT,
            tds,
        );

        const trans_id = await trans.execute();
        const collectorSavingBranchID = (await collector.$get('account'))
            .branch_id;
        await this.agentTDSModel.create(
            {
                agent_id: collector.id,
                created_at: user.workingDate.toString(),
                related_account_id: account.id,
                transaction_id: trans_id,
                account_id: collector.account_id,
                total_commission: commission,
                tds: tds,
                tds_for: 'Agent',
                net_commission: commission - tds,
                member_id: account.member_id,
                related_branch_id: debitAccount.branch_id,
                // saving_branch_id: account.branch_id,
                saving_branch_id: collectorSavingBranchID,
            },
            {
                transaction,
            },
        );
    }

    public async giveCommissionChargesOnLoanAgent(
        account: Account,
        user: UserDTO,
        agent_id: number,
        commission: number,
        transaction: Transaction,
        uuid?: string,
    ): Promise<void> {
        console.log('GiveCommissionCharges', account.agent_id);
        if (!account.agent_id || !commission) return;
        console.log('giveCommissionChargesOnLoanAgent   ', commission);
        const agent = await this.agentModel.findByPk(agent_id, {
            // include: [AgentCadre],
        });
        if (!agent) {
            throw new Error('Agent not found');
        }
        const branchCode = (await account.$get('branch')).Code;
        const agentMemberPanNo = (await agent.$get('member')).PanNo;
        let tdsPercentage = TDS_PERCENTAGE_WITHOUT_PAN;
        // console.log('memberPanNo', agentMemberPanNo.length);
        if (agentMemberPanNo) {
            console.log('memberPanNo hai ', agentMemberPanNo.length);
            tdsPercentage =
                agentMemberPanNo.length === 10
                    ? TDS_PERCENTAGE_WITH_PAN
                    : TDS_PERCENTAGE_WITHOUT_PAN;
        }
        console.log('tdsPercentage', tdsPercentage);
        const tds =
            Math.round(((commission * tdsPercentage) / 100) * 100) / 100;

        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
            ),
            user.branch.id,
            'Commission Paid ON LOAN Against ' + account.AccountNumber,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            account.id,
            'cash',
            '',
            uuid,
        );
        let debitAccount = await this.accountService.getAccountByAccountNumber(
            branchCode + SPACE + COMMISSION_PAID_ON + SPACE + 'Loan',
            transaction,
        );
        if (!debitAccount) {
            console.log('agent debitAccount', debitAccount);
            const scheme = await this.schemeModel.findOne({
                where: { name: 'indirect expenses' },
            });
            debitAccount = await this.accountModel.create(
                {
                    // memberId: this.getDefaultMember(currentBranch),
                    memberId: 1,
                    schemeId: scheme.id,
                    branch: user.branch.id,
                    AccountNumber:
                        branchCode +
                        SPACE +
                        COMMISSION_PAID_ON +
                        SPACE +
                        'Loan',
                    DefaultAC: 1,
                    Group: 'Commission Payable On Loan',
                    PAndLGroup: 'Commission Payable On Loan',
                },
                {
                    transaction,
                },
            );
            console.log('debitAccount number', debitAccount.AccountNumber);
        }
        // const debitAccount = await this.accountService.getAccountByAccountNumber(branchCode + SPACE + COLLECTION_CHARGE_PAID_ON + SPACE + 'Loan', transaction);
        await trans.addDebitAccount(debitAccount.AccountNumber, commission);
        await trans.addCreditAccount(agent.AccountNumber, commission - tds);
        await trans.addCreditAccount(
            branchCode + SPACE + BRANCH_TDS_ACCOUNT,
            tds,
        );

        const trans_id = await trans.execute();
        const agentSavingBranchID = (await agent.$get('account')).branch_id;
        await this.agentTDSModel.create(
            {
                agent_id: agent.id,
                created_at: user.workingDate.toString(),
                related_account_id: account.id,
                transaction_id: trans_id,
                account_id: agent.account_id,
                total_commission: commission,
                tds: tds,
                tds_for: 'Agent',
                net_commission: commission - tds,
                member_id: account.member_id,
                related_branch_id: debitAccount.branch_id,
                // saving_branch_id: account.branch_id,
                saving_branch_id: agentSavingBranchID,
            },
            {
                transaction,
            },
        );
    }

    private async getParentAgent(agent: Agent): Promise<Agent | null> {
        if (!agent.sponsor_id) {
            return null;
        }

        return await this.agentModel.findByPk(agent.sponsor_id);
    }
    public getCommission(
        commissionString: string,
        whatToGet: string,
        premiumNumber?: number,
    ): number {
        commissionString = commissionString.trim().replace(/,$/, '');
        const commArray = commissionString.split(',');

        const result: { Commission: number; isPercentage: boolean } = {
            Commission: 0,
            isPercentage: false,
        };

        if (commArray[0].includes('%')) {
            result.isPercentage = true;
        }

        switch (whatToGet) {
            case OPENING_COMMISSION:
                result.Commission = parseFloat(commArray[0]);
                break;

            case PREMIUM_COMMISSION:
                // if (commArray.length <= 1) {
                //     throw new Error(
                //         'Premium must start from second Commission',
                //     );
                // }

                if (premiumNumber >= commArray.length) {
                    commArray[premiumNumber] = commArray[commArray.length - 1];
                }

                if (commArray[premiumNumber].includes('%')) {
                    result.isPercentage = true;
                }

                result.Commission = parseFloat(commArray[premiumNumber]);
                break;

            default:
                throw new Error('Invalid value for whatToGet');
        }
        console.log('this.getCommission function===>  ', result.Commission);
        return result.Commission;
    }

    public async addCRPB(
        agent_id: number,
        amount: number,
        crpb: number,
        transaction: Transaction,
    ): Promise<void> {
        const agent = await this.agentModel.findOne({
            where: {
                id: agent_id,
            },
            transaction,
        });

        if (agent) {
            await agent.increment('current_individual_crpb', {
                by: crpb * (amount / 100.0),
                transaction,
            });
            await agent.increment('CumulativeBusinessCreditPoints', {
                by: crpb * (amount / 100.0),
                transaction,
            });
            console.log('account agent', agent.id);
            // agent.current_individual_crpb = agent.current_individual_crpb + crpb * (amount / 100.0);
            // console.log('current_individual_crpb', await agent.increment({ current_individual_crpb: crpb * (amount / 100.0) }, { where: { id: agent_id } }));
            // // agent.CumulativeBusinessCreditPoints = agent.CumulativeBusinessCreditPoints + crpb * (amount / 100.0);
            // console.log('CumulativeBusinessCreditPoints', await agent.increment({ current_individual_crpb: crpb * (amount / 100.0) }, { where: { id: agent_id } }));

            // await agent.save({ transaction });
        }
    }
    // async agent(account: Account): Promise<Agent | false> {
    //     const agent = await this.accountModel.findByPk(account.agent_id);

    //     if (!agent) {
    //         return false;
    //     }
    // }

    // async collectionAgent(account: Account): Promise<Agent | false> {
    //     if (!account.collector_id) {
    //         return this.agent();
    //     }
    //     const agent = await this.accountModel.findByPk(collector_id);
    //     if (!agent) {
    //         return false;
    //     }
    // }
    // async getCadre(cadre_id: number, transaction: Transaction) {
    //     return await this.cadreModel.findOne({
    //         where: { id },
    //         transaction,
    //     });
    // }
    // async getPrevCadre(nextcadre_id: number, transaction: Transaction) {
    //     return await this.cadreModel.findOne({
    //         where: { id },
    //         transaction,
    //     });
    // }
    // async getNextCadre(nextcadre_id: number, transaction: Transaction) {
    //     return await this.cadreModel.findOne({
    //         where: { id },
    //         transaction,
    //     });
    // }
    // selfEffectivePercentage(percentage_share: number, cadre: object): number {
    //     let per = this.data['percentage_share'];
    //     let acc = this;
    //     while (this.getPrevCadre()) {
    //         per += this.getPrevCadre().data['percentage_share'];
    //         acc = this.getPrevCadre();
    //     }

    //     return per;
    // }

    async generateNextAgentCode() {
        const last_code_no: number = await this.agentModel.max('code_no');
        console.log('last__agent_code_no==>', last_code_no);
        if (last_code_no === null) return 1;

        console.log('last__agent_code_no==>', last_code_no + 1);
        return last_code_no + 1;
    }
}
