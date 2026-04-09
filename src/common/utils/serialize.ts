import { plainToInstance } from 'class-transformer';
import { ClassConstructor } from 'class-transformer/types/interfaces';

export function serialize<T>(cls: ClassConstructor<T>, plain: object): T;
export function serialize<T>(cls: ClassConstructor<T>, plain: object[]): T[];
export function serialize<T>(cls: ClassConstructor<T>, plain: object | object[]): T | T[] {
  return plainToInstance(cls, plain, {
    excludeExtraneousValues: true,
  });
}
