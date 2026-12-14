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

async function put(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
    body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`${path}: ${json.message}`)
  return json.data
}

// Para comparar nombres sin importar mayúsculas, tildes ni espacios de más
const key = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

// Categorías: guardamos el id de cada una por nombre (reusamos las que ya existen)
const nombresCategorias = ['Ofertas', 'Almacén', 'Bebidas', 'Lácteos', 'Frutas y verduras', 'Carnes', 'Limpieza', 'Panadería', 'Perfumería', 'Mascotas']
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

// Subcategorías: cada una cuelga de su categoría madre (también se reusan las que ya existen)
const subcategorias = {
  'Almacén': ['Arroz', 'Fideos y pastas', 'Galletitas', 'Aceites', 'Café y yerba'],
  'Bebidas': ['Gaseosas', 'Aguas', 'Jugos', 'Vinos y aperitivos'],
  'Lácteos': ['Leches', 'Yogures', 'Quesos'],
  'Frutas y verduras': ['Frutas', 'Verduras'],
  'Carnes': ['Carne vacuna', 'Pollo', 'Pescados', 'Embutidos'],
  'Limpieza': ['Papeles', 'Cuidado de la ropa', 'Lavavajillas', 'Lavandinas'],
  'Perfumería': ['Desodorantes', 'Cuidado del cabello', 'Higiene bucal', 'Afeitado', 'Protección femenina'],
}
for (const [madre, nombres] of Object.entries(subcategorias)) {
  for (const nombre of nombres) {
    const existingId = existingCategories.get(key(nombre))
    if (existingId !== undefined) {
      cat[nombre] = existingId
      continue
    }
    cat[nombre] = (await post('/categorias', { nombre, categoriaPadre: cat[madre] })).id
    createdCategories++
  }
}

// [nombre, descripcion, precio, stock, categorías, foto (opcional)]
const productos = [
  ['Arroz largo fino 1 kg', 'Arroz largo fino de grano suelto.', 1850, 60, ['Arroz', 'Ofertas'], 'arroz-molto-largo-fino-1kg.webp'],
  ['Fideos spaghetti 500 g', 'Fideos secos de sémola.', 1200, 80, ['Fideos y pastas'], 'fideos-matarazzo-tallarin-500g.webp'],
  ['Aceite de girasol 900 ml', 'Aceite de girasol para cocinar.', 3200, 40, ['Aceites'], 'aceite-girasol-natura.webp'],
  ['Yerba mate 1 kg', 'Yerba mate con palo.', 5400, 35, ['Café y yerba']],
  ['Azúcar 1 kg', 'Azúcar blanca refinada.', 1500, 70, ['Almacén'], 'azucar-ledesma-1kg.jpg'],
  ['Harina 000 1 kg', 'Harina de trigo para todo uso.', 1100, 90, ['Almacén'], 'harina-barbara-000-1kg.webp'],
  ['Galletitas dulces 300 g', 'Galletitas dulces rellenas.', 1700, 50, ['Galletitas'], 'galletitas-surtidas-300g.webp'],
  ['Gaseosa cola 2,25 L', 'Gaseosa sabor cola.', 3300, 45, ['Gaseosas', 'Ofertas'], 'coca-cola-original.webp'],
  ['Agua mineral 2 L', 'Agua mineral sin gas.', 1400, 100, ['Aguas'], 'agua-eco-de-los-andes.webp'],
  ['Cerveza lager 1 L', 'Cerveza rubia en botella retornable.', 2600, 30, ['Vinos y aperitivos']],
  ['Jugo de naranja 1 L', 'Jugo de naranja exprimido.', 1900, 25, ['Jugos'], 'jugo-naranja-citric-1l.webp'],
  ['Vino tinto malbec 750 ml', 'Vino tinto malbec mendocino.', 6800, 0, ['Vinos y aperitivos'], 'vino-tinto-canciller-blend.png'],
  ['Leche entera 1 L', 'Leche entera larga vida.', 1600, 120, ['Leches', 'Ofertas'], 'leche-entera-serenisima-1l.webp'],
  ['Yogur natural 1 kg', 'Yogur natural firme.', 2100, 30, ['Yogures'], 'yogur-gandara-natural.jpg'],
  ['Queso cremoso 1 kg', 'Queso cremoso para fundir.', 9500, 20, ['Quesos'], 'queso-cremon.jpg'],
  ['Manteca 200 g', 'Manteca de primera calidad.', 2800, 40, ['Lácteos']],
  ['Manzana roja 1 kg', 'Manzana roja fresca.', 2400, 50, ['Frutas'], 'manzana-roja.webp'],
  ['Banana 1 kg', 'Banana madura de estación.', 2100, 50, ['Frutas'], 'banana.webp'],
  ['Tomate redondo 1 kg', 'Tomate redondo para ensalada.', 2900, 40, ['Verduras'], 'tomate-redondo.webp'],
  ['Papa 1 kg', 'Papa blanca lavada.', 1300, 80, ['Verduras'], 'papa.jpg'],
  ['Asado 1 kg', 'Tira de asado fresca.', 12900, 25, ['Carne vacuna'], 'asado.webp'],
  ['Pechuga de pollo 1 kg', 'Pechuga de pollo sin hueso.', 7800, 30, ['Pollo', 'Ofertas'], 'pechuga-pollo.jpg'],
  ['Carne picada 1 kg', 'Carne picada común.', 8900, 30, ['Carne vacuna'], 'carne-picada.webp'],
  ['Detergente 750 ml', 'Detergente para vajilla.', 2300, 60, ['Lavavajillas', 'Ofertas'], 'detergente-primer-precio-750ml.webp'],
  ['Lavandina 1 L', 'Lavandina concentrada.', 1200, 70, ['Lavandinas'], 'lavandina-ayudin-clasica-1l.webp'],
  ['Papel higiénico x4', 'Papel higiénico doble hoja.', 3600, 55, ['Papeles'], 'papel-higienico-campanita-texturado-x4.webp'],
  ['Pan lactal 500 g', 'Pan lactal blanco en rodajas.', 2700, 35, ['Panadería'], 'pan-lactal-bimbo-blanco.webp'],
  ['Medialunas x6', 'Medialunas de manteca.', 3200, 20, ['Panadería', 'Ofertas'], 'medialunas-manteca.webp'],
  ['Pan para hamburguesas x4', 'Panes con semillas.', 2500, 30, ['Panadería']],
  // Lácteos
  ['Yogur firme vainilla Ilolay 190 g', 'Yogur firme sabor vainilla.', 900, 60, ['Yogures'], 'yogur-ilolay-vainilla.webp'],
  ['Yogur cremoso frutilla Tregar', 'Yogur cremoso sabor frutilla.', 850, 55, ['Yogures'], 'yogur-tregar-cremoso-frutilla.webp'],
  ['Yogur frutilla Cremigal', 'Yogur sabor frutilla.', 800, 50, ['Yogures', 'Ofertas'], 'yogur-cremigal-frutilla.png'],
  ['Batido proteico Ser Pro+ vainilla caramel', 'Batido con 15 g de proteína.', 2300, 25, ['Yogures'], 'batido-ser-pro-vainilla.jpg'],
  ['Leche liviana 1 L', 'Leche parcialmente descremada larga vida.', 1650, 90, ['Leches'], 'leche-liviana-serenisima-1l.webp'],
  ['Leche proteica 1 L', 'Leche con alto contenido de proteína.', 2900, 20, ['Leches'], 'leche-proteica-serenisima.png'],
  ['Leche entera Tregar 1 L', 'Leche entera larga vida.', 1500, 100, ['Leches'], 'leche-tregar-entera.jpg'],
  ['Queso untable Finlandia clásico 290 g', 'Queso crema untable.', 3100, 40, ['Quesos'], 'queso-untable-finlandia-clasico.webp'],
  ['Queso untable Finlandia light 290 g', 'Queso crema untable light.', 3100, 35, ['Quesos'], 'queso-untable-finlandia-light.jpg'],
  ['Queso untable Finlandia más liviano 290 g', 'Queso crema untable con menos grasa.', 3100, 30, ['Quesos'], 'queso-untable-finlandia-mas-liviano.jpg'],
  ['Queso rallado reggianito 130 g', 'Queso rallado tipo reggianito.', 2400, 45, ['Quesos'], 'queso-rallado-serenisima.jpg'],
  ['Queso gouda 500 g', 'Queso gouda en cuña.', 6900, 15, ['Quesos'], 'queso-gouda.jpg'],
  // Carnes
  ['Bife de costilla 1 kg', 'Bife de costilla fresco.', 11800, 20, ['Carne vacuna'], 'bife-costilla.jpg'],
  ['Cuadril 1 kg', 'Cuadril fresco para horno o parrilla.', 10900, 20, ['Carne vacuna'], 'cuadril.jpg'],
  ['Chorizo 1 kg', 'Chorizo fresco.', 6500, 30, ['Embutidos', 'Ofertas'], 'chorizo.webp'],
  ['Salchichas Swift x6', 'Salchichas tipo viena.', 2800, 40, ['Embutidos'], 'salchichas-swift.png'],
  ['Salchichas Paladini x6', 'Salchichas tipo viena.', 2700, 35, ['Embutidos'], 'salchichas-paladini-x6.jpeg'],
  ['Pata y muslo de pollo 1 kg', 'Pata y muslo de pollo fresco.', 4200, 40, ['Pollo'], 'pata-muslo-pollo.jpg'],
  ['Milanesas 1 kg', 'Milanesas rebozadas listas para cocinar.', 7400, 25, ['Carne vacuna'], 'milanesas.jpg'],
  // Bebidas
  ['Vino rosado Colón', 'Vino rosado.', 4200, 30, ['Vinos y aperitivos'], 'vino-rosado-colon.webp'],
  ['Vino blanco dulce', 'Vino blanco dulce.', 4500, 30, ['Vinos y aperitivos'], 'vino-blanco-dulce.webp'],
  ['Vino tinto 1,5 L', 'Vino tinto en botella de 1,5 litros.', 7800, 20, ['Vinos y aperitivos'], 'vino-tinto-magnum.jpg'],
  ['Aperitivo Gancia', 'Aperitivo Gancia.', 5600, 25, ['Vinos y aperitivos'], 'gancia.webp'],
  ['Vermut Carpano Rosso 950 ml', 'Vermut rosso.', 9800, 15, ['Vinos y aperitivos'], 'vermut-carpano-rosso.webp'],
  ['Vermut Cinzano Rosso 1 L', 'Vermut rosso.', 6400, 20, ['Vinos y aperitivos'], 'vermut-cinzano-rosso.webp'],
  ['Vermut Primmo', 'Vermut con botánicos de altura.', 6900, 20, ['Vinos y aperitivos'], 'vermut-primmo.webp'],
  // Almacén
  ['Aceite de girasol Legítimo 1,5 L', 'Aceite de girasol para cocinar.', 3300, 50, ['Aceites'], 'aceite-girasol-legitimo.webp'],
  ['Aceite de girasol Cocinero 1,5 L', 'Aceite de girasol para cocinar.', 3500, 45, ['Aceites'], 'aceite-girasol-cocinero.png'],
  ['Aceite de girasol 5 L', 'Aceite de girasol en bidón de 5 litros.', 11500, 15, ['Aceites'], 'aceite-girasol-5l.jpg'],
  ['Aceite de oliva Cocinero 500 ml', 'Aceite de oliva.', 7200, 30, ['Aceites'], 'aceite-oliva-cocinero.jpg'],
  ['Aceite de oliva Viridian clásico', 'Aceite de oliva extra virgen.', 8900, 20, ['Aceites'], 'aceite-oliva-viridian.webp'],
  ['Café instantáneo Nescafé Gold', 'Café instantáneo en frasco.', 9500, 25, ['Café y yerba'], 'cafe-nescafe-gold.jpg'],
  ['Café La Virginia clásico 250 g', 'Café tostado molido.', 4800, 40, ['Café y yerba'], 'cafe-la-virginia-clasico.jpg'],
  ['Café La Virginia intenso 250 g', 'Café tostado molido, 100% arábica.', 5200, 35, ['Café y yerba'], 'cafe-la-virginia-intenso.jpg'],
  ['Café La Virginia espresso 250 g', 'Café tostado molido para máquina.', 5400, 30, ['Café y yerba'], 'cafe-la-virginia-espresso.jpg'],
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
  // ----- Productos agregados con las fotos nuevas -----
  // Almacén
  ['Fideos caracoles Marolio 500 g', 'Fideos secos tipo caracol.', 950, 70, ['Fideos y pastas', 'Ofertas'], 'fideos-marolio-caracoles-500g.webp'],
  ['Fideos codos Molto 500 g', 'Fideos secos tipo codo.', 1100, 60, ['Fideos y pastas'], 'fideos-molto-codos-500g.webp'],
  ['Fideos tallarín Don Vicente 500 g', 'Tallarines amasados con huevo.', 2800, 30, ['Fideos y pastas'], 'fideos-don-vicente-tallarin-500g.webp'],
  ['Fideos frescos Día 500 g', 'Fideos frescos al huevo.', 2300, 25, ['Fideos y pastas'], 'fideos-frescos-dia-500g.webp'],
  ['Ravioles cuatro quesos Día 1 kg', 'Ravioles frescos rellenos de cuatro quesos.', 5900, 20, ['Fideos y pastas'], 'ravioles-dia-cuatro-quesos-1kg.webp'],
  ['Ravioles de pollo y espinaca Día 1 kg', 'Ravioles frescos de pollo y espinaca.', 5900, 20, ['Fideos y pastas'], 'ravioles-dia-pollo-espinaca-1kg.webp'],
  ['Ravioles de ricota Día 500 g', 'Ravioles frescos de ricota.', 3400, 25, ['Fideos y pastas'], 'ravioles-dia-ricota-500g.webp'],
  ['Ravioles cuatro quesos La Italiana 1 kg', 'Ravioles frescos de cuatro quesos.', 6400, 15, ['Fideos y pastas'], 'ravioles-la-italiana-cuatro-quesos-1kg.webp'],
  ['Capeletis Orali 500 g', 'Capeletis rellenos de carne y espinaca.', 3400, 20, ['Fideos y pastas'], 'capeletis-orali-500g.webp'],
  ['Ñoquis de papa La Salteña 900 g', 'Ñoquis de papa, pack familiar.', 4200, 20, ['Fideos y pastas'], 'noquis-la-saltena-900g.webp'],
  ['Arroz Gallo Oro 500 g', 'Arroz parboil que no se pasa.', 2100, 40, ['Arroz'], 'arroz-gallo-oro-500g.webp'],
  ['Arroz Lucchetti largo fino 500 g', 'Arroz largo fino.', 1500, 50, ['Arroz'], 'arroz-lucchetti-largo-fino-500g.webp'],
  ['Arroz Lucchetti no se pasa 1 kg', 'Arroz parboil que no se pasa ni se pega.', 2900, 35, ['Arroz'], 'arroz-lucchetti-no-se-pasa-1kg.webp'],
  ['Harina 0000 Pureza 1 kg', 'Harina de trigo ultra refinada.', 1300, 60, ['Almacén'], 'harina-pureza-0000-1kg.webp'],
  ['Tomate triturado orgánico en frasco', 'Tomate triturado orgánico.', 2500, 30, ['Almacén'], 'tomate-triturado-frasco.webp'],
  ['Puré de tomate De la Huerta 520 g', 'Puré de tomate en caja.', 1300, 60, ['Almacén', 'Ofertas'], 'pure-tomate-de-la-huerta-520g.webp'],
  ['Café molido Starbucks House Blend 250 g', 'Café tostado molido, tueste medio.', 9900, 15, ['Café y yerba'], 'cafe-starbucks-house-blend-250g.webp'],
  ['Cápsulas Starbucks Caramel Macchiato x12', 'Cápsulas compatibles con Dolce Gusto.', 11900, 10, ['Café y yerba'], 'capsulas-starbucks-caramel-macchiato.webp'],
  ['Galletitas Pepas Trío 1 kg', 'Pepas con membrillo.', 4900, 25, ['Galletitas'], 'galletitas-pepas-trio-1kg.webp'],
  ['Galletitas Pepas 3 sabores 300 g', 'Pepas surtidas de tres sabores.', 1300, 40, ['Galletitas', 'Ofertas'], 'galletitas-pepas-tres-sabores-300g.webp'],
  ['Galletitas Surtido Bagley', 'Surtido de galletitas dulces.', 3900, 30, ['Galletitas'], 'galletitas-surtido-bagley.webp'],
  ['Galletitas Paseo mini salvado 300 g', 'Galletitas de salvado.', 1900, 35, ['Galletitas'], 'galletitas-paseo-mini-salvado-300g.webp'],
  ['Galletitas Morochitas con cacao', 'Galletitas dulces con cacao.', 1200, 40, ['Galletitas'], 'galletitas-morochitas-cacao.webp'],
  ['Galletitas Chocolinas 170 g', 'Galletitas de chocolate.', 1500, 50, ['Galletitas'], 'galletitas-chocolinas-170g.webp'],
  ['Galletitas Traviata pack x3', 'Crackers de agua, pack familiar.', 3300, 30, ['Galletitas'], 'galletitas-traviata-x3.webp'],
  ['Galletitas Anillitos Lara 1 kg', 'Anillitos dulces.', 4300, 20, ['Galletitas'], 'galletitas-anillitos-lara-1kg.webp'],
  ['Galletitas Camet sin sal', 'Galletitas de agua sin sal agregada.', 1800, 30, ['Galletitas'], 'galletitas-camet-sin-sal.webp'],
  ['Galletitas Criollitas pack x3', 'Galletitas de agua, pack familiar.', 3100, 30, ['Galletitas'], 'galletitas-criollitas-x3.webp'],
  ['Galletitas Porteñitas 130 g', 'Galletitas dulces de hojaldre.', 1400, 35, ['Galletitas'], 'galletitas-portenitas-130g.webp'],
  ['Sconcitos 9 de Oro 200 gr', 'Galletitas tipo scon.', 1500, 15, ['Galletitas'], 'sconcitos-9-de-oro-200g.webp'],
  // Bebidas
  ['Coca-Cola lata 220 ml x6', 'Gaseosa cola en lata, pack x6.', 5400, 30, ['Gaseosas'], 'coca-cola-lata-220ml-x6.webp'],
  ['Coca-Cola 500 ml x12', 'Gaseosa cola en botella, pack x12.', 14500, 15, ['Gaseosas'], 'coca-cola-500ml-x12.webp'],
  ['Coca-Cola sabor liviano 500 ml', 'Gaseosa cola sin azúcar.', 1600, 40, ['Gaseosas'], 'coca-cola-sabor-liviano.webp'],
  ['Sprite lima limón 2,25 L', 'Gaseosa lima limón.', 3100, 35, ['Gaseosas'], 'sprite-2-25l.webp'],
  ['Pepsi cero azúcar lata', 'Gaseosa cola sin azúcar en lata.', 1100, 50, ['Gaseosas'], 'pepsi-cero-lata.webp'],
  ['Pepsi cero azúcar 1,5 L', 'Gaseosa cola sin azúcar.', 2400, 35, ['Gaseosas'], 'pepsi-cero-1-5l.webp'],
  ['Agua mineral Benedictino 1,5 L', 'Agua mineral sin gas.', 1300, 60, ['Aguas'], 'agua-benedictino-1-5l.webp'],
  ['Agua mineral Glaciar 6,3 L', 'Agua mineral sin gas en bidón.', 3600, 25, ['Aguas'], 'agua-glaciar-6-3l.webp'],
  ['Agua con gas Eco de los Andes 500 cc', 'Agua mineral de manantial con gas.', 1500, 20, ['Aguas'], 'agua-con-gas-eco-de-los-andes-500cc.webp'],
  ['Jugo de naranja Citric con pulpa', 'Jugo de naranja 100% exprimido.', 4200, 20, ['Jugos'], 'jugo-naranja-citric-pulpa.webp'],
  // Lácteos
  ['Arroz con leche Tregar 180 g', 'Postre de arroz con leche.', 1100, 40, ['Lácteos'], 'arroz-con-leche-tregar-180g.webp'],
  ['Yogur bebible Dahi vainilla', 'Yogur bebible descremado.', 1600, 30, ['Yogures'], 'yogur-bebible-dahi-vainilla.webp'],
  ['Yogur bebible Ser frutilla 190 g', 'Yogur bebible con probióticos.', 900, 50, ['Yogures'], 'yogur-bebible-ser-frutilla.webp'],
  ['Yogur bebible Milkaut frutilla 1,2 kg', 'Yogur bebible sabor frutilla.', 2600, 30, ['Yogures', 'Ofertas'], 'yogur-bebible-milkaut-frutilla-1-2kg.webp'],
  ['Yogurísimo griego bebible frutilla 900 g', 'Yogur griego bebible con probióticos.', 3900, 20, ['Yogures'], 'yogurisimo-griego-frutilla-900g.webp'],
  ['Queso sardo 1 kg', 'Queso duro para rallar.', 11500, 10, ['Quesos'], 'queso-sardo.webp'],
  // Frutas y verduras
  ['Brócoli por unidad', 'Brócoli fresco.', 1800, 30, ['Verduras'], 'brocoli.webp'],
  ['Lechuga romana por unidad', 'Lechuga romana fresca.', 1500, 30, ['Verduras'], 'lechuga-romana.webp'],
  ['Ananá por unidad', 'Ananá fresco.', 3500, 20, ['Frutas'], 'anana.webp'],
  ['Sandía 1 kg', 'Sandía de estación.', 900, 40, ['Frutas'], 'sandia.webp'],
  ['Manzana verde 1 kg', 'Manzana verde fresca.', 2600, 40, ['Frutas'], 'manzana-verde.webp'],
  ['Naranja para jugo 1 kg', 'Naranja jugosa de estación.', 1800, 50, ['Frutas', 'Ofertas'], 'naranja-jugo.webp'],
  // Carnes
  ['Vacío 1 kg', 'Vacío fresco para parrilla.', 11900, 20, ['Carne vacuna'], 'vacio.webp'],
  ['Filet de merluza rebozado 1 kg', 'Filet de merluza rebozado.', 7900, 20, ['Pescados'], 'filet-merluza-rebozado.webp'],
  ['Atún rojo 1 kg', 'Lomo de atún fresco.', 19500, 8, ['Pescados'], 'atun-rojo.webp'],
  ['Pescado entero 1 kg', 'Pescado fresco entero.', 9500, 10, ['Pescados'], 'pescado-entero.webp'],
  // Panadería
  ['Pan Artesano Bimbo masa madre', 'Pan de masa madre en rodajas.', 3900, 20, ['Panadería'], 'pan-artesano-bimbo.webp'],
  ['Pan de molde con semillas 600 g', 'Pan multicereal tipo artesanal.', 3600, 20, ['Panadería'], 'pan-de-molde-semillas-600g.webp'],
  ['Pan francés 1 kg', 'Pan francés del día.', 2800, 30, ['Panadería'], 'pan-frances.webp'],
  ['Bizcochos de grasa 500 g', 'Bizcochos de grasa del día.', 2500, 25, ['Panadería'], 'bizcochos-de-grasa.webp'],
  // Limpieza
  ['Detergente Cif Active Gel limón 750 ml', 'Detergente para vajilla concentrado.', 3600, 40, ['Lavavajillas'], 'detergente-cif-active-gel-limon-750ml.webp'],
  ['Detergente Cif Bioactive limón verde', 'Detergente para vajilla desengrasante.', 3200, 40, ['Lavavajillas'], 'detergente-cif-bioactive-limon-verde.webp'],
  ['Detergente Cif Active Gel repuesto 400 ml', 'Repuesto económico de detergente.', 2700, 40, ['Lavavajillas', 'Ofertas'], 'detergente-cif-active-gel-repuesto-400ml.webp'],
  ['Lavandina en gel Ayudín Expert', 'Lavandina en gel con limpiador.', 2600, 35, ['Lavandinas'], 'lavandina-gel-ayudin-expert.webp'],
  ['Lavandina Ayudín clásica 2 L', 'Lavandina común.', 2100, 40, ['Lavandinas'], 'lavandina-ayudin-clasica-2l.webp'],
  ['Jabón líquido Zorro clásico', 'Jabón líquido para ropa, doypack.', 4800, 30, ['Cuidado de la ropa'], 'jabon-liquido-zorro-clasico.webp'],
  ['Jabón líquido Tide original', 'Jabón líquido para ropa.', 15900, 10, ['Cuidado de la ropa'], 'jabon-liquido-tide-original.webp'],
  ['Jabón líquido Skip para diluir 500 ml', 'Concentrado para diluir, rinde 3 L.', 6900, 25, ['Cuidado de la ropa'], 'jabon-liquido-skip-para-diluir-500ml.webp'],
  ['Rollo de cocina Campanita x3', 'Rollo de cocina, 50 paños.', 2900, 40, ['Papeles'], 'rollo-cocina-campanita-x3.webp'],
  ['Rollo de cocina Soft Paper x3', 'Rollo de cocina doble hoja.', 2400, 40, ['Papeles'], 'rollo-cocina-soft-paper-x3.webp'],
  ['Rollo de cocina Elegante x3', 'Rollo de cocina súper absorbente.', 2600, 40, ['Papeles'], 'rollo-cocina-elegante-x3.webp'],
  ['Papel higiénico Higienol x4', 'Papel higiénico, rollos de 50 m.', 3200, 45, ['Papeles'], 'papel-higienico-higienol-x4.webp'],
  ['Papel higiénico Campanita Soft Plus XL x4', 'Papel higiénico de 80 m.', 3900, 35, ['Papeles'], 'papel-higienico-campanita-soft-plus-x4.webp'],
  // Perfumería
  ['Shampoo Sedal Crema Balance', 'Shampoo para cabello seco.', 3500, 30, ['Cuidado del cabello'], 'shampoo-sedal-crema-balance.webp'],
  ['Acondicionador Plusbelle brillo 1 L', 'Acondicionador con ceramidas.', 3400, 25, ['Cuidado del cabello'], 'acondicionador-plusbelle-brillo-1l.webp'],
  ['Jabón de tocador Dove original 90 g', 'Jabón en barra humectante.', 1700, 50, ['Perfumería'], 'jabon-dove-original-90g.webp'],
  ['Jabón de tocador Dove original x3', 'Pack de 3 jabones en barra.', 4600, 30, ['Perfumería', 'Ofertas'], 'jabon-dove-original-x3.webp'],
  ['Pasta dental Colgate Triple Acción 90 g', 'Pasta dental con flúor.', 2100, 50, ['Higiene bucal'], 'pasta-dental-colgate-triple-accion.webp'],
  ['Pasta dental Colgate máxima protección anticaries 90 g', 'Pasta dental con calcio.', 1700, 50, ['Higiene bucal'], 'pasta-dental-colgate-anticaries-90g.webp'],
  ['Desodorante Dove original aerosol', 'Antitranspirante en aerosol.', 3900, 30, ['Desodorantes'], 'desodorante-dove-original-aerosol.webp'],
  ['Desodorante en gel Secret algodón 45 g', 'Antitranspirante en gel.', 5200, 20, ['Desodorantes'], 'desodorante-secret-gel-algodon-45g.webp'],
  ['Desodorante Rexona Men Invisible aerosol', 'Antitranspirante en aerosol.', 3900, 30, ['Desodorantes'], 'desodorante-rexona-men-invisible.webp'],
  ['Desodorante Rexona barra powder 50 g', 'Antitranspirante en barra.', 3700, 25, ['Desodorantes'], 'desodorante-rexona-barra-powder.webp'],
  ['Desodorante Rexona Nutritive barra', 'Antitranspirante en barra.', 3700, 25, ['Desodorantes'], 'desodorante-rexona-nutritive-barra.webp'],
  ['Desodorante Axe Marine aerosol', 'Desodorante en aerosol.', 4200, 30, ['Desodorantes'], 'desodorante-axe-marine.webp'],
  ['Desodorante para pies Rexona Efficient', 'Antitranspirante para pies.', 4600, 20, ['Desodorantes'], 'desodorante-pies-rexona-efficient.webp'],
  ['Talco Algabo clásico 180 g', 'Talco hipoalergénico.', 2900, 25, ['Perfumería'], 'talco-algabo-clasico-180g.webp'],
  ['Toallitas femeninas Nosotras clásica x16', 'Toallitas con caléndula.', 2600, 35, ['Protección femenina'], 'toallitas-nosotras-clasica-x16.webp'],
  ['Toallitas femeninas Always Xtra x8', 'Toallitas doble protección.', 1900, 35, ['Protección femenina'], 'toallitas-always-xtra-x8.webp'],
  ['Toallitas femeninas Lina normal con alas x8', 'Toallitas anatómicas.', 1700, 35, ['Protección femenina'], 'toallitas-lina-normal-x8.webp'],
  ['Máquina de afeitar Gillette Mach3 Sensitive', 'Máquina de afeitar con repuesto.', 9900, 15, ['Afeitado'], 'afeitadora-gillette-mach3-sensitive.webp'],
  ['Afeitadoras Gillette Prestobarba3 x4', 'Afeitadoras descartables.', 8900, 20, ['Afeitado'], 'afeitadoras-gillette-prestobarba3-x4.webp'],
  ['Afeitadoras Gillette Prestobarba3 Sensitive x2', 'Afeitadoras descartables para piel sensible.', 5400, 20, ['Afeitado'], 'afeitadoras-gillette-prestobarba3-sensitive-x2.webp'],
  ['Afeitadora Gillette Prestobarba Ultragrip mujer', 'Afeitadora descartable.', 1900, 30, ['Afeitado'], 'afeitadora-gillette-prestobarba-mujer.webp'],
  // Mascotas
  ['Alimento para gatos Raza pescado 10 kg', 'Alimento balanceado para gatos.', 32000, 8, ['Mascotas'], 'alimento-gatos-raza-pescado-10kg.webp'],
  ['Alimento para gatos Whiskas pescado', 'Alimento balanceado para gatos adultos.', 9800, 15, ['Mascotas'], 'alimento-gatos-whiskas-pescado.webp'],
]

// Productos que ya existen, por nombre
const existingProducts = new Map((await get('/productos')).map((p) => [key(p.nombre), p]))
let createdProducts = 0
let updatedProducts = 0
let uploadedPhotos = 0
for (const [nombre, descripcion, precio, cantidad, categorias, photo] of productos) {
  const existing = existingProducts.get(key(nombre))
  if (existing) {
    // Los ya cargados no se pisan: solo se completa lo que les falta.
    // Categorías: se agregan las del seed que no tenga (no se le quita ninguna).
    const actuales = existing.categorias.map((c) => c.id)
    const faltantes = categorias.map((c) => cat[c]).filter((id) => !actuales.includes(id))
    if (faltantes.length > 0) {
      await put(`/productos/${existing.id}`, { categorias: [...actuales, ...faltantes] })
      updatedProducts++
    }
    // Foto: solo si todavía no tiene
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
  `Listo. Nuevos: ${createdCategories} categorías, ${createdProducts} productos (${updatedProducts} existentes con categorías nuevas), ${createdShipping} métodos de envío, ${createdPayments} métodos de pago. Fotos subidas: ${uploadedPhotos}.`,
)