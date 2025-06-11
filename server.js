require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const xlsx = require('xlsx');
const nodemailer = require("nodemailer");
const jwt = require('jsonwebtoken'); // === NUEVO: Necesario para el middleware

const facturaRoutes = require('./routes/api/factura');
const authRoutes = require('./routes/api/auth'); // Ya lo tenías, lo usaremos

const app = express();
const PORT = process.env.PORT || 5000;

const now = new Date();
const formattedDate = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;

// === CAMBIO: Configuración de CORS más limpia y segura ===
app.use(cors({
  origin: ['http://localhost:3000', 'https://tu-frontend-en-produccion.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// === NUEVO: Middleware de autenticación ===
// Esta función verificará el token en las rutas protegidas
const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ msg: 'No hay token, autorización denegada' });
  }

  // Esperamos un formato "Bearer <token>"
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ msg: 'Formato de token no válido, autorización denegada' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user; // Agregamos el payload del usuario (que debe incluir el id) a la petición
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token no es válido' });
  }
};

// === NUEVO: Modelo de Usuario (necesario para la ruta de perfil) ===
// Asumo que tienes un modelo similar en tu archivo de rutas, pero lo defino aquí para que funcione.
// Si ya lo tienes en 'routes/api/auth.js', puedes eliminar este.
const User = mongoose.model('User', new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' }
}), 'users'); // Asegúrate de que el nombre de la colección sea 'users' o el que uses


// === NUEVO: Ruta para obtener el perfil del usuario ===
app.get('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    // req.user.id fue añadido por el authMiddleware
    // Buscamos al usuario por su ID y excluimos la contraseña de la respuesta
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }
    res.json(user); // Devolvemos el objeto de usuario
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error del Servidor');
  }
});

// Rutas
app.use('/api/auth', authRoutes); // Tus rutas de login/register
app.use('/api/factura', facturaRoutes);

// Conexión a MongoDB Atlas
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log("Conectado a MongoDB Atlas"))
  .catch(err => console.error("Error de conexión:", err));

// --- TUS MODELOS Y RUTAS EXISTENTES (SIN CAMBIOS) ---

//modelo de Producto
const Producto = mongoose.model('Producto', new mongoose.Schema({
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
    img: String
}), 'POSprTest');

// Ruta para obtener todos los productos
app.get('/POSprTest', async (req, res) => {
    try {
        const productos = await Producto.find();
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener productos' });
    }
});

// ... (El resto de tus modelos y rutas para Gasto, Sale, Cotizacion, etc., se mantienen exactamente igual) ...
// ... (He omitido el resto de tu código por brevedad, pero debe permanecer en tu archivo) ...

// Ruta PUT para actualizar producto
app.put('/POSprTest/:id', async (req, res) => {
    //...
});

// Ruta DELETE para eliminar producto
app.delete('/POSprTest/:id', async (req, res) => {
    //...
});

// Ruta POST para agregar producto
app.post('/POSprTest', async (req, res) => {
    //...
});

// Ruta para enviar correo
app.post("/send-email", async (req, res) => {
    //...
});


// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});