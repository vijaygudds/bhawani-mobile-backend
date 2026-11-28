import {
    forwardRef,
    MiddlewareConsumer,
    Module,
    NestModule,
} from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuthModule } from './auth/auth.module';
import { MemberController } from './member/member.controller';
import { MemberService } from './member/member.service';
import { Member } from './models/Member';
import Branch from './models/Branch';
import Agent from './models/Agent';
import { Dealer } from './models/Dealer';
import { AgentsController } from './agents/agents.controller';
import { AccountController } from './account/account.controller';
import { AccountService } from './account/account.service';
import Account from './models/Account';
import DDSAccount from './models/Accounts/DDS/DDSAccount';
import LoanAccount from './models/Accounts/Loan/LoanAccount';
import Scheme from './models/Scheme';
import CurrentAccount from './models/Accounts/Current/CurrentAccount';
import SavingAccount from './models/Accounts/Saving/SavingAccount';
import FDAccount from './models/Accounts/FixedAndMis/FDAccount';
import RDAccount from './models/Accounts/RD/RDAccount';
import SMAccount from './models/Accounts/SM/SMAccount';
import { TransactionService } from './transaction/transaction.service';
import Staff from './models/Staff';
import { AccountTransaction } from './models/AccountTransaction';
import TransactionType from './models/TransactionType';
import { AccountTransactionRow } from './models/AccountTransactionRow';
import { QnatkModule } from './qnatk/src';
import { VoucherService } from './voucher/voucher.service';
import BalanceSheet from './models/BalanceSheet';
import Bank from './models/Bank';
import BankBranch from './models/BankBranch';
import PendingLoanAccount from './models/Accounts/Loan/PendingLoanAccount';
import MISAccount from './models/Accounts/FixedAndMis/MISAccount';
import DDSScheme from './models/Schemes/DDS/DDSScheme';
import CurrentScheme from './models/Schemes/Current/CurrentScheme';
import SavingScheme from './models/Schemes/Saving/SavingScheme';
import RDScheme from './models/Schemes/RD/RDScheme';
import MisScheme from './models/Schemes/FixedAndMis/MisScheme';
import LoanScheme from './models/Schemes/Loan/LoanScheme';
import { QnatkController } from './qnatk.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import AgentCadre from './models/AgentCadre';
import Closing from './models/Closing';
import { ModelActions } from './model-actions';
import ContentFile from './models/ContentFile';
import DefaultScheme from './models/Schemes/Default/DefaultScheme';
import AccountGuarantors from './models/AccountGuarantor';
import Premium from './models/Premium';
import { DSA } from './models/DSA';
import { HelperService } from './helper/helper.service';
import { AgentCadreService } from './agents/agent-cadre.service';
import { ClosingController } from './closing/closing.controller';
import AgentTDS from './models/AgentTDS';
import Team from './models/Team';
import JointMember from './models/JointMember';
import { TempDDSDailyClosing } from './models/Temp/TempDDSDailyClosing';
import { TempFixedAccountsDailyClosing } from './models/Temp/TempFixedAccountsDailyClosing';
import DefaultAccount from './models/Accounts/Default/DefaultAccount';
import StockTransaction from './models/Stock/StockTransaction';
import ContainerType from './models/Stock/ContainerType';
import Container from './models/Stock/Container';
import ContainerRow from './models/Stock/ContainerRow';
import Category from './models/Stock/Category';
import Items from './models/Stock/Items';
import { TempLoanPremiumUpdateDailyClosing } from './models/Temp/TempLoanPremiumUpdateDailyClosing';
import Supplier from './models/Memorandum/Supplier';
import { MemorandumTransaction } from './models/Memorandum/MemorandumTransaction';
import { MemorandumTransactionRow } from './models/Memorandum/MemorandumTransactionRow';
import { TempDDSMonthlyClosing } from './models/Temp/TempDDSMonthlyClosing';
import { TempDDSYearlyInterestData } from './models/Temp/TempDDSYearlyInterestData';
import { BranchService } from './branch/branch.service';
import { TempDefaultAccountDepreciations } from './models/Temp/TempDefaultAccountDepreciations';
import { TempLoanAccountsInterestPanelties } from './models/Temp/TempLoanAccountsInterestPanelties';
import { TempFixedAccountsMonthlyClosing } from './models/Temp/TempFixedAccountsMonthlyClosing';
import { TempMISAccountsDailyClosing } from './models/Temp/TempMISAccountsDailyClosing';
import { TempMISAccountsMonthlyClosing } from './models/Temp/TempMISAccountsMonthlyClosing';
import { TempSBCAForMinBalanceCharge } from './models/Temp/TempSBCAForMinBalanceCharge';
import { TempSavingAccountRunningInterests } from './models/Temp/TempSavingAccountRunningInterests';
import { TempSBCAAccountsHalfYearlyInterest } from './models/Temp/TempSBCAAccountsHalfYearlyInterest';
import { TempRDDailyClosing } from './models/Temp/TempRDDailyClosing';
import { TempRDMonthlyClosing } from './models/Temp/TempRDMonthlyClosing';
import { TempRDYearlyInterestData } from './models/Temp/TempRDYearlyInterestData';
import { FilesService } from './files/files.service';
import AgentGuarantor from './models/AgentGuarantor';
import QEntityActions from './qnatk/src/models/QEntityActions';
import QRoles from './qnatk/src/models/QRoles';
import QRolePermissions from './qnatk/src/models/QRolePermissions';
import Document from './models/Document';
import AccountDocuments from './models/AccountDocuments';
import Employee from './models/Employee';
import { MemberInsurance } from './models/MemberInsurance';
import { SchemeService } from './scheme/scheme.service';
import MemberDocuments from './models/MemberDocuments';
import FDScheme from './models/Schemes/FixedAndMis/FDScheme';
import StockTransactionTemplate from './models/Stock/StockTransactionTemplate';
import SchemeHistory from './models/Schemes/SchemeHistory';
import { BhawaniQnatkService } from './bhawani-qnatk.service';
import { BhawaniQnatkControllerService } from './bhawani-qnatk-controller.service';
import ShareHistory from './models/ShareHistory';
import Share from './models/Share';
import ShareCertificate from './models/ShareCertificate';
import { ShareService } from './share/share.service';
import BikeLegal from './models/Legal/BikeLegal';
import { LegalCase } from './models/Legal/LegalCase';
import { LegalCaseHearing } from './models/Legal/LegalCaseHearing';
import { SmsService } from './sms/sms.service';
import CCScheme from './models/Schemes/CC/CCScheme';
import { HttpModule } from '@nestjs/axios';
import { PolicyAndCircular } from './models/PolicyAndCircular';
import DepositPolicy from './models/Policy/DepositPolicy';
import CreditPolicy from './models/Policy/CreditPolicy';
import AdvisorPolicy from './models/Policy/AdvisorPolicy';
import Circular from './models/Circular';
import Policy from './models/Policy';
import { Godown } from './models/Godown';
import { BhawaniConfig } from './models/BhawaniConfig';
import { EventsGateway } from './events/events.gateway';
import MoAndRo from './models/MoAndRo';
import RoAccountAssociation from './models/RoAccountAssociation';
import MoAgentAssociation from './models/MoAgentAssociation';
import TeleCaller from './models/TeleCaller';
import TeleCallerAccountHistory from './models/TeleCallerAccountHistory';
import Mo from './models/Mo';
import Ro from './models/Ro';
import { TempTransaction } from './models/Temp/TempTransaction';
import { TempTransactionRows } from './models/Temp/TempTransactionRows';
import { TempRDPremium } from './models/Temp/TempRDPremium';
import { TempSBCAAccountsDailyClosing } from './models/Temp/TempSBCAAccountsDailyClosing';
import { TempDDSPremium } from './models/Temp/TempDDSPremium';
import { TempAgentTDSRevertYearlyClosing } from './models/Temp/TempAgentTDSRevertYearlyClosing';
import { ClsModule, ClsService } from 'nestjs-cls';
import { MyDate } from './helper/my-date';
import NocLog from './models/NocLog';
import xLog from './models/xLog';
import { AccountTransactionRequest } from './models/AccountTransactionRequest';
import { MemberReport } from './models/MemberReport';
import SMReports from './models/Accounts/Reports/SMReport';
import { AgentReport } from './models/AgentReport';
import { LegalAccountInfo } from './models/Legal/LegalAccountInfo';
import { ItemStock } from './models/Stock/ItemStock';
import { AuthService } from './auth/auth.service';
import GstInwardTransactionRow from './models/GstInwardTransactionRow';
import { GSTInward } from './models/GSTInward';
import { ScheduleModule } from '@nestjs/schedule';
import StockSupplier from './models/Stock/StockSupplier';
import { TempMemberRemoveForm60YearlyClosing } from './models/Temp/TempMemberRemoveFrom60YearlyClosing';
import EmployeeSalaryGenerated from './models/EmployeeSalaryGenerate';
import EmployeePayrollRun from './models/EmployeePayrollRun';
import EmployeeLeaveBalance from './models/EmployeeLeaveBalance';
import EmployeeLeaveEntry from './models/EmployeeLeaveEntry';
import EmployeeLeaveRequest from './models/EmployeeLeaveRequest';
import EmployeeSalaryInput from './models/EmployeeSalaryInput';
import { TempMemorandumTransaction } from './models/Temp/TempMemorandumTransaction';
import { TempMemorandumTransactionRow } from './models/Temp/TempMemorandumTransactionRow';
import { MemberMobileModule } from './member-mobile/member-mobile.module';

// export const hookNameValues = Object.keys(HookNames)
//     .filter((key) => isNaN(Number(key)))
//     .map((key) => HookNames[key]);

export const sequelizeModelArray = [
    QEntityActions,
    QRoles,
    QRolePermissions,
    Staff,
    Member,
    Branch,
    Agent,
    AgentCadre,
    Dealer,
    Scheme,
    DDSScheme,
    CurrentScheme,
    SavingScheme,
    RDScheme,
    FDScheme,
    MisScheme,
    LoanScheme,
    DefaultScheme,
    CCScheme,
    Account,
    DDSAccount,
    LoanAccount,
    PendingLoanAccount,
    CurrentAccount,
    SavingAccount,
    FDAccount,
    MISAccount,
    RDAccount,
    SMAccount,
    DefaultAccount,
    TransactionType,
    AccountTransaction,
    AccountTransactionRow,
    BalanceSheet,
    Bank,
    BankBranch,
    Closing,
    ContentFile,
    AccountGuarantors,
    Premium,
    DSA,
    AgentTDS,
    AgentGuarantor,
    Team,
    JointMember,
    MoAndRo,
    TempDDSDailyClosing,
    TempFixedAccountsDailyClosing,
    TempLoanPremiumUpdateDailyClosing,
    TempDDSMonthlyClosing,
    TempDDSYearlyInterestData,
    TempDefaultAccountDepreciations,
    TempLoanAccountsInterestPanelties,
    TempFixedAccountsMonthlyClosing,
    TempMISAccountsDailyClosing,
    TempMISAccountsMonthlyClosing,
    TempSBCAForMinBalanceCharge,
    TempSavingAccountRunningInterests,
    TempSBCAAccountsHalfYearlyInterest,
    TempRDDailyClosing,
    TempRDMonthlyClosing,
    TempRDYearlyInterestData,
    //Stock Models
    StockTransactionTemplate,
    StockTransaction,
    ContainerType,
    Container,
    ContainerRow,
    Category,
    Items,
    // StockMember,
    // StockStaff,
    StockSupplier,
    // StockAgent,
    // StockDealer,

    //Memorandum Models
    Supplier,
    MemorandumTransaction,
    MemorandumTransactionRow,

    Document,
    AccountDocuments,
    Employee,
    MemberInsurance,
    MemberDocuments,
    SchemeHistory,
    ShareHistory,
    Share,
    ShareCertificate,
    BikeLegal,
    LegalCase,
    LegalCaseHearing,
    PolicyAndCircular,
    Circular,
    Policy,
    DepositPolicy,
    CreditPolicy,
    AdvisorPolicy,
    Godown,
    BhawaniConfig,
    RoAccountAssociation,
    MoAgentAssociation,
    TeleCaller,
    TeleCallerAccountHistory,
    Mo,
    Ro,
    TempTransaction,
    TempTransactionRows,
    TempRDPremium,
    TempSBCAAccountsDailyClosing,
    TempDDSPremium,
    TempAgentTDSRevertYearlyClosing,
    NocLog,
    xLog,
    AccountTransactionRequest,
    MemberReport,
    SMReports,
    AgentReport,
    LegalAccountInfo,
    ItemStock,
    GstInwardTransactionRow,
    GSTInward,
    TempMemberRemoveForm60YearlyClosing,
    EmployeeSalaryGenerated,
    EmployeePayrollRun,
    EmployeeLeaveBalance,
    EmployeeLeaveEntry,
    EmployeeLeaveRequest,
    EmployeeSalaryInput,
    TempMemorandumTransaction,
    TempMemorandumTransactionRow,
    // MemberMobileModule,
];

@Module({
    imports: [
        HttpModule,
        ConfigModule.forRoot({
            isGlobal: true, // Makes the ConfigService available throughout the application
        }),
        ClsModule.forRoot({
            global: true,
            middleware: { mount: true },
        }),
        ScheduleModule.forRoot(),
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService, cls: ClsService) => ({
                dialect: 'mysql',
                host: configService.get<string>('DB_HOST'),
                port: +configService.get<string>('DB_PORT'), // plus sign for converting string to number
                username: configService.get<string>('DB_USERNAME'),
                password: configService.get<string>('DB_PASSWORD'),
                database: configService.get<string>('DB_NAME'),
                autoLoadModels: true,
                synchronize: false,
                logQueryParameters: true,
                logging: console.log,
                timezone: '+05:30',
                pool: {
                    max: +configService.get<string>('DB_POOL_MAX', '20'),
                    min: +configService.get<string>('DB_POOL_MIN', '5'),
                    acquire: +configService.get<string>(
                        'DB_POOL_ACQUIRE',
                        '30000',
                    ),
                    idle: +configService.get<string>('DB_POOL_IDLE', '10000'),
                },
                dialectOptions: {
                    dateStrings: true,
                    typeCast: true,
                    multipleStatements: true,
                },
                define: {
                    hooks: {
                        afterUpdate: async (instance) => {
                            const changedFields = instance.changed();
                            const changes = {};

                            if (changedFields) {
                                changedFields.forEach((field) => {
                                    if (
                                        instance.constructor.name ===
                                            'ContentFile' &&
                                        field === 'content'
                                    ) {
                                        changes[field] = {
                                            from: 'old content',
                                            to: 'new value',
                                        };
                                    } else {
                                        changes[field] = {
                                            from: (instance as any)
                                                ._previousDataValues[field],
                                            to: instance.dataValues[field],
                                        };
                                    }
                                });

                                const user = cls.get('user'); // Assuming cls is context with user info
                                const changeLog = {
                                    id: (instance as any).id, // Assuming instance has an id
                                    changes,
                                    timestamp: new MyDate(new Date()).toString(
                                        false,
                                    ),
                                    user_id: user.id,
                                };

                                // console.log(changeLog); // Debugging

                                // Create xLog Entry
                                const logEntry = await xLog.create({
                                    staff_id: user.id, // Assuming the user corresponds to a staff
                                    model_class: instance.constructor.name, // Name of the model class
                                    pk_id: (instance as any).id, // Primary key of the updated record
                                    name: changes, // Store changes as JSON string
                                    type: 'Update', // Type of operation
                                    created_at: new Date(), // Current timestamp
                                });

                                console.log('Log entry created:', logEntry);
                            }
                        },
                        afterDestroy: async (instance) => {
                            const user = cls.get('user'); // Assuming cls is context with user info
                            const deleteLog = {
                                id: (instance as any).id, // Assuming instance has an id
                                data: instance.dataValues, // Data of the deleted instance
                                timestamp: new MyDate(new Date()).toString(
                                    false,
                                ),
                                user_id: user.id,
                            };

                            // console.log(deleteLog); // Debugging

                            // Create xLog Entry for Deletion
                            const logEntry = await xLog.create({
                                staff_id: user.id, // Assuming the user corresponds to a staff
                                model_class: instance.constructor.name, // Name of the model class
                                pk_id: (instance as any).id, // Primary key of the deleted record
                                name: JSON.stringify(instance.dataValues), // Store deleted data as JSON string
                                type: 'Delete', // Type of operation
                                created_at: new Date(), // Current timestamp
                            });

                            console.log(
                                'Deletion log entry created:',
                                logEntry,
                            );
                        },
                    },
                },
            }),
            inject: [ConfigService, ClsService],
        }),
        AuthModule,
        forwardRef(() => MemberMobileModule),
        QnatkModule.forRoot(
            {
                hooksDirectory: __dirname + '/hooks',
            },
            [AppModule, SequelizeModule.forFeature(sequelizeModelArray)],
            [
                BhawaniQnatkService,
                BhawaniQnatkControllerService,
                {
                    provide: 'MODEL_ACTIONS',
                    useValue: ModelActions,
                },
            ],
            [BhawaniQnatkControllerService],
        ),
        SequelizeModule.forFeature(sequelizeModelArray),
    ],
    controllers: [
        AppController,
        MemberController,
        AgentsController,
        AccountController,
        QnatkController,
        ClosingController,
    ],
    providers: [
        AppService,
        MemberService,
        AccountService,
        TransactionService,
        VoucherService,
        HelperService,
        AgentCadreService,
        BranchService,
        FilesService,
        SchemeService,
        BhawaniQnatkService,
        BhawaniQnatkControllerService,
        ShareService,
        {
            provide: 'MODEL_ACTIONS',
            useValue: ModelActions,
        },
        SmsService,
        EventsGateway,
        AuthService,
    ],
    exports: [
        SequelizeModule,
        AccountService,
        VoucherService,
        TransactionService,
        MemberService,
        HelperService,
        AgentCadreService,
        FilesService,
        SchemeService,
        BhawaniQnatkService,
        BhawaniQnatkControllerService,
        ShareService,
        EventsGateway,
        SmsService,
        AuthService,
    ],
})
export class AppModule {}
