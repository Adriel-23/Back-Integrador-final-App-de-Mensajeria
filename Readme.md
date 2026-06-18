# Trabajo Práctico Final Integrador - BayApp (Backend)

![Badge Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Badge Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![Badge MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)

## Sobre el Proyecto

Este proyecto es la API RESTful (Backend) de **BayApp**, una aplicación web fullstack tipo WhatsApp desarrollada como trabajo final integrador. Permite la gestión de usuarios, salas de chat directas y grupales, mensajería y la integración con inteligencia artificial.

La idea central es proveer una plataforma de comunicación robusta y segura, donde los usuarios pueden interactuar en privado o en grupos, con el valor añadido de consultar a un asistente de IA (`@Bayis`) dentro de sus conversaciones.

### Jerarquía de entidades

1. **Usuarios**: Personas registradas en la aplicación. Poseen perfil (nickname, descripción, avatar) y credenciales de acceso.
2. **Chats**: Pueden ser `direct` (1 a 1) o `group` (grupales con múltiples participantes, roles de administrador y usuario, e invitaciones).
3. **Mensajes**: El contenido de la comunicación dentro de los chats. Pueden ser enviados por usuarios o generados por la IA.
4. **AuditLog**: Registro de auditoría interno que almacena acciones relevantes (peticiones, métodos, errores) para mantener la trazabilidad de la aplicación.

---

## Flujos y Funcionalidades Destacadas

BayApp no es solo un backend para enviar mensajes, sino un ecosistema pensado para conectar personas de forma dinámica. Aquí destacamos algunos de los flujos más importantes:

- **Búsqueda y Conexión por Nickname:** La plataforma está diseñada para facilitar las conexiones. Cualquier usuario registrado puede buscar a otros miembros de BayApp utilizando exclusivamente su `nickname` (alias único). Al encontrarlo, puede iniciar un **chat directo** de forma inmediata.
- **Creación y Gestión de Grupos:** ¿Por qué hablar de a dos cuando pueden ser más? Los usuarios pueden crear salas de chat grupales y asignarles un nombre y descripción. Quien crea el grupo se convierte automáticamente en el `admin`.
- **Privilegios de Administrador (Admin):** El rol de administrador en un grupo tiene permisos exclusivos. Un admin es el encargado de la gestión del grupo (editar nombre y avatar) y tiene el control sobre los miembros. Además, el sistema es inteligente: si el único admin decide abandonar el grupo, BayApp asignará automáticamente el rol de administrador al miembro más antiguo del grupo, garantizando que nunca quede sin moderación.
- **Personalización de Perfil:** Cada usuario tiene control total sobre su identidad. En cualquier momento pueden modificar su `nickname`, redactar una descripción personal, y actualizar su avatar para darle un toque único a su cuenta.

---

## Seguridad implementada

- **Autenticación por Bearer Token**: Las contraseñas se almacenan cifradas con Bcrypt. Para acceder a los endpoints protegidos, el cliente debe enviar un JWT válido en el header `Authorization` (`Bearer <token>`).
- **Verificación de correo electrónico**: Al registrarse, el usuario recibe un email con un enlace seguro temporal para confirmar su cuenta antes de poder iniciar sesión en el frontend.
- **Recuperación de contraseña**: Flujo seguro para solicitar el restablecimiento de contraseña vía email, usando tokens criptográficos de un solo uso.
- **Control de orígenes (CORS)**: La API tiene configurada una lista blanca de dominios permitidos (como el frontend local/producción) y una lista negra explícita.
- **Registro de auditoría**: Un middleware global intercepta todas las peticiones a la API y guarda un registro en la base de datos (AuditLog) con el método, el endpoint consultado, el resultado de éxito/fallo y el ID del usuario involucrado.
- **Validación estricta de entorno**: El sistema implementa un esquema "fail-fast" comprobando variables obligatorias (como API Keys y URIs) en el arranque.

---

## Documentación interactiva

La API cuenta con documentación generada con Swagger UI, donde se pueden ver y probar todos los endpoints.

- **Local:** `http://localhost:3000/docs` *(Sujeto al puerto configurado en el .env)*
- **Producción:** `{URL_DE_VERCEL}/docs`

---

## Modelos de datos principales

### Usuario (User)
| Campo | Descripción |
| :--- | :--- |
| `name` | Nombre completo |
| `email` | Correo electrónico único |
| `password` | Contraseña hasheada con bcrypt |
| `email_verified` | Indica si verificó su correo electrónico |
| `nickname` | Alias o nombre de usuario único |

### Chat
| Campo | Descripción |
| :--- | :--- |
| `type` | Tipo de chat: `direct` o `group` |
| `name` | Nombre del chat (Obligatorio si es `group`) |
| `participants` | Array de usuarios con rol (`admin`/`user`) y estado de invitación |

### Mensaje (Message)
| Campo | Descripción |
| :--- | :--- |
| `chat` | ID del Chat al que pertenece |
| `sender` | ID del Usuario que lo envía |
| `content` | Contenido en texto del mensaje |
| `isAi` | Booleano que indica si el mensaje fue generado por `@Bayis` |

### AuditLog
| Campo | Descripción |
| :--- | :--- |
| `action` | Nombre de la acción realizada |
| `severity` | Nivel de severidad (`INFO`, `WARNING`, `ERROR`, `CRITICAL`) |
| `endpoint` | Ruta consultada |
| `success` | Booleano de éxito de la operación |

*(El Diagrama de Base de Datos completo en formato gráfico se encuentra adjunto en la raíz del proyecto).*

---

## Endpoints Principales

> Todos los endpoints (salvo autenticación) requieren enviar el header `Authorization: Bearer <token>` con un JWT válido.

### Autenticación (`/api/auth`)
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `POST` | `/register` | Registra un nuevo usuario y envía email de validación |
| `POST` | `/login` | Inicia sesión y devuelve el token JWT |
| `GET`  | `/verify-email` | Verifica la cuenta mediante token por query string |

### Usuarios
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/profile` | Obtiene los datos del usuario logueado |
| `PUT` | `/profile` | Modifica datos del perfil (nickname, descripción, etc) |

### Chats (`/api/chats`)
| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/` | Lista todos los chats en los que participa el usuario |
| `POST`| `/` | Crea un nuevo chat (directo o grupal) |

*(La lista exhaustiva se encuentra en la interfaz de Swagger `/docs`)*

---

## Correr el proyecto localmente

1. **Clonar el repositorio**

    ```bash
    git clone https://github.com/Adriel-23/Integrador-Final-DePCSuite.git
    cd Integrador-Final-DePCSuite/back
    ```

2. **Instalar dependencias**

    ```bash
    npm install
    ```

3. **Configurar las variables de entorno**

    Crear un archivo `.env` en la raíz de la carpeta `back` con la siguiente estructura (reemplazando por tus credenciales reales):

    ```env
    PORT=3000
    MONGO_DB_NAME=bayapp
    MONGO_DB_URI=mongodb+srv://<usuario>:<contraseña>@cluster0.mongodb.net/
    JWT_SECRET_KEY=tu_clave_super_secreta
    MODE=dev
    MAIL_USERNAME=tu_email@gmail.com
    MAIL_PASSWORD=tu_password_de_aplicacion
    URL_BACKEND=http://localhost:3000
    URL_FRONTEND=http://localhost:5173
    AI_BASE_URL=https://api.openai.com/v1
    AI_API_KEY=tu_api_key_de_openai
    AI_MODEL=gpt-3.5-turbo
    ```

4. **Iniciar el servidor**

    ```bash
    npm run dev
    ```

    Si todo está bien, en la terminal deberían aparecer los mensajes de confirmación de conexión a MongoDB y el servidor escuchando en el puerto configurado.

---

### Credenciales de prueba

Para facilitar la corrección, los siguientes usuarios ya se encuentran registrados y con sus correos electrónicos verificados manualmente en la base de datos:

**Usuario de Prueba 1:**
- **Email:** `usuario1@test.com`
- **Contraseña:** `test1234`

**Usuario de Prueba 2:**
- **Email:** `usuario2@test.com`
- **Contraseña:** `test1234`

---

Creado por Adriel Laflor