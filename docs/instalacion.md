# Instalación y ejecución

Pasos para levantar el proyecto en una compu nueva, sin conocer el código.

## Requisitos

- [Node.js](https://nodejs.org) 22 o superior
- [pnpm](https://pnpm.io) 10 o superior: `npm install -g pnpm`
- [MySQL](https://dev.mysql.com/downloads/) 8 corriendo en tu compu
- [Git](https://git-scm.com)

## 1. Clonar el repositorio

```bash
git clone https://github.com/nachobianchi00/tp.git
cd tp
```

## 2. Crear la base de datos

Entrá a MySQL y creá una base vacía. Las tablas las crea el back solo la primera vez que arranca.

```sql
CREATE DATABASE ecommerce;
```

## 3. Configurar el back

```bash
cd back
pnpm install
```

Creá el archivo `back/.env.local` (git lo ignora, no se sube) con estas variables:

```env
# Conexión a MySQL: usuario, contraseña, puerto y nombre de la base del paso 2
DATABASE_URL=mysql://root:tu_contraseña@localhost:3306/ecommerce

# Cualquier frase larga: se usa para firmar las cookies de sesión
SESSION_SECRET=una-frase-larga-y-dificil-de-adivinar

# Datos del primer administrador (paso 5)
INITIAL_ADMIN_NOMBRE=Admin
INITIAL_ADMIN_APELLIDO=Principal
INITIAL_ADMIN_DNI=12345678
INITIAL_ADMIN_MAIL=admin@ecommerce.com
INITIAL_ADMIN_PASSWORD=una-contraseña

# Con qué cuenta carga los datos de prueba el seed (paso 6): la misma del admin
ADMIN_MAIL=admin@ecommerce.com
ADMIN_PASSWORD=una-contraseña
```

`back/.env.shared` ya viene en el repo con la cuenta de Cloudinary de pruebas, donde se guardan las fotos de los productos.

## 4. Levantar el back

```bash
pnpm start:dev
```

Compila, crea las tablas que falten y deja la API en <http://localhost:3000>. Dejá esta terminal abierta.

## 5. Crear el primer administrador

En otra terminal, dentro de `back/`:

```bash
pnpm exec tsc -p tsconfig.json
node --env-file=.env.shared --env-file=.env.local dist/scripts/create-initial-admin.js
```

Usa los datos `INITIAL_ADMIN_*` del `.env.local`. Solo funciona si todavía no hay ningún admin.

## 6. Cargar datos de prueba (opcional)

Con el back corriendo, en `back/`:

```bash
pnpm seed
```

Carga categorías, productos con fotos, métodos de envío y de pago. Solo agrega lo que falta: se puede correr varias veces sin duplicar nada.

## 7. Levantar el frontend

En otra terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

La tienda queda en <http://localhost:5173>.

`frontend/.env` ya viene con los valores para desarrollo: las llamadas a `/api` van al back en `localhost:3000`. Si tu back corre en otro lado, creá `frontend/.env.local` y cambiá `API_PROXY_TARGET`.

## Cómo entrar

| Quién | Dónde | Cómo |
|:-|:-|:-|
| Cliente | <http://localhost:5173/registro> | Se registra desde la tienda |
| Admin | <http://localhost:5173/admin/login> | Con el mail y la contraseña del paso 5 |

## Tests del back

En `back/`:

```bash
pnpm test
```
