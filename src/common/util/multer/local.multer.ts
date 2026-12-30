import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { fileTypeFromBuffer } from 'file-type';

import { tmpdir } from 'node:os';
import { IFile, StorageApproachEnum } from '../../enum/multer.enum.js';
import type { Request } from 'express';
import { BadRequestException } from '@nestjs/common';

export const fileValidation = {
  image: ['image/jpg', 'image/jpeg', 'image/png', 'image/gif'],
  files: ['application/pdf', 'application/json'],
};

export const localFileUpload = ({
  maxFileSize = 5,
  storageApproach = StorageApproachEnum.MEMORY,
}: {
  maxFileSize?: number;
  storageApproach?: StorageApproachEnum;
}) => {
  const storage =
    storageApproach == StorageApproachEnum.MEMORY
      ? multer.memoryStorage()
      : multer.diskStorage({
          filename(
            req: Request,
            file: Express.Multer.File,
            callback: (error: Error | null, filename: string) => void,
          ) {
            callback(null, randomUUID() + file.originalname);
          },
          destination(
            req: Request,
            file: Express.Multer.File,
            callback: (error: Error | null, filename: string) => void,
          ) {
            callback(null, tmpdir());
          },
        });

  return { storage, limits: { fileSize: maxFileSize * 1024 * 1024 } };
};
//Joker function
export const processFile = async ({
  customPath = 'general',
  file,
  validation,
}: {
  customPath?: string;
  file: IFile;
  validation: string[];
}) => {
  const buffer = file.buffer?.length
    ? file.buffer
    : file.path
      ? await readFile(file.path)
      : undefined;

  if (!buffer) {
    throw new BadRequestException('File content is missing');
  }
  file.buffer = buffer;
  const result = await fileTypeFromBuffer(buffer);
  if (!result) {
    throw new BadRequestException('Cannot detect file type');
  }
  if (!validation.includes(result.mime)) {
    if (file.path) {
      await unlink(file.path);
    }
    throw new BadRequestException('invalid file formats');
  } else {
    // await mkdir(resolve(`./assets/${customPath}`), { recursive: true });
    // const uniqueFilePath = `assets/${customPath}/${randomUUID()}.${result.ext}`;
    // await writeFile(resolve(`./${uniqueFilePath}`), file.buffer);
    if (file.path) {
      await unlink(file.path);
    }
  }
  return file;
};
//this function is used to process multiple files in an array
export const processFiles = async ({
  customPath = 'general',
  files,
  validation,
}: {
  customPath?: string;
  files: Express.Multer.File[];
  validation: string[];
}) => {
  const assets = [];
  for (const file of files) {
    const uploadFile = await processFile({ customPath, file, validation });
    assets.push(uploadFile);
  }
  return assets;
};

export const processFields = async ({
  customPath = 'general',
  fields,
  validation,
}: {
  customPath?: string;
  fields: Record<string, Express.Multer.File[]>;
  validation: string[];
}) => {
  const assets = [];
  for (const field of Object.keys(fields)) {
    const files = await processFiles({
      customPath,
      files: fields[field] as Express.Multer.File[],
      validation,
    });
    assets.push({ field, files });
  }
  return assets;
};

export const processMulterUpload = async ({
  req,
  customPath = 'general',
  isRequired = true,
  validation = [],
}: {
  req: Request;
  isRequired?: boolean;
  customPath?: string;
  validation: string[];
}) => {
  if (
    isRequired &&
    !req.file &&
    !(Array.isArray(req.files) && req.files?.length) &&
    !(typeof req.files == 'object' && Object.keys(req.files))
  ) {
    throw new BadRequestException('file is required');
  }

  if (req.file) {
    await processFile({ customPath, file: req.file, validation });
  } else if (Array.isArray(req.files)) {
    await processFiles({ customPath, files: req.files, validation });
  } else if (typeof req.files == 'object' && Object.keys(req.files)?.length) {
    await processFields({ customPath, fields: req.files, validation });
  }
};
