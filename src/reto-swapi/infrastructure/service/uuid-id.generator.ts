import { Injectable } from '@nestjs/common';
import { v4 } from 'uuid';
import type { IdGenerator } from '../../application/port/id-generator';

@Injectable()
export class UuidIdGenerator implements IdGenerator {
    generate(): string {
        return v4();
    }
}
