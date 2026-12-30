import { BadRequestException } from '@nestjs/common';

export enum StorageEntity {
  USERS = 'users',
  PRODUCTS = 'products',
  CATEGORIES = 'categories',
  BRANDS = 'brands',
}

export const STORAGE_CONFIG = {
  ROOT_FOLDER: 'e-commerce',
};

export const buildStoragePrefix = (
  entity: StorageEntity,
  userId: string,
  fileTypeName?: string,
): string => {
  if (!userId) {
    throw new BadRequestException('Invalid storage prefix parameters');
  }

  const prefix = fileTypeName
    ? `${entity}/${userId}/${fileTypeName}`
    : `${entity}/${userId}`;

  return `${STORAGE_CONFIG.ROOT_FOLDER}/${prefix}`;
};
