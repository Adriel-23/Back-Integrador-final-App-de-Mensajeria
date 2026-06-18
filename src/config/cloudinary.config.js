import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import ENVIRONMENT from './environment.config.js';

cloudinary.config({
    cloud_name: ENVIRONMENT.CLOUDINARY_CLOUD_NAME,
    api_key: ENVIRONMENT.CLOUDINARY_API_KEY,
    api_secret: ENVIRONMENT.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'bayapp_avatars',
        allowedFormats: ['jpeg', 'png', 'jpg', 'webp', 'svg'],
    },
});

const upload = multer({ storage: storage });

export default upload;
