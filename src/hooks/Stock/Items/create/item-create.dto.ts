import {
    IsString,
    IsBoolean,
    IsNotEmpty,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class Category {
    @IsString()
    name: string;

    @IsString()
    label: string;

    @IsString()
    id: string;

    @IsString()
    value: string;
}

export class Item {
    @IsString()
    @IsNotEmpty()
    name: string;

    @ValidateNested()
    @Type(() => Category)
    category_id: Category;

    @IsBoolean()
    is_active: boolean;

    @IsBoolean()
    is_fixed_asset: boolean;

    @IsString()
    description: string;
}

export class CreateItemDTO {
    @ValidateNested({ each: true })
    @Type(() => Item)
    items: Item[];
}
