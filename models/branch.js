const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  name: String,      // Nombre de la sucursal
  address: String,   // Dirección de la sucursal
  active: {          // Estado de la sucursal (activa o no)
    type: Boolean,
    default: true,
  },
  createdAt: {       // Fecha de creación de la sucursal
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Branch', branchSchema);  // Aquí el 'Branch' es el nombre de la colección
