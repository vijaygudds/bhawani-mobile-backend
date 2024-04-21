import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import BalanceSheet from './BalanceSheet';
import Account from './Account';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'schemes',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class Scheme extends Model {
    @Column
    name: string;

    @Column
    SchemeType: string;

    @ForeignKey(() => BalanceSheet)
    @Column
    balance_sheet_id: number;

    @Column({
        type: DataType.DOUBLE(10, 2),
        get() {
            const value = this.getDataValue('MinLimit');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    MinLimit: number;

    @Column({
        type: DataType.DOUBLE(10, 2),
        get() {
            const value = this.getDataValue('MaxLimit');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    MaxLimit: number;

    @Column({
        type: DataType.DOUBLE(10, 2),
        get() {
            const value = this.getDataValue('Interest');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    Interest: number;

    @Column
    InterestMode: string;
    @Column
    InterestRateMode: string;
    @Column({
        field: 'AccountOpenningCommission',
    })
    AccountOpeningCommission: string;
    @Column({
        type: DataType.DOUBLE(10, 2),
    })
    Commission: number;

    @Column
    ActiveStatus: boolean;

    @Column({
        type: DataType.DOUBLE(10, 2),
    })
    ProcessingFees: number;
    @Column
    PostingMode: string;
    @Column
    PremiumMode: string;
    @Column
    createDefaultAccount: boolean;

    @Column
    SchemeGroup: string;
    @Column
    InterestToAnotherAccount: boolean;

    @Column
    NumberOfPremiums: number;
    @Column
    MaturityPeriod: number;
    @Column
    InterestToAnotherAccountPercent: string;
    @Column
    isDepriciable: boolean;

    @Column
    DepriciationPercentBeforeSep: string;
    @Column
    DepriciationPercentAfterSep: string;
    @Column
    ProcessingFeesinPercent: boolean;
    @Column
    published: boolean;
    @Column({
        type: DataType.DECIMAL(11, 0),
    })
    SchemePoints: number;
    @Column
    AgentSponsorCommission: string;
    @Column
    CollectorCommissionRate: string;
    @Column
    ReducingOrFlatRate: string;
    @Column
    type: string;
    @Column
    CRPB: number;
    @Column
    percent_loan_on_deposit: number;
    @Column
    no_loan_on_deposit_till: number;
    @Column
    pre_mature_interests: string;
    @Column
    effective_from: Date;
    @Column
    valid_till: Date;
    @Column({
        type: DataType.DECIMAL(10, 4),
        get() {
            const value = this.getDataValue(
                'mature_interests_for_uncomplete_product',
            );
            return value !== null ? parseFloat(value) : 0;
        },
    })
    mature_interests_for_uncomplete_product: number;
    @Column
    panelty: number;
    @Column
    panelty_grace: number;
    @Column
    balance_sheet_name: string;

    // varchas is string ok sir // @Column before every column
    @BelongsTo(() => BalanceSheet, 'balance_sheet_id')
    balanceSheet: BalanceSheet;

    @HasMany(() => Account, 'member_id')
    accounts: Account[];

    @Column({
        type: DataTypes.ENUM('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'),
        defaultValue: 'Monthly',
    })
    mis_interest_posting: string;
    @Column
    ReducingPreClosureInterestCal: string;

    @Column({
        defaultValue: 0,
    })
    ReducingPreClosureInterestPercentage: string;
    @Column({
        defaultValue: 0,
    })
    timeOverChargeInPercent: string;

    @Column
    is_security: boolean;
}
