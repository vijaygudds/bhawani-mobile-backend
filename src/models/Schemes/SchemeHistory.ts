import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Scheme from '../Scheme';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'scheme_history',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class SchemeHistory extends Model {
    @ForeignKey(() => Scheme)
    @Column
    scheme_id: number;

    @BelongsTo(() => Scheme, 'scheme_id')
    schemeRecord: Scheme;

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('scheme_json');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for scheme_json', error);
                return null; // or return rawValue if you prefer
            }
        },
    })
    current_scheme_json: Record<string, unknown>;
    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('scheme_json');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for scheme_json', error);
                return null; // or return rawValue if you prefer
            }
        },
    })
    old_scheme_json: Record<string, unknown>;
}
