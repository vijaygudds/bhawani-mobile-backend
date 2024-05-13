// Import required modules
import {
    Column,
    DataType,
    ForeignKey,
    Model,
    Table,
    BelongsTo,
} from 'sequelize-typescript';
import Branch from './Branch';

// Define the BranchGodown model class
@Table({
    tableName: 'branch_godown', // Specify the table name
    timestamps: false,
})
export class Godown extends Model {
    @Column({
        type: DataType.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    })
    id: number;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
    })
    address: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
    })
    rent: number;

    @Column({
        type: DataType.DATE,
        allowNull: false,
    })
    agreement_date: Date;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
    })
    agreement_tenure: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
    })
    paidIn: string;

    @ForeignKey(() => Branch)
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
    })
    branch_id: number;

    @BelongsTo(() => Branch)
    branch: Branch;
    // @Column
    // agreement_file: string;
}
