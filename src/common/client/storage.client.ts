import {
  PutObjectCommand,
  S3Client as AwsS3Client,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';

// import fs from 'node:fs';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';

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
  public async putObjectClient(key: string, file: Express.Multer.File) {
    // upload : key( (folderName/fileName) as a path) - cloudConfig.bucketName - Body - ContentType
    const command = new PutObjectCommand({
      Bucket: this.cloudConfig.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    });
    return this.s3Client.send(command);
  }

  public async checkIsObjectExist(key: string) {
    // 1. Check if object exists
    const headCommand = new HeadObjectCommand({
      Bucket: this.cloudConfig.bucketName,
      Key: key,
    });

    return await this.s3Client.send(headCommand);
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
}
