import { DataTypes } from 'sequelize';
import {
    Table,
    Column,
    Model,
    HasMany,
    DataType,
    ForeignKey,
    BelongsTo,
} from 'sequelize-typescript';
import Account from '../Account';

@Table({ tableName: 'account_legal_info', timestamps: false })
export class LegalAccountInfo extends Model {
    @ForeignKey(() => Account)
    @Column
    account_id: number;

    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column
    court_name: string;
    @Column
    amount: number;
    @Column
    court_place: string;

    @Column
    policeStation: string;
    @Column
    owner_bank_district: string;
    @Column
    guarantor_bank_district: string;
    @Column
    owner_cheque_no: string;
    @Column
    guarantor_cheque_no: string;
    @Column
    society_bank_name: string;
    @Column
    society_bank_branch: string;
    @Column
    cheque_return_reason: string;
    @Column
    notice_receiving_date: string;
    @Column
    owner_bankOrBranch: string;
    @Column
    guarantor_bankOrBranch: string;
    @Column
    case_authorize_person: string;
    @Column({
        type: DataTypes.DATE,
    })
    cheque_bounce_notice_delivered_date: Date;
    @Column({
        type: DataTypes.DATE,
    })
    legal_cheque_date: Date;

    @Column
    owner_bank_account_number: string;
    @Column
    gurantor_bank_account_number: string;
    @Column
    society_bank_account_number: string;
}
