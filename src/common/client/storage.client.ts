import {
  PutObjectCommand,
  S3Client as AwsS3Client,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';

// import fs from 'node:fs';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageApproachEnum } from '../enum/multer.enum.js';
import { createReadStream } from 'node:fs';
import { Upload } from '@aws-sdk/lib-storage';

interface IStorageConfig {
  region: string;
  endpoint?: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

@Injectable()
export abstract class StorageAWSClient {
  protected readonly s3Client: AwsS3Client;
  protected readonly bucketName: string;

  constructor(private readonly cloudConfig: IStorageConfig) {
    this.bucketName = this.cloudConfig.bucketName;
    this.s3Client = new AwsS3Client({
      credentials: {
        accessKeyId: this.cloudConfig.accessKeyId,
        secretAccessKey: this.cloudConfig.secretAccessKey,
      },
      region: this.cloudConfig.region,
      endpoint: this.cloudConfig.endpoint,
    });
  }
  // Body: fs.createReadStream(file.path),
  // public async putObjectClient(key: string, file: Express.Multer.File) {
  // upload : key( (folderName/fileName) as a path) - cloudConfig.bucketName - Body - ContentType

  public async checkIsObjectExist(key: string) {
    // 1. Check if object exists
    const headCommand = new HeadObjectCommand({
      Bucket: this.cloudConfig.bucketName,
      Key: key,
    });

    return await this.s3Client.send(headCommand);
  }

  public async uploadFileClient(
    key: string,
    file: Express.Multer.File,
    storageApproach?: StorageApproachEnum,
  ) {
    const Body =
      storageApproach === StorageApproachEnum.DISK
        ? createReadStream(file.path)
        : file.buffer;

    if (!Body) {
      throw new BadRequestException('File content is missing');
    }

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      Body,
      ContentType: file.mimetype,
    });

    return this.s3Client.send(command);
  }

  public async uploadLargeFileClient(
    key: string,
    file: Express.Multer.File,
    storageApproach?: StorageApproachEnum,
  ) {
    const Body =
      storageApproach === StorageApproachEnum.DISK
        ? createReadStream(file.path)
        : file.buffer;

    if (!Body) {
      throw new BadRequestException('File content is missing');
    }

    const upload = new Upload({
      client: this.s3Client,
      params: {
        Bucket: this.bucketName,
        Key: key,
        Body,
        ContentType: file.mimetype,
      },
    });

    return upload.done();
  }

  public async getObjectClient(key: string) {
    // دي لو محتاج تجيب محتوى الملف نفسه من S3، مش مجرد URL.
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    return this.s3Client.send(command);
  }

  public async getSignedUrlClient(key: string) {
    // doesnnot make checking so must use checkIsObjectExist after Get
    const command = new GetObjectCommand({
      Bucket: this.cloudConfig.bucketName,
      Key: key,
    });
    const url = await getSignedUrl(this.s3Client, command, { expiresIn: 3600 });
    // console.log(url);
    return { url, key };
  }

  public async getDownloadUrlClient(key: string, downloadName?: string) {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${downloadName || key.split('/').pop()}"`,
    });

    return getSignedUrl(this.s3Client, command, {
      expiresIn: 3600,
    });
  }

  public async deleteObjectClient(key: string) {
    const command = new DeleteObjectCommand({
      Bucket: this.cloudConfig.bucketName,
      Key: key,
    });
    return await this.s3Client.send(command);
  }

  public async deleteObjectsClient(keys: string[]) {
    /**
     * key: string[key, key]
     * in Object I need [{key},{key}]
     * Objects: keys.map((key) => ({ Key: key })),
    });
     */
    const command = new DeleteObjectsCommand({
      Bucket: this.cloudConfig.bucketName,
      Delete: {
        Objects: keys.map((key) => ({ Key: key })),
        Quiet: false,
      },
    });
    return await this.s3Client.send(command);
  }

  public async listFilesClient(prefix: string, continuationToken?: string) {
    return this.s3Client.send(
      new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );
  }
}
