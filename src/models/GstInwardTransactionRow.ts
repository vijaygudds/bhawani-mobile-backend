import { Table } from 'sequelize-typescript';
import { AccountTransactionRow } from './AccountTransactionRow';

@Table
export default class GstInwardTransactionRow extends AccountTransactionRow {}
