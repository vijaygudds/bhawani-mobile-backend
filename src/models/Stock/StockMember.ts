import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'stocknew_members',
    timestamps: false,
})
export default class StockMember extends Model {
    @Column
    name: string;
    @Column
    address: string;
    @Column
    ph_no: string;
    @Column
    @Column
    type: boolean;
}
