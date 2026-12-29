import { Injectable, NotFoundException } from '@nestjs/common';
import { S3Service } from './s3.service.js';

@Injectable()
export class CloudService {
  constructor(private readonly s3Service: S3Service) {}

  async uploadFile(FolderName: string, file: Express.Multer.File) {
    if (!FolderName || !file)
      throw new NotFoundException("FolderName or File Don't Exist");
    if (!file.mimetype || !file.path || !file.filename)
      throw new NotFoundException(
        "File doesn't have mimetype or filename or path",
      );
    // name conveniant to FolderName
    const fileKey = `${FolderName}/${file.filename}`;
    await this.s3Service.putObjectClient(fileKey, file);
    return this.s3Service.getSignedUrlClient(fileKey);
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
}
