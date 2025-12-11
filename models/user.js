const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: String,
  email: { 
    type: String, 
    unique: true,
    required: true // Es buena práctica marcar los campos esenciales como requeridos
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'caja' // Establecemos 'caja' como rol por defecto
  },
  // ✅ NUEVO CAMPO AÑADIDO
  assignedBranch: {
    type: String,
    required: false // No es obligatorio, especialmente para los administradores
  }
});

module.exports = mongoose.model('User', userSchema);