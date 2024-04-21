import {
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
// import { BelongsTo, DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_category',
    timestamps: false,
})
export default class Category extends Model {
    @Column
    name: string;
    @Column
    allowed_in_transactions: string;

    @ForeignKey(() => Category)
    @Column
    parent_cat_id: number;

    @HasMany(() => Category)
    childCategory: Category[];
}
