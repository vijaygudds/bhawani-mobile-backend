import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'policy_and_circular', timestamps: false })
export class PolicyAndCircular extends Model {
    @Column({ primaryKey: true, autoIncrement: true })
    id: number;

    @Column(DataType.STRING)
    name: string;

    @Column(DataType.BOOLEAN)
    is_policy: boolean;

    @Column(DataType.BOOLEAN)
    is_circular: boolean;

    @Column(DataType.STRING)
    policy_type: string;

    @Column(DataType.STRING)
    file: string;
}
