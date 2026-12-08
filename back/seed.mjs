import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

// Carga datos de prueba usando la API. Uso (con el back corriendo): node seed.mjs
const API = 'http://localhost:3000/api'
let sessionCookie

async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`${path}: ${json.message}`)
  return json.data
}

// Las fotos de prueba viven en back/seed-images/
const IMAGES_DIR = new URL('./seed-images/', import.meta.url)
const MIME_TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }

// Sube la foto con la misma ruta que usa el formulario del admin.
// Si falla, avisa y sigue: el producto queda sin foto, pero el seed no se corta.
async function uploadImage(productId, fileName) {
  try {
    const mimeType = MIME_TYPES[extname(fileName).toLowerCase()]
    if (!mimeType) throw new Error('unsupported image format')
    const res = await fetch(`${API}/productos/${productId}/imagen`, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType, Cookie: sessionCookie },
      body: await readFile(new URL(fileName, IMAGES_DIR)),
    })
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? res.status)
    return true
  } catch (error) {
    console.warn(`No se pudo subir la foto ${fileName}: ${error.message}`)
    return false
  }
}

const adminMail = process.env.ADMIN_MAIL
const adminPassword = process.env.ADMIN_PASSWORD
if (!adminMail || !adminPassword) {
  throw new Error('ADMIN_MAIL and ADMIN_PASSWORD must be set to load seed data')
}
const loginResponse = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ mail: adminMail, password: adminPassword }),
})
const loginData = await loginResponse.json()
if (!loginResponse.ok) throw new Error(`Admin login failed: ${loginData.message}`)
sessionCookie = loginResponse.headers.get('set-cookie')?.split(';', 1)[0]
if (!sessionCookie) throw new Error('Admin login did not return a session cookie')

// El seed solo completa lo que falta: no borra ni pisa nada de lo que ya hay.
// Se puede correr varias veces sin duplicar datos.
async function get(path) {
  const res = await fetch(`${API}${path}`, { headers: { Cookie: sessionCookie } })
  const json = await res.json()
  if (!res.ok) throw new Error(`${path}: ${json.message}`)
  return json.data
}

// Para comparar nombres sin importar mayúsculas, tildes ni espacios de más
const key = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

// Categorías: guardamos el id de cada una por nombre (reusamos las que ya existen)
const nombresCategorias = ['Ofertas', 'Almacén', 'Bebidas', 'Lácteos', 'Frutas y verduras', 'Carnes', 'Limpieza', 'Panadería']
const cat = {}
const existingCategories = new Map((await get('/categorias')).map((c) => [key(c.nombre), c.id]))
let createdCategories = 0
for (const nombre of nombresCategorias) {
  const existingId = existingCategories.get(key(nombre))
  if (existingId !== undefined) {
    cat[nombre] = existingId
    continue
  }
  cat[nombre] = (await post('/categorias', { nombre })).id
  createdCategories++
}

// [nombre, descripcion, precio, stock, categorías, foto (opcional)]
const productos = [
  ['Arroz largo fino 1 kg', 'Arroz largo fino de grano suelto.', 1850, 60, ['Almacén', 'Ofertas']],
  ['Fideos spaghetti 500 g', 'Fideos secos de sémola.', 1200, 80, ['Almacén']],
  ['Aceite de girasol 900 ml', 'Aceite de girasol para cocinar.', 3200, 40, ['Almacén'], 'aceite-girasol-natura.webp'],
  ['Yerba mate 1 kg', 'Yerba mate con palo.', 5400, 35, ['Almacén']],
  ['Azúcar 1 kg', 'Azúcar blanca refinada.', 1500, 70, ['Almacén'], 'azucar-ledesma-1kg.jpg'],
  ['Harina 000 1 kg', 'Harina de trigo para todo uso.', 1100, 90, ['Almacén']],
  ['Galletitas dulces 300 g', 'Galletitas dulces rellenas.', 1700, 50, ['Almacén']],
  ['Gaseosa cola 2,25 L', 'Gaseosa sabor cola.', 3300, 45, ['Bebidas', 'Ofertas']],
  ['Agua mineral 2 L', 'Agua mineral sin gas.', 1400, 100, ['Bebidas']],
  ['Cerveza lager 1 L', 'Cerveza rubia en botella retornable.', 2600, 30, ['Bebidas']],
  ['Jugo de naranja 1 L', 'Jugo de naranja exprimido.', 1900, 25, ['Bebidas']],
  ['Vino tinto malbec 750 ml', 'Vino tinto malbec mendocino.', 6800, 0, ['Bebidas'], 'vino-tinto-canciller-blend.png'],
  ['Leche entera 1 L', 'Leche entera larga vida.', 1600, 120, ['Lácteos', 'Ofertas'], 'leche-entera-serenisima-1l.webp'],
  ['Yogur natural 1 kg', 'Yogur natural firme.', 2100, 30, ['Lácteos'], 'yogur-gandara-natural.jpg'],
  ['Queso cremoso 1 kg', 'Queso cremoso para fundir.', 9500, 20, ['Lácteos'], 'queso-cremon.jpg'],
  ['Manteca 200 g', 'Manteca de primera calidad.', 2800, 40, ['Lácteos']],
  ['Manzana roja 1 kg', 'Manzana roja fresca.', 2400, 50, ['Frutas y verduras']],
  ['Banana 1 kg', 'Banana madura de estación.', 2100, 50, ['Frutas y verduras']],
  ['Tomate redondo 1 kg', 'Tomate redondo para ensalada.', 2900, 40, ['Frutas y verduras']],
  ['Papa 1 kg', 'Papa blanca lavada.', 1300, 80, ['Frutas y verduras'], 'papa.jpg'],
  ['Asado 1 kg', 'Tira de asado fresca.', 12900, 25, ['Carnes']],
  ['Pechuga de pollo 1 kg', 'Pechuga de pollo sin hueso.', 7800, 30, ['Carnes', 'Ofertas'], 'pechuga-pollo.jpg'],
  ['Carne picada 1 kg', 'Carne picada común.', 8900, 30, ['Carnes'], 'carne-picada.webp'],
  ['Detergente 750 ml', 'Detergente para vajilla.', 2300, 60, ['Limpieza', 'Ofertas']],
  ['Lavandina 1 L', 'Lavandina concentrada.', 1200, 70, ['Limpieza']],
  ['Papel higiénico x4', 'Papel higiénico doble hoja.', 3600, 55, ['Limpieza']],
  ['Pan lactal 500 g', 'Pan lactal blanco en rodajas.', 2700, 35, ['Panadería']],
  ['Medialunas x6', 'Medialunas de manteca.', 3200, 20, ['Panadería', 'Ofertas']],
  ['Pan para hamburguesas x4', 'Panes con semillas.', 2500, 30, ['Panadería']],
  // Lácteos
  ['Yogur firme vainilla Ilolay 190 g', 'Yogur firme sabor vainilla.', 900, 60, ['Lácteos'], 'yogur-ilolay-vainilla.webp'],
  ['Yogur cremoso frutilla Tregar', 'Yogur cremoso sabor frutilla.', 850, 55, ['Lácteos'], 'yogur-tregar-cremoso-frutilla.webp'],
  ['Yogur frutilla Cremigal', 'Yogur sabor frutilla.', 800, 50, ['Lácteos', 'Ofertas'], 'yogur-cremigal-frutilla.png'],
  ['Batido proteico Ser Pro+ vainilla caramel', 'Batido con 15 g de proteína.', 2300, 25, ['Lácteos'], 'batido-ser-pro-vainilla.jpg'],
  ['Leche liviana 1 L', 'Leche parcialmente descremada larga vida.', 1650, 90, ['Lácteos'], 'leche-liviana-serenisima-1l.webp'],
  ['Leche proteica 1 L', 'Leche con alto contenido de proteína.', 2900, 20, ['Lácteos'], 'leche-proteica-serenisima.png'],
  ['Leche entera Tregar 1 L', 'Leche entera larga vida.', 1500, 100, ['Lácteos'], 'leche-tregar-entera.jpg'],
  ['Queso untable Finlandia clásico 290 g', 'Queso crema untable.', 3100, 40, ['Lácteos'], 'queso-untable-finlandia-clasico.webp'],
  ['Queso untable Finlandia light 290 g', 'Queso crema untable light.', 3100, 35, ['Lácteos'], 'queso-untable-finlandia-light.jpg'],
  ['Queso untable Finlandia más liviano 290 g', 'Queso crema untable con menos grasa.', 3100, 30, ['Lácteos'], 'queso-untable-finlandia-mas-liviano.jpg'],
  ['Queso rallado reggianito 130 g', 'Queso rallado tipo reggianito.', 2400, 45, ['Lácteos'], 'queso-rallado-serenisima.jpg'],
  ['Queso gouda 500 g', 'Queso gouda en cuña.', 6900, 15, ['Lácteos'], 'queso-gouda.jpg'],
  // Carnes
  ['Bife de costilla 1 kg', 'Bife de costilla fresco.', 11800, 20, ['Carnes'], 'bife-costilla.jpg'],
  ['Cuadril 1 kg', 'Cuadril fresco para horno o parrilla.', 10900, 20, ['Carnes'], 'cuadril.jpg'],
  ['Chorizo 1 kg', 'Chorizo fresco.', 6500, 30, ['Carnes', 'Ofertas'], 'chorizo.webp'],
  ['Salchichas Swift x6', 'Salchichas tipo viena.', 2800, 40, ['Carnes'], 'salchichas-swift.png'],
  ['Salchichas Paladini x6', 'Salchichas tipo viena.', 2700, 35, ['Carnes'], 'salchichas-paladini-x6.jpeg'],
  ['Pata y muslo de pollo 1 kg', 'Pata y muslo de pollo fresco.', 4200, 40, ['Carnes'], 'pata-muslo-pollo.jpg'],
  ['Milanesas 1 kg', 'Milanesas rebozadas listas para cocinar.', 7400, 25, ['Carnes'], 'milanesas.jpg'],
  // Bebidas
  ['Vino rosado Colón', 'Vino rosado.', 4200, 30, ['Bebidas'], 'vino-rosado-colon.webp'],
  ['Vino blanco dulce', 'Vino blanco dulce.', 4500, 30, ['Bebidas'], 'vino-blanco-dulce.webp'],
  ['Vino tinto 1,5 L', 'Vino tinto en botella de 1,5 litros.', 7800, 20, ['Bebidas'], 'vino-tinto-magnum.jpg'],
  ['Aperitivo Gancia', 'Aperitivo Gancia.', 5600, 25, ['Bebidas'], 'gancia.webp'],
  ['Vermut Carpano Rosso 950 ml', 'Vermut rosso.', 9800, 15, ['Bebidas'], 'vermut-carpano-rosso.webp'],
  ['Vermut Cinzano Rosso 1 L', 'Vermut rosso.', 6400, 20, ['Bebidas'], 'vermut-cinzano-rosso.webp'],
  ['Vermut Primmo', 'Vermut con botánicos de altura.', 6900, 20, ['Bebidas'], 'vermut-primmo.webp'],
  // Almacén
  ['Aceite de girasol Legítimo 1,5 L', 'Aceite de girasol para cocinar.', 3300, 50, ['Almacén'], 'aceite-girasol-legitimo.webp'],
  ['Aceite de girasol Cocinero 1,5 L', 'Aceite de girasol para cocinar.', 3500, 45, ['Almacén'], 'aceite-girasol-cocinero.png'],
  ['Aceite de girasol 5 L', 'Aceite de girasol en bidón de 5 litros.', 11500, 15, ['Almacén'], 'aceite-girasol-5l.jpg'],
  ['Aceite de oliva Cocinero 500 ml', 'Aceite de oliva.', 7200, 30, ['Almacén'], 'aceite-oliva-cocinero.jpg'],
  ['Aceite de oliva Viridian clásico', 'Aceite de oliva extra virgen.', 8900, 20, ['Almacén'], 'aceite-oliva-viridian.webp'],
  ['Café instantáneo Nescafé Gold', 'Café instantáneo en frasco.', 9500, 25, ['Almacén'], 'cafe-nescafe-gold.jpg'],
  ['Café La Virginia clásico 250 g', 'Café tostado molido.', 4800, 40, ['Almacén'], 'cafe-la-virginia-clasico.jpg'],
  ['Café La Virginia intenso 250 g', 'Café tostado molido, 100% arábica.', 5200, 35, ['Almacén'], 'cafe-la-virginia-intenso.jpg'],
  ['Café La Virginia espresso 250 g', 'Café tostado molido para máquina.', 5400, 30, ['Almacén'], 'cafe-la-virginia-espresso.jpg'],
  ['Huevos color x12', 'Maple de 12 huevos color.', 3600, 60, ['Almacén', 'Ofertas'], 'huevos-color-x12.webp'],
  ['Huevos bio x6', 'Huevos de granjas al aire libre.', 2900, 30, ['Almacén'], 'huevos-bio-x6.jpg'],
  // Panadería
  ['Pan dulce France 400 g', 'Pan dulce con frutas.', 4200, 30, ['Panadería'], 'pan-dulce-france.jpg'],
  ['Pan dulce Bagley con frutas', 'Pan dulce con frutas y masa madre.', 4600, 25, ['Panadería'], 'pan-dulce-bagley.webp'],
  ['Pan dulce Arcor con chips', 'Pan dulce con chips de chocolate.', 4400, 25, ['Panadería'], 'pan-dulce-arcor-chips.jpg'],
  ['Pan dulce Pamela con chips', 'Pan dulce con chips de chocolate.', 4300, 20, ['Panadería'], 'pan-dulce-pamela.webp'],
  ['Budín Angiola vainilla', 'Budín sabor vainilla sin gluten.', 2200, 35, ['Panadería'], 'budin-angiola-vainilla.jpg'],
  // Limpieza
  ['Shampoo anticaída 180 ml', 'Shampoo anticaída.', 3800, 40, ['Limpieza'], 'shampoo-head-shoulders.webp'],
]

// Productos que ya existen, por nombre
const existingProducts = new Map((await get('/productos')).map((p) => [key(p.nombre), p]))
let createdProducts = 0
let uploadedPhotos = 0
for (const [nombre, descripcion, precio, cantidad, categorias, photo] of productos) {
  const existing = existingProducts.get(key(nombre))
  if (existing) {
    // Los ya cargados no se modifican, solo se le pone la foto si todavía no tiene
    if (photo && !existing.imagenUrl && (await uploadImage(existing.id, photo))) uploadedPhotos++
    continue
  }
  const product = await post('/productos', { nombre, descripcion, precio, cantidad, categorias: categorias.map((c) => cat[c]) })
  createdProducts++
  if (photo && (await uploadImage(product.id, photo))) uploadedPhotos++
}

// Métodos de envío y de pago: se crean solo los que no existen (por descripción)
async function createMissing(path, items) {
  const existing = new Set((await get(path)).map((item) => key(item.descripcion)))
  let created = 0
  for (const item of items) {
    if (existing.has(key(item.descripcion))) continue
    await post(path, item)
    created++
  }
  return created
}

const createdShipping = await createMissing('/metodos-envio', [
  { descripcion: 'Retiro en sucursal', costo: 0, requiereDireccion: false, tiempoEstimado: 'Disponible en el día' },
  { descripcion: 'Envío a domicilio', costo: 2500, requiereDireccion: true, tiempoEstimado: '24 a 48 hs' },
])
const createdPayments = await createMissing('/metodos-pago', [
  { descripcion: 'Efectivo' },
  { descripcion: 'Transferencia bancaria' },
])

console.log(
  `Listo. Nuevos: ${createdCategories} categorías, ${createdProducts} productos, ${createdShipping} métodos de envío, ${createdPayments} métodos de pago. Fotos subidas: ${uploadedPhotos}.`,
)