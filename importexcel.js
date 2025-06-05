require('dotenv').config();
const mongoose = require('mongoose');
const xlsx = require('xlsx');
const fs = require('fs');

// Conexión a MongoDB
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('Conectado a MongoDB'))
  .catch(err => console.error('Error de conexión:', err));

// Ruta del archivo Excel
const excelFile = 'C:\\Users\\infor\\POS\\Back\\Precios Vinculo.xlsx'; // Cambia esto a la ruta real

// Leer archivo Excel
const workbook = xlsx.readFile(excelFile);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Convertir a JSON, usando la primera fila como encabezados
const data = xlsx.utils.sheet_to_json(worksheet);

// Definir el esquema dinámico según los campos del Excel
const keys = Object.keys(data[0]); // Asumimos que todos los objetos tienen las mismas claves
const schemaFields = {};
keys.forEach(key => {
    schemaFields[key] = mongoose.Schema.Types.Mixed; // Permite cualquier tipo de dato
});

const dynamicSchema = new mongoose.Schema(schemaFields);
const ModeloExcel = mongoose.model('ModeloExcel', dynamicSchema, 'POSprTest'); // Cambia el nombre de la colección

// Insertar los datos
ModeloExcel.insertMany(data)
    .then(() => {
        console.log('Datos importados correctamente');
        mongoose.disconnect();
    })
    .catch(err => {
        console.error('Error al insertar los datos:', err);
        mongoose.disconnect();
    });
