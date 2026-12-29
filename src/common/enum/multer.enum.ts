export const allowedExtensions = {
  image: ['png', 'jpeg', 'heic'],
  vedio: ['mp4'],
  application: ['pdf', 'xlxs'],
};

export const normalizedExt = {
  jpeg: 'jpg',
  jpe: 'jpg',
};

export const fileValidation = {
  image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'],
  files: ['application/pdf', 'application/json'],
};

export enum StorageApproachEnum {
  MEMORY,
  DISK,
}

export type IFile = Express.Multer.File;
