import Account from '../../Account';
import {
    Column,
    DefaultScope,
    ForeignKey,
    HasMany,
    Table,
} from 'sequelize-typescript';
import { Dealer } from '../../Dealer';
import ShareCertificate from 'src/models/ShareCertificate';

@DefaultScope(() => ({
    where: {
        scheme_type: 'Default',
        scheme_name: 'Share Capital',
    },
}))
@Table
export default class SMAccount extends Account {
    @Column({
        defaultValue: 'SM',
    })
    account_type: string;

    @ForeignKey(() => Dealer)
    @Column({
        defaultValue: 0,
    })
    dealer_id: number;

    @Column({
        defaultValue: false,
    })
    bike_surrendered: boolean;

    @Column({
        defaultValue: '1 Year',
    })
    insurance_tenure: string;

    @Column({
        defaultValue: 0,
    })
    bank_account_limit: number;
    @Column({
        defaultValue: 0,
    })
    is_given_for_legal_process: boolean;
    @Column({
        defaultValue: 0,
    })
    is_in_legal: boolean;
    @Column({
        defaultValue: 1,
    })
    affectsBalanceSheet: boolean;
    @Column({
        defaultValue: 'Share Capital',
    })
    PAndLGroup: string;
    @Column({
        defaultValue: 'Share Capital',
    })
    Group: string;
    @Column({
        defaultValue: 'Cash',
    })
    repayment_mode: string;
    @Column({
        defaultValue: 'Self',
    })
    ModeOfOperation: string;
    @Column({
        defaultValue: 'New',
    })
    new_or_renew: string;
}
