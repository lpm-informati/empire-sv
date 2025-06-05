require('dotenv').config();
const mongoose = require('mongoose');
const xlsx = require('xlsx');

// Conectar a MongoDB Atlas
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Conectado a MongoDB Atlas"))
  .catch(err => console.error("Error de conexión:", err));

// Definir el esquema del producto (ajústalo según las columnas de tu Excel)
const productoSchema = new mongoose.Schema({
    title: String,
    description: String,
    preciomayor: Number,
    preciounidad: Number,
    image: String
});

const Producto = mongoose.model('Producto', productoSchema, 'PRODUCTOS');

// Función para leer el archivo Excel y cargar los datos a MongoDB
const importarDesdeExcel = async (filePath) => {
    try {
        // Leer el archivo Excel
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0]; // Tomar la primera hoja
        const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]); // Convertir a JSON

        // Insertar los documentos en la base de datos
        await Producto.insertMany(data);
        console.log("Datos importados correctamente");

        // Cerrar la conexión
        mongoose.connection.close();
    } catch (error) {
        console.error("Error al importar datos:", error);
    }
};

// Llamar a la función con la ruta del archivo Excel
importarDesdeExcel("C:\\Users\\infor\\Desktop\\productos.xlsx");
