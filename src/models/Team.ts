import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'teams',
    timestamps: false,
})
export default class Team extends Model {
    @Column
    is_active: boolean;
    @Column
    name: string;
}
