import { Global, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import Scheme from 'src/models/Scheme';
@Global()
@Injectable()
export class SchemeService {
    constructor(@InjectModel(Scheme) private schemeModel: typeof Scheme) {}

    public async activated(scheme: Scheme, transaction: Transaction) {
        scheme.ActiveStatus = true;
        await scheme.save({ transaction });
    }

    public async deactivated(scheme: Scheme, transaction: Transaction) {
        scheme.ActiveStatus = false;
        await scheme.save({ transaction });
    }
}
