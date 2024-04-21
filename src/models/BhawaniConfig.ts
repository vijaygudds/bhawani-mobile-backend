import { DataTypes } from 'sequelize';
import { Table, Column, Model } from 'sequelize-typescript';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Table({
    tableName: 'config',
    timestamps: false,
})
export class BhawaniConfig extends Model {
    @Column({
        allowNull: false,
        validate: {
            is: {
                args: /^[a-z0-9\_\-]+$/i,
                msg: 'Key name must be alphanumeric',
            },
            notEmpty: true, // ensures the name is not empty
            isUnique(value: string) {
                // Custom async validator for checking if the username is unique
                return BhawaniConfig.findOne({
                    where: { config_key: value },
                }).then((key) => {
                    if (key) {
                        throw new ValidationException({
                            key: ['Key already in use'],
                        });
                    }
                });
            },
            // You can add more custom validators here
        },
    })
    config_key: string;

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('config_value');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for config_key', error);
                return null; // or return rawValue if you prefer
            }
        },
    })
    config_value: Record<string, any>;
}
