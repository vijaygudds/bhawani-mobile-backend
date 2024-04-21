import { Table } from 'sequelize-typescript';
import LoanAccount from '../Accounts/Loan/LoanAccount';

@Table
export default class BikeLegal extends LoanAccount {}
