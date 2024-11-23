import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'content_files',
    timestamps: false,
})
export default class ContentFile extends Model {
    @Column
    name: string;

    @Column
    caption: string;

    @Column
    account_type: string;
    @Column
    content: string;
    @Column
    sub_type: string;
}
