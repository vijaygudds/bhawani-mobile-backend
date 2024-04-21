import { Column, HasMany, Model, Table } from 'sequelize-typescript';
import AccountDocuments from './AccountDocuments';

@Table({
    tableName: 'documents',
    timestamps: false,
})
export default class Document extends Model {
    @Column
    name: string;

    @Column
    MemberDocuments: boolean;
    @Column
    AgentDocuments: boolean;
    @Column
    DSADocuments: boolean;
    @Column
    AgentGuarantor: boolean;
    @Column
    DSAGuarantor: boolean;
    @Column
    SavingAccount: boolean;
    @Column
    FixedMISAccount: boolean;
    @Column
    LoanAccount: boolean;
    @Column
    RDandDDSAccount: boolean;
    @Column
    CCAccount: boolean;
    @Column
    OtherAccounts: boolean;
    @Column
    is_addable_by_staff: boolean;
    @Column
    is_editable_by_staff: boolean;
    @Column
    is_active: boolean;
    @Column
    is_multiple: boolean;

    @HasMany(() => AccountDocuments, 'documents_id')
    children: AccountDocuments[];
}
