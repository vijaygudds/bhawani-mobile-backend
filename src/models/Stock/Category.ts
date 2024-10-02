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

    // @ForeignKey(() => Category)
    // @Column
    // parent_cat_id: number;

    // @HasMany(() => Category)
    // childCategory: Category[];

    // @Column({
    //     type: DataTypes.JSON,
    //     get() {
    //         const rawValue = this.getDataValue('allowed_in_transactions');
    //         try {
    //             return typeof rawValue === 'string'
    //                 ? JSON.parse(rawValue)
    //                 : rawValue;
    //         } catch (error) {
    //             console.log('rawValue', rawValue);
    //             console.error(
    //                 'Error parsing JSON for allowed_in_transactions',
    //                 error,
    //             );
    //             return null; // or return rawValue if you prefer
    //         }
    //     },
    //     set(value: Record<string, unknown> | string) {
    //         // Setter: Automatically stringify the JSON object when assigned, if necessary
    //         this.setDataValue(
    //             'allowed_in_transactions',
    //             typeof value === 'string' ? JSON.parse(value) : value,
    //         );
    //     },
    // })
    // allowed_in_transactions: Record<string, unknown>;
}
