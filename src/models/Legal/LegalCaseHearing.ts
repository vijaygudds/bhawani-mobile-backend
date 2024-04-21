import {
    Table,
    Column,
    Model,
    ForeignKey,
    DataType,
    BelongsTo,
} from 'sequelize-typescript';
import { LegalCase } from './LegalCase';
import { DataTypes } from 'sequelize';

@Table({ tableName: 'account_legal_case_hearing', timestamps: false })
export class LegalCaseHearing extends Model {
    @ForeignKey(() => LegalCase)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    legalcase_id: number;

    @BelongsTo(() => LegalCase, 'legalcase_id')
    legalCase: LegalCase;

    @Column
    hearing_date: Date;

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
    })
    stage: string;

    @Column
    remarks: string;
}
