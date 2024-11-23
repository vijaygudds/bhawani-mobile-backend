import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Document from './Document';
import Account from './Account';
import { Member } from './Member';
import Agent from './Agent';
import { Dealer } from './Dealer';
import AgentGuarantor from './AgentGuarantor';
import Staff from './Staff';

@Table({
    tableName: 'documents_submitted',
    createdAt: 'submitted_on',
    updatedAt: false,
})
export default class AccountDocuments extends Model {
    @ForeignKey(() => Document)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    documents_id: number;

    @BelongsTo(() => Document, 'documents_id')
    document: Document;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: true,
    })
    accounts_id: number;
    @Column({
        type: DataTypes.INTEGER,
        allowNull: true,
    })
    submitted_by_id: number;

    @BelongsTo(() => Staff, 'submitted_by_id')
    submittedBy: Staff;

    @BelongsTo(() => Account, 'accounts_id')
    accountDocuments: Account;

    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    memberDocuments: Member;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
    })
    agent_id: number;

    @BelongsTo(() => Agent, 'agent_id')
    agentDocuments: Agent;

    @ForeignKey(() => Dealer)
    @Column({
        type: DataTypes.INTEGER,
    })
    dealer_id: number;

    @BelongsTo(() => Dealer, 'dealer_id')
    dealerDocuments: Dealer;

    @ForeignKey(() => AgentGuarantor)
    @Column({
        type: DataTypes.INTEGER,
    })
    agentguarantor_id: number;

    @BelongsTo(() => AgentGuarantor, 'agentguarantor_id')
    agentGuarantorDocuments: AgentGuarantor;

    @Column({
        type: DataTypes.INTEGER,
    })
    dsa_id: number;
    @Column({
        type: DataTypes.INTEGER,
    })
    dsaguarantor_id: number;

    @Column
    Description: string;
    @Column
    submitted_on: Date;
    @Column
    @Column
    doc_image: string;
}
