import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Member } from '../models/Member';
import Account from '../models/Account';
import { AccountTransactionRow } from '../models/AccountTransactionRow';
import { AccountTransaction } from '../models/AccountTransaction';

@Injectable()
export class MemberMobileService {
    constructor(
        @InjectModel(Member)
        private readonly memberModel: typeof Member,

        @InjectModel(Account)
        private readonly accountModel: typeof Account,
        @InjectModel(AccountTransactionRow)
        private readonly transactionRowModel: typeof AccountTransactionRow,

        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) {}

    async login(username: string, password: string) {
        const member = await this.memberModel.findOne({
            where: { username },
        });

        if (!member || member.password !== password) {
            throw new UnauthorizedException(
                'Username or password is incorrect',
            );
        }

        if (member.is_active === false) {
            throw new UnauthorizedException('Member account is inactive');
        }

        const secret =
            this.configService.get<string>('JWT_SECRET') +
            this.configService.get<string>('DB_HOST') +
            this.configService.get<string>('DB_NAME');

        const payload = {
            sub: member.id,
            userType: 'member',
            mobileApp: true,
        };

        const token = await this.jwtService.signAsync(payload, {
            secret,
            expiresIn: '1d',
        });

        return {
            access_token: token,
            token_type: 'Bearer',
            expires_in: 86400,
            member: {
                id: member.id,
                name: member.name,
                username: member.username,
                MemberCode: member.MemberCode,
            },
        };
    }

    async getDashboard(memberId: number) {
        const accounts = await this.accountModel.findAll({
            where: {
                member_id: memberId,
            },
            attributes: [
                'id',
                'account_type',
                'AccountNumber',
                'ActiveStatus',
                'OpeningBalanceCr',
                'OpeningBalanceDr',
                'CurrentBalanceCr',
                'CurrentBalanceDr',
            ],
            order: [['id', 'ASC']],
        });

        return {
            accounts: accounts.map((account) => {
                const openingCr = Number(account.OpeningBalanceCr || 0);
                const openingDr = Number(account.OpeningBalanceDr || 0);
                const currentCr = Number(account.CurrentBalanceCr || 0);
                const currentDr = Number(account.CurrentBalanceDr || 0);

                const balance = openingCr + currentCr - openingDr - currentDr;

                return {
                    id: account.id,
                    account_type: account.account_type,
                    AccountNumber: account.AccountNumber,
                    ActiveStatus: account.ActiveStatus,
                    balance: Number(balance.toFixed(3)),
                };
            }),
        };
    }

    async getHistory(memberId: number, page = 1, limit = 20) {
        const pageNumber = Math.max(1, Number(page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

        // Fetch only accounts belonging to this member
        const accounts = await this.accountModel.findAll({
            where: { member_id: memberId },
            attributes: ['id'],
            raw: true,
        });

        const accountIds = accounts.map((account) => account.id);

        if (accountIds.length === 0) {
            return {
                transactions: [],
                pagination: {
                    page: pageNumber,
                    limit: pageSize,
                    total: 0,
                    totalPages: 0,
                },
            };
        }

        const result = await this.transactionRowModel.findAndCountAll({
            where: {
                account_id: accountIds,
            },
            include: [
                {
                    model: AccountTransaction,
                    as: 'transaction',
                    attributes: [
                        'id',
                        'invoice_no',
                        'narration',
                        'voucher_no',
                        'receipt_image',
                        'receipt_date',
                    ],
                },
                {
                    model: Account,
                    as: 'account',
                    attributes: ['id', 'account_type', 'AccountNumber'],
                },
            ],
            order: [
                ['created_at', 'DESC'],
                ['id', 'DESC'],
            ],
            limit: pageSize,
            offset: (pageNumber - 1) * pageSize,
            distinct: true,
        });

        return {
            transactions: result.rows.map((row) => {
                const data = row.get({ plain: true }) as any;

                return {
                    id: data.id,
                    date: data.created_at,
                    account: {
                        id: data.account?.id,
                        type: data.account?.account_type,
                        number: data.account?.AccountNumber,
                    },
                    side: data.side,
                    amount: Number(data.amountDr || data.amountCr || 0),
                    narration:
                        data.Narration || data.transaction?.narration || '',
                    voucher_no:
                        data.transaction?.voucher_no || data.voucher_no || 0,
                    transaction_reference: data.transaction_reference,
                    transaction_reference_type: data.transaction_reference_type,
                    receipt_image: data.transaction?.receipt_image,
                    receipt_date: data.transaction?.receipt_date,
                };
            }),
            pagination: {
                page: pageNumber,
                limit: pageSize,
                total: result.count,
                totalPages: Math.ceil(result.count / pageSize),
            },
        };
    }
}
