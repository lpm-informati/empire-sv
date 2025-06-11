require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const xlsx = require('xlsx');
const nodemailer = require("nodemailer");
const jwt = require('jsonwebtoken');

// === 1. IMPORTAMOS MODELOS Y RUTAS ===
// Importamos tu modelo de usuario existente. ¡Esta es la clave!
const User = require('./models/user'); 
const facturaRoutes = require('./routes/api/factura');
const authRoutes = require('./routes/api/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Configuración de fecha
const now = new Date();
const formattedDate = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;

// === 2. MIDDLEWARES ===
// Configuración de CORS
app.use(cors({
  origin: ['http://localhost:3000', 'https://tu-frontend-en-produccion.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Middlewares para parsear el body de las peticiones
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware de autenticación para proteger rutas
const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ msg: 'No hay token, autorización denegada' });
  }
  
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ msg: 'Formato de token no válido' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token no es válido' });
  }
};

// === 3. RUTAS ===
// Rutas de autenticación y otras
app.use('/api/auth', authRoutes);
app.use('/api/factura', facturaRoutes);

// --- NUEVA RUTA PROTEGIDA PARA OBTENER EL PERFIL ---
app.get('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    // Busca al usuario usando el ID del token y tu modelo 'User' importado
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }
    res.json(user); // Devuelve los datos del usuario
  } catch (err) {
    console.error("Error en /api/auth/profile:", err.message);
    res.status(500).send('Error del Servidor');
  }
});


// === 4. CONEXIÓN A LA BASE DE DATOS ===
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Conectado a MongoDB Atlas"))
  .catch(err => console.error("Error de conexión:", err));


// === 5. DEFINICIÓN DE OTROS MODELOS Y RUTAS (Tu código original) ===

// Modelo de Producto y sus rutas
const Producto = mongoose.model('Producto', new mongoose.Schema({
    title: String, cost: String, champa_unidad: Number, champa_mayor: Number,
    vinculo_unidad: Number, vinculo_mayor: Number, pagina_unidad: Number,
    pagina_mayor: Number, description: String, category: String,
    champa_stock: Number, vinculo_stock: Number, img: String
}), 'POSprTest');

app.get('/POSprTest', async (req, res) => { /* ...tu código... */ });
app.put('/POSprTest/:id', async (req, res) => { /* ...tu código... */ });
app.delete('/POSprTest/:id', async (req, res) => { /* ...tu código... */ });
app.post('/POSprTest', async (req, res) => { /* ...tu código... */ });

// Modelo de Gasto y sus rutas
const gastoSchema = new mongoose.Schema({ /* ...tu schema... */ });
const Gasto = mongoose.model('Gasto', gastoSchema, 'Gastos');
app.post('/api/gastos', async (req, res) => { /* ...tu código... */ });
app.get('/api/gastos', async (req, res) => { /* ...tu código... */ });
app.delete('/api/gastos/:id', async (req, res) => { /* ...tu código... */ });

// Modelo de Venta y sus rutas
const Sale = mongoose.model('Sale', new mongoose.Schema({ /* ...tu schema... */ }));
app.post('/api/sales', async (req, res) => { /* ...tu código... */ });
app.get('/api/sales', async (req, res) => { /* ...tu código... */ });
app.delete('/api/sales/:id', async (req, res) => { /* ...tu código... */ });
app.put('/api/sales/:id', async (req, res) => { /* ...tu código... */ });

// Modelo de Cotización y sus rutas
const Cotizacion = mongoose.model('Cotizacion', new mongoose.Schema({ /* ...tu schema... */ }));
app.post('/api/cotizaciones', async (req, res) => { /* ...tu código... */ });


// Ruta para enviar correo
app.post("/send-email", async (req, res) => { /* ...tu código... */ });


// === 6. INICIAR EL SERVIDOR ===
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});