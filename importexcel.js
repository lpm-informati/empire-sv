require('dotenv').config();
const mongoose = require('mongoose');
const xlsx = require('xlsx');

// --- CONFIGURACIÓN ---
// 1. ¡IMPORTANTE! Pon aquí la ruta completa y exacta de tu archivo Excel actualizado.
//    Recuerda usar doble barra invertida (\\) si estás en Windows.
const RUTA_ARCHIVO_EXCEL = 'C:\\Users\\infor\\Downloads\\productos-17-10.xlsx'; // <-- VERIFICA ESTA RUTA

// 2. Nombre de la colección que vamos a sobrescribir.
const NOMBRE_COLECCION = 'POSProducts';
// --------------------


// Schema de Producto (debe coincidir con el schema de tu server.js)
const productoSchema = new mongoose.Schema({
    title: String, 
    cost: String, 
    ProductGroup: String, // Asegúrate de que el campo coincida con el encabezado de tu Excel
    champa_unidad: Number, 
    champa_mayor: Number,
    vinculo_unidad: Number, 
    vinculo_mayor: Number, 
    pagina_unidad: Number,
    pagina_mayor: Number, 
    description: String, 
    category: String, // Mantenemos 'category' por si lo usas en otro lado, pero 'ProductGroup' es el clave ahora
    champa_stock: Number, 
    vinculo_stock: Number, 
    img: String,
    gastronomicos_unidad: { type: Number, default: 0 },
    gastronomicos_stock: { type: Number, default: 0 }
});

// Modelo que apunta a la colección que vamos a actualizar
const ProductoNuevo = mongoose.model('ProductoNuevo', productoSchema, NOMBRE_COLECCION);

// Función principal para ejecutar el proceso
async function importarDatos() {
    try {
        console.log('Iniciando proceso de importación...');
        console.log('Conectando a MongoDB...');
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Conexión exitosa a MongoDB.');

        console.log(`Leyendo archivo Excel desde: ${RUTA_ARCHIVO_EXCEL}`);
        const workbook = xlsx.readFile(RUTA_ARCHIVO_EXCEL);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const datosDesdeExcel = xlsx.utils.sheet_to_json(worksheet);
        console.log(`✅ Archivo leído. Se encontraron ${datosDesdeExcel.length} productos.`);

        console.log(`Borrando todos los datos existentes en la colección "${NOMBRE_COLECCION}"...`);
        const deleteResult = await ProductoNuevo.deleteMany({});
        console.log(`✅ ${deleteResult.deletedCount} documentos fueron borrados.`);

        console.log('Insertando los nuevos productos del Excel...');
        await ProductoNuevo.insertMany(datosDesdeExcel);
        console.log(`✅ ¡Éxito! ${datosDesdeExcel.length} productos fueron insertados en "${NOMBRE_COLECCION}".`);

    } catch (error) {
        console.error('❌ ERROR DURANTE EL PROCESO:', error);
    } finally {
        console.log('Cerrando conexión a MongoDB...');
        await mongoose.disconnect();
        console.log('✅ Proceso finalizado.');
    }
}

// Ejecutar la función principal
importarDatos();