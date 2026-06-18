import mongoose from "mongoose";
import ENVIRONMENT from "./environment.config.js";

let cachedConnection = null;

async function connectMongoDB () {
    // Si ya estamos conectados y tenemos la conexión guardada, la retornamos
    if (cachedConnection && mongoose.connection.readyState === 1) {
        return cachedConnection;
    }

    // Si ya hay un intento de conexión en curso, esperamos a que termine
    if (mongoose.connection.readyState === 2) {
        console.log('Conexión a MongoDB en curso, esperando...');
        await new Promise((resolve) => mongoose.connection.once('connected', resolve));
        return mongoose.connection;
    }

    try {
        const uri = ENVIRONMENT.MONGO_DB_URI;
        const dbName = ENVIRONMENT.MONGO_DB_NAME;

        if (!uri || !dbName) {
            throw new Error("MONGO_DB_URI o MONGO_DB_NAME no están definidos en las variables de entorno.");
        }

        const fullUri = uri.endsWith('/') ? `${uri}${dbName}` : `${uri}/${dbName}`;

        console.log('Iniciando conexión a MongoDB...');
        
        // Desactivamos el buffer de comandos para que falle de inmediato si no hay conexión,
        // en lugar de colgarse por 10 segundos en serverless.
        mongoose.set('bufferCommands', false);

        const conn = await mongoose.connect(fullUri, {
            serverSelectionTimeoutMS: 5000 // Tiempo de espera máximo de 5 segundos
        });
        
        cachedConnection = conn;
        console.log('Exito, MongoDB conectado');
        return conn;
    }
    catch(error){
        console.error('Hubo un error al conectarse con MongoDB:', error.message);
        throw error;
    }
}

export default connectMongoDB;
