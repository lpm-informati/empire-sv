require('dotenv').config();
const mongoose = require('mongoose');
const xlsx = require('xlsx');

// --- CONFIGURACIÓN ---
// 1. Pon la ruta completa y exacta de tu archivo Excel.
//    Recuerda usar doble barra invertida (\\) en Windows.
const RUTA_ARCHIVO_EXCEL = "C:\\Users\\infor\\Downloads\\productos-17-10.xlsx";

// 2. Nombre de la nueva colección donde se guardarán los productos.
const NOMBRE_NUEVA_COLECCION = 'POSProducts';
// --------------------


// Schema de Producto (debe ser idéntico al que usará tu aplicación)
const productoSchema = new mongoose.Schema({
    title: String, 
    cost: String, 
    champa_unidad: Number, 
    champa_mayor: Number,
    vinculo_unidad: Number, 
    vinculo_mayor: Number, 
    pagina_unidad: Number,
    pagina_mayor: Number, 
    description: String, 
    category: String,
    champa_stock: Number, 
    vinculo_stock: Number, 
    img: String,
    gastronomicos_unidad: { type: Number, default: 0 },
    gastronomicos_stock: { type: Number, default: 0 }
});

// Modelo que apunta a la nueva colección
const ProductoNuevo = mongoose.model('ProductoNuevo', productoSchema, NOMBRE_NUEVA_COLECCION);

// Función principal asíncrona para usar await
async function importarDatos() {
    try {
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

        console.log(`Borrando datos existentes en la colección "${NOMBRE_NUEVA_COLECCION}"...`);
        const deleteResult = await ProductoNuevo.deleteMany({});
        console.log(`✅ ${deleteResult.deletedCount} documentos borrados.`);

        console.log('Insertando nuevos productos...');
        await ProductoNuevo.insertMany(datosDesdeExcel);
        console.log(`✅ ¡Éxito! ${datosDesdeExcel.length} productos fueron insertados en "${NOMBRE_NUEVA_COLECCION}".`);

    } catch (error) {
        console.error('❌ ERROR DURANTE EL PROCESO:', error);
    } finally {
        console.log('Cerrando conexión a MongoDB...');
        await mongoose.disconnect();
        console.log('✅ Conexión cerrada.');
    }
}

// Ejecutar la función
importarDatos();