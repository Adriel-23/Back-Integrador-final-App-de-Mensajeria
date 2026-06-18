import dotenv from 'dotenv'

dotenv.config()

const ENVIRONMENT = {
    MONGO_DB_NAME: process.env.MONGO_DB_NAME,
    MONGO_DB_URI: process.env.MONGO_DB_URI,
    JWT_SECRET_KEY: process.env.JWT_SECRET_KEY,
    PORT: process.env.PORT,
    MAIL_PASSWORD: process.env.MAIL_PASSWORD,
    MAIL_USERNAME: process.env.MAIL_USERNAME,
    URL_BACKEND: process.env.URL_BACKEND,
    MODE: process.env.MODE,
    AI_BASE_URL: process.env.AI_BASE_URL,
    AI_API_KEY: process.env.AI_API_KEY,
    AI_MODEL: process.env.AI_MODEL,
    URL_FRONTEND: process.env.URL_FRONTEND,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
}

const requiredEnvironmentVariables = [
    'MONGO_DB_NAME',
    'MONGO_DB_URI',
    'JWT_SECRET_KEY',
    'PORT',
    'MAIL_PASSWORD',
    'MAIL_USERNAME',
    'URL_BACKEND',
    'MODE',
    'AI_BASE_URL',
    'AI_API_KEY',
    'AI_MODEL',
    'URL_FRONTEND',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
]

requiredEnvironmentVariables.forEach(envVariable => {
    const variable = process.env[envVariable]
    if (!variable) {
        throw new Error(`Error, falta la variable de entorno: ${envVariable}`)
    }
})

export default ENVIRONMENT