import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { S3Service } from './s3.service.js';
import { extname } from 'node:path';
import { randomUUID } from 'node:crypto';

export const STORAGE_CONFIG = {
  ROOT_FOLDER: 'e-commerce',
};

@Injectable()
export class CloudService {
  constructor(private readonly s3Service: S3Service) {}

  async uploadFile(folderName: string, file: Express.Multer.File) {
    if (!folderName || !file) {
      throw new BadRequestException("FolderName or File Don't Exist");
    }

    if (!file.mimetype || (!file.buffer?.length && !file.path)) {
      throw new BadRequestException('Invalid File');
    }

    const extension = extname(file.originalname).toLowerCase();
    const filename = `${randomUUID()}${extension}`;
    const fileKey = `${folderName}/${filename}`;

    await this.s3Service.uploadFileClient(fileKey, file);
    // return this.s3Service.getSignedUrlClient(fileKey);
    return {
      key: fileKey,
    };
  }

  async uploadMoreFiles(FolderName: string, files: Express.Multer.File[]) {
    if (!FolderName.length || !files || !files.length)
      throw new NotFoundException("Key or Files Don't Exist");
    return Promise.allSettled(
      files.map((file) => this.uploadFile(FolderName, file)),
    );
  }

  ///////////////////////////////////////////

  async getFileUrlByKey(key: string) {
    try {
      await this.s3Service.checkIsObjectExist(key);
      return await this.s3Service.getSignedUrlClient(key);
    } catch (error: any) {
      throw new NotFoundException('S3 Error', {
        data: {
          name: error.name,
          message: error.message,
          code: error.Code,
          statusCode: error.$metadata?.httpStatusCode,
          requestId: error.$metadata?.requestId,
        },
      } as any);
    }
  }

  async getFileByKey(key: string) {
    if (!key) {
      throw new BadRequestException('File key is required');
    }

    return this.s3Service.getObjectClient(key);
  }

  async getFileDownloadUrl(key: string, downloadName?: string) {
    if (!key) {
      throw new BadRequestException('File key is required');
    }

    await this.s3Service.checkIsObjectExist(key);

    return this.s3Service.getDownloadUrlClient(key, downloadName);
  }
  ////////////////////////////////////////////////////////
  async deleteOneFile(key: string) {
    try {
      await this.s3Service.checkIsObjectExist(key);
      return await this.s3Service.deleteObjectClient(key);
    } catch (error: any) {
      throw new NotFoundException('S3 Error', {
        data: {
          name: error.name,
          message: error.message,
          code: error.Code,
          statusCode: error.$metadata?.httpStatusCode,
          requestId: error.$metadata?.requestId,
        },
      } as any);
    }
  }

  async deleteMoreFiles(keys: string[]) {
    const checking = await Promise.allSettled(
      keys.map((key) => this.s3Service.checkIsObjectExist(key)),
    );
    const existingKeys: string[] = [];
    const notExistKeys: string[] = [];

    // console.log("checking::", checking);

    checking.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        existingKeys.push(keys[index] ?? '');
      } else {
        notExistKeys.push(keys[index] ?? '');
      }
    });

    if (existingKeys.length === 0)
      throw new NotFoundException('No files were found to delete');

    const deleted = await this.s3Service.deleteObjectsClient(existingKeys);

    return {
      message: 'Delete operation completed',
      data: {
        deleted: deleted.Deleted ?? [],
        notExist: notExistKeys,
        errors: deleted.Errors ?? [],
      },
    };
  }

  async deleteFolderContent(folderName: string) {
    const prefix = `${STORAGE_CONFIG.ROOT_FOLDER}/${folderName}/`;

    const objects = await this.s3Service.listFilesClient(prefix);

    const keys =
      objects.Contents?.map((object) => object.Key).filter(
        (key): key is string => Boolean(key),
      ) ?? [];

    if (!keys.length) {
      throw new NotFoundException('No files found in this folder');
    }

    return this.deleteMoreFiles(keys);
  }

  public async deleteFolder(prefix: string): Promise<void> {
    let continuationToken: string | undefined;

    console.log('DELETE PREFIX:', prefix);

    do {
      const result = await this.s3Service.listFilesClient(
        prefix,
        continuationToken,
      );

      console.log('S3 RESULT:', {
        KeyCount: result.KeyCount,
        IsTruncated: result.IsTruncated,
        NextContinuationToken: result.NextContinuationToken,
        Contents: result.Contents,
      });

      const keys = result.Contents?.map((file) => file.Key!) ?? [];

      console.log('DELETE KEYS:', keys);

      if (keys.length) {
        const deleted = await this.s3Service.deleteObjectsClient(keys);

        console.log('DELETE RESULT:', deleted);
      }

      continuationToken = result.IsTruncated
        ? result.NextContinuationToken
        : undefined;
    } while (continuationToken);
  }
}

////////////////////////////////////////////////////////
