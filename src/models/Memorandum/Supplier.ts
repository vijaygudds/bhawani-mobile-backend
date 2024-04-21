import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'supplier',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class Supplier extends Model {
    @Column
    is_active: boolean;

    @Column
    name: string;
    @Column
    organization: string;
    @Column
    gstin: string;
    @Column
    pan_no: string;
    @Column
    address: string;
    @Column
    email_ids: string;
    @Column
    phone_nos: string;
}
