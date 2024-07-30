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
import { LegalCaseHearing } from './LegalCaseHearing';
import Account from '../Account';

@Table({ tableName: 'account_legal_case', timestamps: false })
export class LegalCase extends Model {
    @ForeignKey(() => Account)
    @Column
    account_id: number;

    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column
    name: string;

    @Column
    bccs_file_no: string;

    @Column
    court: string;

    @Column
    autorised_person: string;

    @Column({
        type: DataType.ENUM('N.I. ACT', '109', '420', '422', 'Civil', 'Other'),
    }) // Define your legal case types
    case_type: string;

    @Column({
        type: DataType.ENUM(
            'Investigation (Jaanch)',
            'Allegation (Prasangyan)',
            'Summon',
            'Bailable Warrant',
            'Arrest Warrent',
            'MAFRUR',
            'CHIEF',
            'Evidance JIRAH (BAYAN PARIVADI)',
            'BAYAN MUJRIM',
            'Debate',
            'Order',
            'Finalised',
        ),
        defaultValue: 'Investigation',
    }) // Define your legal case stages
    stage: string;

    @Column({ type: DataType.ENUM('Owner', 'Guarantor') }) // Define your case on options
    case_on: string;

    @Column({ allowNull: false })
    file_verified_by: string;

    @Column({ allowNull: false })
    advocate: string;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('amount');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    amount: number;

    @Column
    remarks: string;

    @HasMany(() => LegalCaseHearing)
    hearings: LegalCaseHearing[];

    //legal information fields

    // @Column
    // court_name: string;
    // @Column
    // court_place: string;

    // @Column
    // policeStation: string;
    // @Column
    // owner_bank_district: string;
    // @Column
    // guarantor_bank_district: string;
    // @Column
    // owner_cheque_no: string;
    // @Column
    // guarantor_cheque_no: string;
    // @Column
    // society_bank_name: string;
    // @Column
    // society_bank_branch: string;
    // @Column
    // cheque_return_reason: string;
    // @Column
    // notice_receiving_date: string;
}
